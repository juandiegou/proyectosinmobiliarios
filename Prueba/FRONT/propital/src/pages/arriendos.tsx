import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { useSesion } from '@/hooks/use-sesion';
import { useToast } from '@/hooks';
import { usePreferencias } from '@/hooks/use-preferencias';
import { SkeletonLista } from '@/components/skeleton';
import { Pagina, Seccion, Pestanas, Campo, Etiqueta, Grafica, claseInput, claseBoton, claseBotonPrimario } from '@/components/ui';
import { SeguimientoEditor, useSeguimientos } from '@/components/seguimiento-editor';
import { EstadoBusquedas } from '@/components/estado-busquedas';
import { BotonComparar } from '@/components/boton-comparar';
import { ApiError } from '@/services/api';
import { cerrarSesion } from '@/services/sesion';
import {
  cambiarBarriosPreferidos,
  cambiarPresupuesto,
  decidirArriendo,
  listarArriendos,
  eliminarArriendo,
  marcarDuplicado,
  notaBarriosPortales,
  ocultarArriendo,
  recuperarArriendo,
  type Arriendo,
  type Decision,
  type ListadoArriendos,
} from '@/services/arriendos';
import { dentroDelTope, enBarrioPreferido } from '@/services/novedades';
import { aNumero, pesos } from '@/utils/finanzas';
import { textoDistancia, textoPresupuesto } from '@/utils/presupuesto';
import { exportarArriendos } from '@/utils/exportar';
import { estaConfirmado, textoConfirmacion } from '@/utils/confirmacion';
import { barrioDe, contarMunicipios, lugarDe, municipioDe } from '@/utils/municipio';
import { TiempoDesplazamiento } from '@/components/tiempo-desplazamiento';

const admin = (a: Arriendo) =>
  a.administracion === 'incluida' ? 'incluida' : a.administracion === 'no publicada' ? 'no publicada' : pesos(a.administracion);

type Filtro = 'interesan' | 'disponibles' | 'sin-admin' | 'descartados' | 'ya-no' | 'eliminados';

