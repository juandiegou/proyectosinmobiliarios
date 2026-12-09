import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import { useSesion } from '@/hooks/use-sesion';
import { useToast } from '@/hooks';
import { usePreferencias } from '@/hooks/use-preferencias';
import { SkeletonLista } from '@/components/skeleton';
import { Pagina, Seccion, Pestanas, Campo, Etiqueta, Grafica, claseInput, claseBoton, claseBotonPrimario } from '@/components/ui';
import { SeguimientoEditor, useSeguimientos } from '@/components/seguimiento-editor';
import { BotonComparar } from '@/components/boton-comparar';
import { ApiError } from '@/services/api';
import { cerrarSesion } from '@/services/sesion';
import { cambiarBarriosPreferidos, cambiarPresupuesto, decidirArriendo, listarArriendos, type Arriendo, type Decision, type ListadoArriendos } from '@/services/arriendos';
import { dentroDelTope, enBarrioPreferido } from '@/services/novedades';
import { aNumero, pesos } from '@/utils/finanzas';
import { textoDistancia, textoPresupuesto } from '@/utils/presupuesto';
import { exportarArriendos } from '@/utils/exportar';
import { TiempoDesplazamiento } from '@/components/tiempo-desplazamiento';

const admin = (a: Arriendo) =>
  a.administracion === 'incluida' ? 'incluida' : a.administracion === 'no publicada' ? 'no publicada' : pesos(a.administracion);

type Filtro = 'interesan' | 'disponibles' | 'sin-admin' | 'descartados' | 'ya-no';

export default function Arriendos() {
  const router = useRouter();
  const { rol, listo } = useSesion();
  const { addToast } = useToast();
  const { prefs, guardar } = usePreferencias();
  const seg = useSeguimientos();
  const [datos, setDatos] = useState<ListadoArriendos | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('disponibles');
  const [nuevoTope, setNuevoTope] = useState('');
  const [barrios, setBarrios] = useState('');

  useEffect(() => {
    if (!listo) return;
    if (rol !== 'admin') {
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
      setNuevoTope(Math.round(d.presupuesto).toLocaleString('es-CO'));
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
    } catch {
      addToast('No se pudo guardar el cambio.', 'info');
    }
  }

  const decidir = (a: Arriendo, d: Decision) => accion(() => decidirArriendo(a.id, a.decision === d ? null : d), '');

  const grupos = useMemo(() => {
    const lista = datos?.arriendos ?? [];
    const activos = lista.filter((a) => a.estado !== 'Ya no aparece');
    const sinMarca = (a: Arriendo) => a.decision !== 'Descartado' && a.decision !== 'Me interesa';
    return {
      interesan: lista.filter((a) => a.decision === 'Me interesa'),
      disponibles: activos.filter((a) => sinMarca(a) && a.total_mes !== null),
      'sin-admin': activos.filter((a) => sinMarca(a) && a.total_mes === null),
      'ya-no': lista.filter((a) => a.estado === 'Ya no aparece' && a.decision !== 'Descartado'),
      descartados: lista.filter((a) => a.decision === 'Descartado'),
    } as Record<Filtro, Arriendo[]>;
  }, [datos]);

  if (!listo || rol !== 'admin') return null;

  const alerta = (a: Arriendo) =>
    !!datos && a.estado !== 'Ya no aparece' && !a.decision && enBarrioPreferido(a, datos.barrios_preferidos) && dentroDelTope(a, datos.presupuesto);

  return (
    <Pagina
      titulo='Mis arriendos'
      descripcion='Anuncios de la búsqueda de cada mañana. Tus marcas, el tope y los barrios preferidos solo se cambian aquí; la búsqueda los respeta. 🔔 = barrio preferido y dentro de tu tope, sin marcar todavía.'
      acciones={
        <button className={claseBoton} disabled={!datos} onClick={() => datos && exportarArriendos(datos.arriendos, seg)}>
          Exportar a Excel
        </button>
      }
    >
      <Seccion titulo='Tu búsqueda'>
        <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
          <Campo etiqueta='Tope mensual (canon + administración)' ayuda={datos ? `Actual: ${pesos(datos.presupuesto)}` : undefined}>
            <div className='flex gap-2'>
              <input className={claseInput} inputMode='numeric' value={nuevoTope} onChange={(e) => setNuevoTope(e.target.value)} />
              <button className={claseBotonPrimario} onClick={() => aNumero(nuevoTope) && accion(() => cambiarPresupuesto(aNumero(nuevoTope)), 'Tope actualizado. La próxima búsqueda lo usará.')}>
                Guardar
              </button>
            </div>
          </Campo>
          <Campo etiqueta='Barrios preferidos (separados por coma)' ayuda='Se usan para las alertas; la búsqueda sigue revisando toda la ciudad.'>
            <div className='flex gap-2'>
              <input className={claseInput} value={barrios} onChange={(e) => setBarrios(e.target.value)} />
              <button className={claseBotonPrimario} onClick={() => accion(() => cambiarBarriosPreferidos(barrios.split(',')), 'Barrios preferidos guardados.')}>
                Guardar
              </button>
            </div>
          </Campo>
        </div>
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

      <Pestanas
        opciones={[
          { valor: 'interesan', texto: `⭐ Me interesan (${grupos.interesan.length})` },
          { valor: 'disponibles', texto: `Disponibles (${grupos.disponibles.length})` },
          { valor: 'sin-admin', texto: `Admin no publicada (${grupos['sin-admin'].length})` },
          { valor: 'ya-no', texto: `Ya no aparecen (${grupos['ya-no'].length})` },
          { valor: 'descartados', texto: `Descartados (${grupos.descartados.length})` },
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
            .sort((x, y) => Number(alerta(y)) - Number(alerta(x)) || (x.total_mes ?? x.canon) - (y.total_mes ?? y.canon))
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
                      {a.tipo} · {a.barrio}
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
                      {a.total_mes !== null ? pesos(a.total_mes) : `canon ${pesos(a.canon)} + admin no publicada (margen ${pesos((datos?.presupuesto ?? 0) - a.canon)})`}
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
                    {a.notas && <p className='text-xs opacity-80'>{a.notas}</p>}
                    {!a.ubicacion && <p className='text-xs opacity-60'>Sin ubicación en el mapa.</p>}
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

                  <SeguimientoEditor tipo='arriendo' refId={a.id} titulo={`${a.tipo} en ${a.barrio}`} lugar={`${a.barrio}, Manizales`} enlace={a.enlaces[0]?.url} />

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
                  </div>
                </Seccion>
              );
            })}
        </div>
      )}
    </Pagina>
  );
}
