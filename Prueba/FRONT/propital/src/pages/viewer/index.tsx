import { textoConfirmacion } from '@/utils/confirmacion';
import { lugarDe } from '@/utils/municipio';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import type { MapRef } from 'react-map-gl';
import { Properties, Punto, Grupo, COLORES } from '@/components/map';
import { PropertyPanel } from '@/components/property-panel';
import { requestAPI } from '@/request/axios-request';
import { useSesion } from '@/hooks/use-sesion';
import { listarArriendos, notaBarriosPortales } from '@/services/arriendos';
import { desdeArriendo, desdePropiedad, type ElementoMapa } from '@/services/elementos-mapa';
import { Property } from '@/types';
import { usePreferencias } from '@/hooks/use-preferencias';
import { geocodificar } from '@/services/parametros';
import { distanciaKm } from '@/utils/finanzas';
import { BotonComparar } from '@/components/boton-comparar';
import { TiempoDesplazamiento } from '@/components/tiempo-desplazamiento';
import { BarraFiltros, ListaResultados } from '@/components/lista-resultados';
import { FILTROS_VACIOS, filtrar, filtrosActivos, ordenar, zonasDisponibles, type Filtros, type Orden } from '@/utils/lista-resultados';

const pesos = (n: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n));

type Modo = 'todo' | 'compra' | 'arriendo';