export default function Arriendos() {
  const router = useRouter();
  const { rol, listo } = useSesion();
  // El administrador administra los anuncios; cada cliente tiene su propia búsqueda, sus marcas y su seguimiento.
  const esAdmin = rol === 'admin';
  const permitido = rol === 'admin' || rol === 'cliente';
  const { addToast } = useToast();
  const { prefs, guardar } = usePreferencias();
  const seg = useSeguimientos();
  const [datos, setDatos] = useState<ListadoArriendos | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('disponibles');
  const [municipio, setMunicipio] = useState('');
  const [nuevoTope, setNuevoTope] = useState('');
  const [barrios, setBarrios] = useState('');
  // Anuncio que se está marcando como duplicado y la clave del principal elegido.
  const [marcando, setMarcando] = useState<string | null>(null);
  const [principal, setPrincipal] = useState('');

  useEffect(() => {
    if (!listo) return;
    if (!permitido) {
      router.replace('/login');
      return;
    }
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, rol]);

  async function cargar() {
    try {
      const d = await listarArriendos();
      setDatos(d);
      setNuevoTope(d.presupuesto !== null ? Math.round(d.presupuesto).toLocaleString('es-CO') : '');
      setBarrios(d.barrios_preferidos.join(', '));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        cerrarSesion();
        router.replace('/login');
      } else {
        addToast('No se pudieron cargar los arriendos.', 'info');
      }
    }
  }

  async function accion(fn: () => Promise<unknown>, ok: string) {
    try {
      await fn();
      if (ok) addToast(ok, 'info');
      await cargar();
    } catch (e) {
      addToast(e instanceof ApiError && e.status === 422 ? e.message : 'No se pudo guardar el cambio.', 'info');
    }
  }

  const abrirMarca = (a: Arriendo) => {
    setMarcando(marcando === a.id ? null : a.id);
    setPrincipal('');
  };

  const guardarDuplicado = (a: Arriendo) =>
    principal &&
    accion(() => marcarDuplicado(a.clave, principal), 'Marcado como duplicado: ahora sale dentro del anuncio principal.').then(() => setMarcando(null));

  const quitarDuplicado = (d: Arriendo) => accion(() => marcarDuplicado(d.clave, null), `${d.clave} vuelve a salir como anuncio aparte.`);

  const eliminar = (a: Arriendo) =>
    window.confirm(
      `¿Borrar ${a.tipo} en ${lugarDe(a)} (${a.clave}) de la base de datos? No se puede deshacer. Si sigue publicado, la búsqueda diaria lo volverá a traer.`,
    ) && accion(() => eliminarArriendo(a.clave), 'Anuncio borrado.');

  const ocultar = (a: Arriendo) => accion(() => ocultarArriendo(a.clave), 'Anuncio oculto. Lo puedes recuperar en la pestaña Ocultos.');

  const recuperar = (a: Arriendo) => accion(() => recuperarArriendo(a.clave), 'Anuncio recuperado.');

  /** Anuncios que pueden ser principales de `a`: los demás que no son duplicados. */
  const candidatos = (a: Arriendo) =>
    (datos?.arriendos ?? [])
      .filter((x) => x.id !== a.id && !x.duplicado_de && municipioDe(x) === municipioDe(a))
      .sort((x, y) => x.barrio.localeCompare(y.barrio, 'es') || (x.total_mes ?? x.canon) - (y.total_mes ?? y.canon));

  const decidir = (a: Arriendo, d: Decision) => accion(() => decidirArriendo(a.id, a.decision === d ? null : d), '');

  const grupos = useMemo(() => {
    const enCiudad = (a: Arriendo) => !municipio || municipioDe(a) === municipio;
    const lista = (datos?.arriendos ?? []).filter(enCiudad);
    const activos = lista.filter((a) => a.estado !== 'Ya no aparece');
    const sinMarca = (a: Arriendo) => a.decision !== 'Descartado' && a.decision !== 'Me interesa';
    return {
      interesan: lista.filter((a) => a.decision === 'Me interesa'),
      disponibles: activos.filter((a) => sinMarca(a) && a.total_mes !== null),
      'sin-admin': activos.filter((a) => sinMarca(a) && a.total_mes === null),
      'ya-no': lista.filter((a) => a.estado === 'Ya no aparece' && a.decision !== 'Descartado'),
      descartados: lista.filter((a) => a.decision === 'Descartado'),
      eliminados: (datos?.eliminados ?? []).filter(enCiudad),
    } as Record<Filtro, Arriendo[]>;
  }, [datos, municipio]);

  const ciudades = useMemo(() => contarMunicipios(datos?.arriendos ?? []), [datos]);

  if (!listo || !permitido) return null;

  const alerta = (a: Arriendo) =>
    !!datos && a.estado !== 'Ya no aparece' && !a.decision && enBarrioPreferido(a, datos.barrios_preferidos) && dentroDelTope(a, datos.presupuesto);

  return (
    <Pagina
      titulo='Mis arriendos'
      descripcion={
        esAdmin
          ? 'Anuncios de la búsqueda de cada mañana. Tus marcas, el tope y los barrios preferidos solo se cambian aquí; la búsqueda los respeta. 🔔 = barrio preferido y dentro de tu tope, sin marcar todavía. 🔁 = el mismo inmueble está en varios portales y se muestra una sola vez.'
          : 'Tu búsqueda de arriendos en Manizales: cada mañana se buscan anuncios con tu tope y tus barrios. Aquí ves los que se encontraron para ti y los que caben en tu tope. Tus marcas y tu seguimiento solo los ves tú. 🔔 = barrio preferido y dentro de tu tope, sin marcar todavía. 🔁 = el mismo inmueble está en varios portales y se muestra una sola vez.'
      }
      acciones={
        <button className={claseBoton} disabled={!datos} onClick={() => datos && exportarArriendos(datos.arriendos.filter((a) => !municipio || municipioDe(a) === municipio), seg)}>
          Exportar a Excel
        </button>
      }
    >
      <EstadoBusquedas />

      <Seccion titulo='Tu búsqueda'>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          <Campo etiqueta='Tope mensual (canon + administración)' ayuda={datos ? (datos.presupuesto !== null ? `Actual: ${pesos(datos.presupuesto)}` : 'Todavía no lo has definido.') : undefined}>
            <div className='flex gap-2'>
              <input className={claseInput} inputMode='numeric' value={nuevoTope} onChange={(e) => setNuevoTope(e.target.value)} />
              <button className={claseBotonPrimario} onClick={() => aNumero(nuevoTope) && accion(() => cambiarPresupuesto(aNumero(nuevoTope)), esAdmin ? 'Tope actualizado. La próxima búsqueda lo usará.' : 'Tope guardado. La búsqueda de mañana lo usará.')}>
                Guardar
              </button>
            </div>
          </Campo>
          <Campo etiqueta='Barrios preferidos (separados por coma)' ayuda='Se usan para las alertas; la búsqueda sigue revisando toda la ciudad. Sin ciudad son de Manizales; para otra escribe, por ejemplo, Pereira - Pinares.'>
            <div className='flex gap-2'>
              <input className={claseInput} value={barrios} onChange={(e) => setBarrios(e.target.value)} />
              <button className={claseBotonPrimario} onClick={() => accion(() => cambiarBarriosPreferidos(barrios.split(',')), 'Barrios preferidos guardados.')}>
                Guardar
              </button>
            </div>
          </Campo>
        </div>
        {datos && datos.presupuesto === null && (
          <p className='text-sm text-amber-300'>
            Estás viendo todos los arriendos de la app. Define tu tope mensual (y, si quieres, tus barrios preferidos) para ver solo los que caben en
            tu tope y para que la búsqueda diaria empiece a buscar también para ti desde la mañana siguiente.
          </p>
        )}
        <details className='text-sm'>
          <summary className='cursor-pointer opacity-80'>Gastos para el presupuesto total (se guardan solo en este navegador)</summary>
          <div className='grid grid-cols-1 sm:grid-cols-3 gap-3 pt-3'>
            {(
              [
                ['Servicios públicos e internet al mes', 'serviciosMes'],
                ['Transporte al mes', 'transporteMes'],
                ['Tu ingreso mensual', 'ingresoMensual'],
              ] as const
            ).map(([etiqueta, clave]) => (
              <Campo key={clave} etiqueta={etiqueta}>
                <input
                  className={claseInput}
                  inputMode='numeric'
                  value={prefs[clave] ? prefs[clave]!.toLocaleString('es-CO') : ''}
                  placeholder='0'
                  onChange={(e) => guardar({ [clave]: aNumero(e.target.value) || null })}
                />
              </Campo>
            ))}
          </div>
        </details>
      </Seccion>

      {(ciudades.length > 1 || municipio) && (
        <Campo etiqueta='Ciudad'>
          <select className={claseInput} value={municipio} onChange={(e) => setMunicipio(e.target.value)}>
            <option value=''>Todas ({datos?.arriendos.length ?? 0})</option>
            {ciudades.map((c) => (
              <option key={c.municipio} value={c.municipio}>{c.municipio} ({c.cantidad})</option>
            ))}
          </select>
        </Campo>
      )}

      <Pestanas
        opciones={[
          { valor: 'interesan', texto: `⭐ Me interesan (${grupos.interesan.length})` },
          { valor: 'disponibles', texto: `Disponibles (${grupos.disponibles.length})` },
          { valor: 'sin-admin', texto: `Admin no publicada (${grupos['sin-admin'].length})` },
          { valor: 'ya-no', texto: `Ya no aparecen (${grupos['ya-no'].length})` },
          { valor: 'descartados', texto: `Descartados (${grupos.descartados.length})` },
          ...(esAdmin ? [{ valor: 'eliminados' as Filtro, texto: `🙈 Ocultos (${grupos.eliminados.length})` }] : []),
        ]}
        valor={filtro}
        onCambio={setFiltro}
      />

      {!datos ? (
        <SkeletonLista />
      ) : grupos[filtro].length === 0 ? (
        <Seccion>
          <p className='text-sm opacity-70'>No hay anuncios en este grupo.</p>
        </Seccion>
      ) : (
        <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
          {[...grupos[filtro]]
            .sort((x, y) => Number(alerta(y)) - Number(alerta(x)) || Number(estaConfirmado(y)) - Number(estaConfirmado(x)) || (x.total_mes ?? x.canon) - (y.total_mes ?? y.canon))
            .map((a) => {
              const presupuesto = textoPresupuesto(a, prefs);
              const distancia = textoDistancia(a.ubicacion ? [a.ubicacion.latitude, a.ubicacion.longitude] : null, a.ubicacion_fuente !== 'anuncio', prefs);
              const historial = (a.historial_precio ?? []).map((h) => ({ fecha: h.fecha ?? '', valor: h.total_mes ?? h.canon }));
              return (
                <Seccion
                  key={a.id}
                  className={alerta(a) ? 'ring-1 ring-amber-500/70' : ''}
                  titulo={
                    <span className='capitalize'>
                      {a.decision === 'Me interesa' && '⭐ '}
                      {alerta(a) && '🔔 '}
                      {!!a.duplicados?.length && '🔁 '}
                      {a.tipo} · {lugarDe(a)}
                    </span>
                  }
                  extra={
                    <span className='flex gap-2 items-center'>
                      {a.estado !== 'Disponible' && <Etiqueta tono='ambar'>{a.estado}</Etiqueta>}
                      <BotonComparar clave={`a-${a.id}`} />
                    </span>
                  }
                >
                  <div className='flex flex-col gap-1 text-sm'>
                    <p>
                      <span className='opacity-70'>Total mes: </span>
                      {a.total_mes !== null ? pesos(a.total_mes) : `canon ${pesos(a.canon)} + admin no publicada${datos?.presupuesto != null ? ` (margen ${pesos(datos.presupuesto - a.canon)})` : ''}`}
                    </p>
                    <p className='opacity-80'>
                      Canon {pesos(a.canon)} · admin {admin(a)}
                      {a.habitaciones != null && ` · ${a.habitaciones} hab.`}
                      {a.banos != null && ` · ${a.banos} baños`}
                      {a.area_m2 != null && ` · ${a.area_m2} m²`}
                    </p>
                    {presupuesto && <p className='text-xs text-sky-300'>{presupuesto}</p>}
                    {distancia && <p className='text-xs opacity-70'>📍 {distancia}</p>}
                    <TiempoDesplazamiento coords={a.ubicacion ? [a.ubicacion.latitude, a.ubicacion.longitude] : null} aproximado={a.ubicacion_fuente !== 'anuncio'} />
                    <p className='text-xs opacity-60'>
                      {a.anunciante ? `${a.anunciante} · ` : ''}Publicado: {a.publicado ?? 'no revisado'} · Visto desde {a.visto_primera_vez} · Revisado {a.ultima_revision}
                    </p>
                    {a.confirmado_en_vivo !== undefined && (
                      <p className={`text-xs ${textoConfirmacion(a).alerta ? 'text-amber-300' : 'opacity-60'}`}>
                        {textoConfirmacion(a).texto}
                      </p>
                    )}
                    {a.total_mes === null && a.admin_revisada_en && (
                      <p className='text-xs opacity-60'>La ficha no publica la administración (revisada el {a.admin_revisada_en}).</p>
                    )}
                    {a.notas && <p className='text-xs opacity-80'>{a.notas}</p>}
                    {!a.ubicacion && <p className='text-xs opacity-60'>Sin ubicación en el mapa.</p>}
                    {a.ubicacion && a.ubicacion_fuente !== 'anuncio' && <p className='text-xs opacity-60'>Ubicación aproximada: centro del barrio.</p>}
                    {a.duplicados?.length ? (
                      <div className='text-xs text-sky-300 flex flex-col gap-1 border-l-2 border-sky-700 pl-2'>
                        <p>🔁 {notaBarriosPortales(a)} En el mapa sale en el punto de este anuncio ({lugarDe(a)}).</p>
                        {esAdmin &&
                          a.duplicados.map((d) => (
                            <span key={d.id} className='flex flex-wrap gap-2 items-center opacity-90'>
                              Duplicado: {d.clave}
                              <button onClick={() => quitarDuplicado(d)} className='rounded-sm px-2 py-0.5 border border-sky-700'>
                                Quitar marca
                              </button>
                            </span>
                          ))}
                      </div>
                    ) : null}
                    {esAdmin && a.duplicado_de && (
                      <p className='text-xs text-amber-300 flex flex-wrap gap-2 items-center'>
                        Marcado como duplicado de {a.duplicado_de}, pero ese anuncio no está en la lista.
                        <button onClick={() => quitarDuplicado(a)} className='rounded-sm px-2 py-0.5 border border-amber-600'>
                          Quitar marca
                        </button>
                      </p>
                    )}
                  </div>

                  <details className='text-xs'>
                    <summary className='cursor-pointer opacity-80'>Historial de precio ({historial.length})</summary>
                    <div className='pt-2 flex flex-col gap-1'>
                      <Grafica puntos={historial} />
                      {a.cambios.map((c) => (
                        <span key={c} className='opacity-70'>{c}</span>
                      ))}
                    </div>
                  </details>

                  {a.eliminado && (
                    <p className='text-xs opacity-80'>
                      🙈 {a.motivo_eliminado ?? 'Ocultado a mano.'}
                    </p>
                  )}

                  <SeguimientoEditor tipo='arriendo' refId={a.id} titulo={`${a.tipo} en ${lugarDe(a)}`} lugar={`${barrioDe(a)}, ${municipioDe(a)}`} enlace={a.enlaces[0]?.url} />

                  <div className='flex gap-2 flex-wrap items-center text-xs'>
                    <button onClick={() => decidir(a, 'Me interesa')} className={`rounded-lg px-3 py-1 border ${a.decision === 'Me interesa' ? 'bg-amber-600 border-amber-600' : 'border-white/30'}`}>
                      ⭐ Me interesa
                    </button>
                    <button onClick={() => decidir(a, 'Descartado')} className={`rounded-lg px-3 py-1 border ${a.decision === 'Descartado' ? 'bg-red-800 border-red-800' : 'border-white/30'}`}>
                      Descartar
                    </button>
                    {a.enlaces.map((e) => (
                      <a key={e.url} href={e.url} target='_blank' rel='noopener noreferrer' className='underline'>{e.portal}</a>
                    ))}
                    {esAdmin && (a.eliminado ? (
                      <button onClick={() => recuperar(a)} className='rounded-lg px-3 py-1 border border-emerald-600'>
                        ↩ Recuperar
                      </button>
                    ) : (
                      <button
                        onClick={() => ocultar(a)}
                        disabled={!!a.duplicados?.length}
                        title={a.duplicados?.length ? 'Tiene duplicados; quita esas marcas primero.' : 'Deja de salir en la app y en el mapa, sin borrarlo. Se puede recuperar.'}
                        className='rounded-lg px-3 py-1 border border-white/30 disabled:opacity-40'
                      >
                        🙈 Ocultar
                      </button>
                    ))}
                    {esAdmin && (
                    <button
                      onClick={() => eliminar(a)}
                      disabled={!!a.duplicados?.length}
                      title={a.duplicados?.length ? 'Tiene duplicados; quita esas marcas primero.' : 'Lo borra de la base de datos. No se puede deshacer.'}
                      className='rounded-lg px-3 py-1 border border-red-800 disabled:opacity-40'
                    >
                      🗑 Borrar
                    </button>
                    )}
                    {esAdmin && !a.duplicado_de && !a.eliminado && (
                      <button
                        onClick={() => abrirMarca(a)}
                        disabled={!!a.duplicados?.length}
                        title={a.duplicados?.length ? 'Este anuncio ya es el principal de otros; quita esas marcas primero.' : 'Úsalo si es el mismo inmueble que otro anuncio.'}
                        className={`rounded-lg px-3 py-1 border border-white/30 disabled:opacity-40 ${marcando === a.id ? 'bg-sky-900/60' : ''}`}
                      >
                        🔁 Es duplicado de…
                      </button>
                    )}
                  </div>
                  {esAdmin && marcando === a.id && (
                    <div className='flex flex-col gap-2 text-xs bg-background/60 rounded-lg p-2'>
                      <label className='opacity-80' htmlFor={`principal-${a.id}`}>
                        Elige el anuncio principal. Este dejará de salir aparte y sus enlaces pasarán al principal. No se borra nada y puedes deshacerlo.
                      </label>
                      <select id={`principal-${a.id}`} className={claseInput} value={principal} onChange={(e) => setPrincipal(e.target.value)}>
                        <option value=''>Selecciona…</option>
                        {candidatos(a).map((x) => (
                          <option key={x.id} value={x.clave}>
                            {lugarDe(x)} · {x.tipo} · {pesos(x.total_mes ?? x.canon)} · {x.enlaces[0]?.portal ?? ''} ({x.clave})
                          </option>
                        ))}
                      </select>
                      <div className='flex gap-2'>
                        <button className={claseBotonPrimario} disabled={!principal} onClick={() => guardarDuplicado(a)}>Marcar duplicado</button>
                        <button className={claseBoton} onClick={() => setMarcando(null)}>Cancelar</button>
                      </div>
                    </div>
                  )}
                </Seccion>
              );
            })}
        </div>
      )}
    </Pagina>
  );
}