export default function Inicio({ properties }: { properties: { data: Property[] } }) {
  const { rol, listo } = useSesion();
  // Administrador y clientes tienen su búsqueda de arriendos; cada uno ve solo la suya.
  const conArriendos = listo && (rol === 'admin' || rol === 'cliente');
  const mapa = useRef<MapRef>(null);
  const [arriendos, setArriendos] = useState<ElementoMapa[]>([]);
  // Cliente que todavía no ha definido su tope: ve todos los anuncios y se le avisa que lo defina.
  const [sinTope, setSinTope] = useState(false);
  const [modo, setModo] = useState<Modo>('todo');
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VACIOS);
  // En el celular se ve una cosa a la vez: el mapa o la lista.
  const [vistaMovil, setVistaMovil] = useState<'mapa' | 'lista'>('lista');
  const [seleccion, setSeleccion] = useState<string | null>(null);
  // La ficha completa solo se abre con "Ver detalle"; al elegir basta el popup y el aviso.
  const [verFicha, setVerFicha] = useState(false);
  const { prefs, guardar } = usePreferencias();
  // Aviso con el resumen de lo elegido; sale dentro del mapa y se cierra solo.
  const [aviso, setAviso] = useState<string | null>(null);
  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(() => setAviso(null), 6000);
    return () => clearTimeout(t);
  }, [aviso]);
  const [nombreLugar, setNombreLugar] = useState('');
  const [eligiendo, setEligiendo] = useState(false);
  const [buscando, setBuscando] = useState(false);
  const [errorLugar, setErrorLugar] = useState<string | null>(null);
  const [orden, setOrden] = useState<Orden>('relevancia');
  const [verLugar, setVerLugar] = useState(false);

  const distancia = (e: ElementoMapa) =>
    e.coords && prefs.lugar ? distanciaKm(e.coords, [prefs.lugar.latitude, prefs.lugar.longitude]) : null;

  async function buscarLugar() {
    if (nombreLugar.trim().length < 3) return;
    setBuscando(true);
    setErrorLugar(null);
    try {
      const p = await geocodificar(`${nombreLugar}, Manizales`);
      guardar({ lugar: { nombre: nombreLugar.trim(), ...p } });
      setVerLugar(false);
      mapa.current?.flyTo({ center: [p.longitude, p.latitude], zoom: 14 });
    } catch {
      setErrorLugar('No lo encontramos. Elígelo tocando el mapa.');
    } finally {
      setBuscando(false);
    }
  }

  // Tus arriendos son privados: solo se cargan con tu sesión (administrador o cliente).
  useEffect(() => {
    if (!conArriendos) return;
    listarArriendos()
      .then((d) => {
        setSinTope(rol === 'cliente' && d.presupuesto === null);
        setArriendos(d.arriendos.filter((a) => a.decision !== 'Descartado' && a.estado !== 'Ya no aparece').map(desdeArriendo));
      })
      .catch(() => setArriendos([]));
  }, [conArriendos, rol]);

  const compra = useMemo(
    () => (properties.data ?? []).filter((p) => p.estado !== 'vendida').map(desdePropiedad),
    [properties.data],
  );

  // El texto se aplica con un pequeño retraso para que escribir no trabe el mapa.
  const texto = useDeferredValue(filtros.texto);
  const base = useMemo(
    () => (modo === 'compra' ? compra : modo === 'arriendo' ? arriendos : [...compra, ...arriendos]),
    [modo, compra, arriendos],
  );
  const ordenEfectivo: Orden = orden === 'cercania' && !prefs.lugar ? 'relevancia' : orden;
  const visibles = useMemo(
    () => ordenar(filtrar(base, { ...filtros, texto }), ordenEfectivo, distancia),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [base, filtros, texto, ordenEfectivo, prefs.lugar],
  );
  const zonas = useMemo(() => zonasDisponibles(base), [base]);
  const hayFiltros = filtrosActivos(filtros) > 0;

  const esCelular = () => typeof window !== 'undefined' && window.matchMedia('(max-width: 767px)').matches;
  function mostrarMapa() {
    setVistaMovil('mapa');
    // El mapa estaba oculto: hay que recalcular su tamaño al mostrarlo.
    setTimeout(() => mapa.current?.resize(), 30);
  }

  const elegido = visibles.find((e) => e.clave === seleccion) ?? null;

  const kmA = (e: ElementoMapa) => {
    const d = distancia(e);
    return d === null ? null : `${d.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km de ${prefs.lugar?.nombre}${e.aproximado ? ' (aprox.)' : ''}`;
  };

  /** Resumen corto del elemento: se usa en el popup del mapa y en el aviso. */
  function resumen(e: ElementoMapa) {
    const etiqueta = e.tipo === 'oferta' ? 'Proyecto' : e.tipo === 'arriendo' ? 'Arriendo' : 'Propiedad';
    return (
      <div className='flex flex-col gap-0.5 text-sm'>
        <span className='text-xs opacity-70'>{etiqueta}{e.destacado ? ' · ⭐' : ''}</span>
        <strong className='leading-tight'>{e.titulo}</strong>
        <span>
          {e.precio !== null ? pesos(e.precio) : 'sin precio'}
          <span className='opacity-70'>{e.operacion === 'arriendo' ? ' / mes' : e.tipo === 'oferta' ? ' (desde)' : ''}</span>
        </span>
        {e.detalle && <span className='text-xs opacity-70'>{e.detalle}</span>}
        {kmA(e) && <span className='text-xs opacity-70'>📍 {kmA(e)}</span>}
        {e.arriendo && <span className={`text-xs ${textoConfirmacion(e.arriendo).alerta ? 'text-amber-300' : 'text-emerald-300'}`}>{textoConfirmacion(e.arriendo).texto}</span>}
        {e.aproximado && <span className='text-xs text-amber-300'>Ubicación aproximada</span>}
      </div>
    );
  }

  function elegir(clave: string, mover = false) {
    setSeleccion(clave);
    setVerFicha(false);
    const e = visibles.find((x) => x.clave === clave);
    if (mover && e?.coords) {
      if (esCelular() && vistaMovil === 'lista') {
        mostrarMapa();
        setTimeout(() => mapa.current?.flyTo({ center: [e.coords![1], e.coords![0]], zoom: 15 }), 80);
      } else {
        mapa.current?.flyTo({ center: [e.coords[1], e.coords[0]], zoom: 15 });
      }
    }
    // Un solo aviso a la vez: el nuevo reemplaza al anterior.
    setAviso(e ? clave : null);
  }

  function verDetalle() {
    setAviso(null);
    setVerFicha(true);
    setTimeout(() => document.getElementById('detalle-seleccion')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 50);
  }

  const modos: { valor: Modo; texto: string }[] = [
    { valor: 'todo', texto: 'Todo' },
    { valor: 'compra', texto: 'Compra' },
    ...(conArriendos ? [{ valor: 'arriendo' as Modo, texto: 'Arriendo' }] : []),
  ];

  return (
    <main className='min-h-full bg-background p-2 md:p-4 flex flex-col gap-3 text-white'>
      <div className='flex flex-col gap-2 text-sm'>
        <BarraFiltros
          filtros={filtros}
          onCambio={setFiltros}
          zonas={zonas}
          hayDestacados={base.some((e) => e.destacado)}
          hayArriendos={base.some((e) => e.confirmado !== null)}
          extra={
            <>
              <div className='flex rounded-full border border-white/25 overflow-hidden' role='group' aria-label='Tipo de operación'>
                {modos.map((m) => (
                  <button
                    key={m.valor}
                    onClick={() => setModo(m.valor)}
                    aria-pressed={modo === m.valor}
                    className={`px-3 min-h-[36px] ${modo === m.valor ? 'bg-blue-700 text-white' : 'hover:bg-white/10'}`}
                  >
                    {m.texto}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setVerLugar((x) => !x)}
                aria-expanded={verLugar}
                className={`rounded-full px-3 min-h-[36px] border truncate max-w-48 ${prefs.lugar ? 'border-white/25' : 'border-dashed border-white/40 opacity-80'}`}
              >
                📍 {prefs.lugar ? prefs.lugar.nombre : 'Mi lugar'}
              </button>
            </>
          }
        />
        {verLugar && (
          <div className='flex items-center gap-2 flex-wrap bg-backgroundDark rounded-xl p-3'>
            <input
              value={nombreLugar}
              onChange={(e) => setNombreLugar(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && buscarLugar()}
              placeholder={prefs.lugar ? `★ ${prefs.lugar.nombre}` : 'Dirección o sitio (ej. tu trabajo)'}
              className='bg-background border border-white/30 rounded-lg p-1.5 flex-1 min-w-48'
            />
            <button onClick={buscarLugar} disabled={buscando} className='rounded-lg px-2 py-1.5 border border-white/30'>
              {buscando ? 'Buscando…' : 'Buscar'}
            </button>
            <button onClick={() => setEligiendo((x) => !x)} className={`rounded-lg px-2 py-1.5 border ${eligiendo ? 'border-blue-500 bg-blue-900/40' : 'border-white/30'}`}>
              {eligiendo ? 'Toca el mapa…' : 'Elegir en el mapa'}
            </button>
            {prefs.lugar && (
              <button onClick={() => guardar({ lugar: null })} className='rounded-lg px-2 py-1.5 border border-white/30 opacity-80'>Quitar</button>
            )}
            {errorLugar && <span className='text-xs text-amber-300 w-full'>{errorLugar}</span>}
            <span className='text-xs opacity-60 w-full'>Se guarda solo en este navegador y sirve para ver distancias y tiempos.</span>
          </div>
        )}
      </div>

      <div className='md:hidden sticky top-0 z-30 -mx-2 px-2 py-1.5 bg-background/95 backdrop-blur-sm'>
        <div className='grid grid-cols-2 rounded-full border border-white/25 overflow-hidden text-sm' role='tablist' aria-label='Ver como'>
          <button role='tab' aria-selected={vistaMovil === 'lista'} onClick={() => setVistaMovil('lista')} className={`min-h-[40px] ${vistaMovil === 'lista' ? 'bg-blue-700 text-white' : ''}`}>
            ☰ Lista ({visibles.length})
          </button>
          <button role='tab' aria-selected={vistaMovil === 'mapa'} onClick={mostrarMapa} className={`min-h-[40px] ${vistaMovil === 'mapa' ? 'bg-blue-700 text-white' : ''}`}>
            🗺 Mapa
          </button>
        </div>
      </div>

      {sinTope && modo !== 'compra' && (
        <p role='status' className='text-sm text-amber-300 bg-amber-950/40 border border-amber-700/60 rounded-lg px-3 py-2'>
          Estás viendo todos los arriendos. Define tu tope mensual en{' '}
          <Link href='/arriendos' className='underline'>
            Mis arriendos
          </Link>{' '}
          para ver solo los que te sirven y para que la búsqueda diaria busque también para ti.
        </p>
      )}
      <div className='flex flex-col md:grid md:grid-cols-[minmax(0,1fr)_minmax(22rem,38%)] gap-3'>
        <div className={`md:col-start-1 md:row-start-1 h-[70vh] md:h-[76vh] relative ${vistaMovil === 'lista' ? 'hidden md:block' : ''}`}>
          {aviso && elegido && elegido.clave === aviso && (
            <div role='status' className='absolute z-20 bottom-2 left-2 right-2 md:left-auto md:w-80 bg-backgroundDark/95 border border-blue-700 rounded-xl shadow-lg p-3 flex gap-3 items-start text-sm'>
              <span aria-hidden className='text-sky-400'>ℹ️</span>
              <div className='flex-1 min-w-0 flex flex-col gap-2'>
                {resumen(elegido)}
                <button onClick={verDetalle} className='self-start rounded-lg px-2 py-1 text-xs bg-blue-700 hover:bg-blue-800 text-white'>Ver detalle</button>
              </div>
              <button onClick={() => setAviso(null)} aria-label='Cerrar aviso' className='opacity-70 hover:opacity-100'>✕</button>
            </div>
          )}
          <div className='absolute z-10 bottom-9 left-2 bg-backgroundDark/90 rounded-lg px-2 py-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] max-w-[calc(100%-1rem)]'>
            <span className='flex items-center gap-1'><Punto color={COLORES.oferta} aproximado={false} /> Oferta</span>
            <span className='flex items-center gap-1'><Punto color={COLORES.propiedad} aproximado={false} /> Propiedad</span>
            {conArriendos && <span className='flex items-center gap-1'><Punto color={COLORES.arriendo} aproximado={false} /> Arriendo</span>}
            <span className='flex items-center gap-1'><Punto color='#9ca3af' aproximado /> Ubicación aproximada (centro del barrio)</span>
            <span className='flex items-center gap-1'><Grupo cantidad={3} color='#9ca3af' aproximado /> Varios en el mismo punto: tócalo para verlos</span>
          </div>
          <Properties
            ref={mapa}
            elementos={visibles}
            seleccion={seleccion}
            onSeleccionar={(c) => elegir(c)}
            lugar={prefs.lugar}
            onCerrarPopup={() => setSeleccion(null)}
            popup={
              elegido && (
                <div className='flex flex-col gap-2'>
                  {resumen(elegido)}
                  <button onClick={verDetalle} className='self-start rounded-lg px-2 py-1 text-xs bg-blue-700 hover:bg-blue-800 text-white'>
                    Ver detalle
                  </button>
                </div>
              )
            }
            onTocarMapa={
              eligiendo
                ? (lat, lon) => {
                    guardar({ lugar: { nombre: nombreLugar.trim() || 'Mi lugar', latitude: lat, longitude: lon } });
                    setEligiendo(false);
                    setVerLugar(false);
                  }
                : undefined
            }
          />
        </div>

        <div id='detalle-seleccion' className='md:col-span-2 md:row-start-2 flex flex-col gap-3 scroll-mt-2 empty:hidden'>
        {verFicha && elegido?.propiedad && (
          <PropertyPanel property={elegido.propiedad} onClose={() => setSeleccion(null)} />
        )}

        {verFicha && elegido?.arriendo && (
          <section className='w-full max-w-3xl mx-auto bg-backgroundDark rounded-xl p-4 flex flex-col gap-1 text-sm'>
            <div className='flex justify-between items-start gap-2'>
              <h2 className='font-semibold text-base'>
                {elegido.destacado && '⭐ '}Arriendo · {elegido.arriendo.tipo} · {lugarDe(elegido.arriendo)}
              </h2>
              <span className='flex items-center gap-3'>
                <BotonComparar clave={elegido.clave} />
                <button onClick={() => setSeleccion(null)} className='opacity-70 hover:opacity-100' aria-label='Cerrar'>✕</button>
              </span>
            </div>
            <p>
              <span className='opacity-70'>Total mes: </span>
              {elegido.arriendo.total_mes !== null
                ? pesos(elegido.arriendo.total_mes)
                : `canon ${pesos(elegido.arriendo.canon)} + administración no publicada`}
            </p>
            <p className={`text-xs ${textoConfirmacion(elegido.arriendo).alerta ? 'text-amber-300' : 'text-emerald-300'}`}>{textoConfirmacion(elegido.arriendo).texto}</p>
            {elegido.aproximado && <p className='text-xs text-amber-300'>Ubicación aproximada: centro del barrio, no la dirección exacta.</p>}
            <TiempoDesplazamiento coords={elegido.coords} aproximado={elegido.aproximado} />
            {notaBarriosPortales(elegido.arriendo) && <p className='text-xs text-sky-300'>🔁 {notaBarriosPortales(elegido.arriendo)}</p>}
            {elegido.arriendo.notas && <p className='text-xs opacity-80'>{elegido.arriendo.notas}</p>}
            <div className='flex gap-3 flex-wrap text-xs'>
              {elegido.arriendo.enlaces.map((l) => (
                <a key={l.url} href={l.url} target='_blank' rel='noopener noreferrer' className='underline'>{l.portal}</a>
              ))}
              <Link href='/arriendos' className='underline'>Marcar en Mis arriendos</Link>
            </div>
          </section>
        )}
        </div>
        <aside
          aria-label='Resultados'
          className={`md:col-start-2 md:row-start-1 md:h-[76vh] md:overflow-y-auto md:pr-1 flex-col gap-2 ${vistaMovil === 'mapa' ? 'hidden md:flex' : 'flex'}`}
        >
          {(visibles.some((e) => !e.coords) || visibles.some((e) => e.coords && e.aproximado)) && (
            <p className='text-xs opacity-60 order-last md:order-0'>
              {visibles.some((e) => !e.coords) && `${visibles.filter((e) => !e.coords).length} sin ubicación en el mapa. `}
              {visibles.some((e) => e.coords && e.aproximado) && `${visibles.filter((e) => e.coords && e.aproximado).length} con ubicación aproximada (centro del barrio).`}
            </p>
          )}
          <ListaResultados
            elementos={visibles}
            total={base.length}
            seleccion={seleccion}
            onElegir={(c) => elegir(c, true)}
            distancia={distancia}
            hayLugar={!!prefs.lugar}
            orden={ordenEfectivo}
            onOrden={setOrden}
            hayFiltros={hayFiltros}
            onLimpiar={() => setFiltros(FILTROS_VACIOS)}
            vacio={
              <p className='opacity-70'>
                No hay resultados. Las ofertas llegan con la búsqueda de cada viernes{conArriendos ? ' y los arriendos con la de cada mañana' : ''}.
              </p>
            }
          />
        </aside>
      </div>

    </main>
  );
}

export async function getServerSideProps() {
  return await requestAPI
    .get('/getall')
    .then((res) => ({ props: { properties: { data: (res.data.data ?? []) as Property[] } } }))
    .catch(() => ({ props: { properties: { data: [] as Property[] } } }));
}
