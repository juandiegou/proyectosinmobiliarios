import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Punto, COLORES } from '@/components/map';
import type { ElementoMapa } from '@/services/elementos-mapa';
import {
  FILTROS_VACIOS,
  ORDENES,
  TAMANO_PAGINA,
  agruparPorZona,
  filtrosActivos,
  pesosCorto,
  precioM2,
  type Filtros,
  type Orden,
} from '@/utils/lista-resultados';

const pesos = (n: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n));
const km = (d: number) => `${d.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km`;
const sufijo = (e: ElementoMapa) => (e.operacion === 'arriendo' ? '/mes' : e.tipo === 'oferta' ? 'desde' : '');
const TIPO: Record<ElementoMapa['tipo'], string> = { oferta: 'Proyecto', propiedad: 'Propiedad', arriendo: 'Arriendo' };

/* ───────────────────────────── Barra de búsqueda y filtros ───────────────────────────── */

const chip = (activo: boolean) =>
  `rounded-full px-3 min-h-[36px] text-sm border transition-colors ${activo ? 'border-blue-500 bg-blue-900/60 text-white' : 'border-white/25 hover:border-white/50'}`;

function aMonto(texto: string): number | null {
  const n = Number(texto.replace(/\D/g, ''));
  return n > 0 ? n : null;
}

function CampoMonto({ etiqueta, valor, onCambio }: { etiqueta: string; valor: number | null; onCambio: (n: number | null) => void }) {
  return (
    <label className='flex flex-col gap-1 text-xs flex-1 min-w-32'>
      <span className='opacity-70'>{etiqueta}</span>
      <span className='flex items-center bg-background border border-white/25 rounded-lg focus-within:border-blue-500'>
        <span className='pl-2 opacity-60'>$</span>
        <input
          inputMode='numeric'
          value={valor ? valor.toLocaleString('es-CO') : ''}
          onChange={(e) => onCambio(aMonto(e.target.value))}
          placeholder='Sin límite'
          className='bg-transparent p-2 w-full text-sm focus:outline-hidden'
        />
      </span>
    </label>
  );
}

export function BarraFiltros({
  filtros,
  onCambio,
  zonas,
  hayDestacados,
  hayArriendos,
  extra,
}: {
  filtros: Filtros;
  onCambio: (f: Filtros) => void;
  zonas: { zona: string; cantidad: number }[];
  hayDestacados: boolean;
  hayArriendos: boolean;
  /** Controles que van en la misma fila del buscador (modo, mi lugar…). */
  extra?: ReactNode;
}) {
  const [abierto, setAbierto] = useState(false);
  const activos = filtrosActivos({ ...filtros, texto: '' });
  const poner = (x: Partial<Filtros>) => onCambio({ ...filtros, ...x });

  const chipsActivos: { texto: string; quitar: () => void }[] = [
    filtros.precioMin !== null && { texto: `Desde ${pesosCorto(filtros.precioMin)}`, quitar: () => poner({ precioMin: null }) },
    filtros.precioMax !== null && { texto: `Hasta ${pesosCorto(filtros.precioMax)}`, quitar: () => poner({ precioMax: null }) },
    filtros.habMin !== null && { texto: `${filtros.habMin}+ hab.`, quitar: () => poner({ habMin: null }) },
    filtros.zona !== null && { texto: filtros.zona, quitar: () => poner({ zona: null }) },
    filtros.soloConfirmados && { texto: '✅ Solo confirmados', quitar: () => poner({ soloConfirmados: false }) },
    filtros.soloDestacados && { texto: '⭐ Me interesan', quitar: () => poner({ soloDestacados: false }) },
  ].filter(Boolean) as { texto: string; quitar: () => void }[];

  return (
    <div className='flex flex-col gap-2 text-sm'>
      <div className='flex flex-wrap items-center gap-2'>
        <label className='relative flex-1 min-w-full sm:min-w-[16rem]'>
          <span className='sr-only'>Buscar</span>
          <span aria-hidden className='absolute left-3 top-1/2 -translate-y-1/2 opacity-60'>🔍</span>
          <input
            type='search'
            value={filtros.texto}
            onChange={(e) => poner({ texto: e.target.value })}
            placeholder='Buscar barrio, proyecto, constructora…'
            className='w-full bg-backgroundDark border border-white/25 rounded-full pl-9 pr-9 min-h-[40px] focus:border-blue-500 focus:outline-hidden'
          />
          {filtros.texto && (
            <button onClick={() => poner({ texto: '' })} aria-label='Borrar búsqueda' className='absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full hover:bg-white/10'>
              ✕
            </button>
          )}
        </label>
        <button onClick={() => setAbierto((x) => !x)} aria-expanded={abierto} aria-controls='panel-filtros' className={`${chip(activos > 0 || abierto)} flex items-center gap-1.5`}>
          <span aria-hidden>⚙️</span> Filtros
          {activos > 0 && <span className='bg-blue-500 text-white rounded-full text-[11px] leading-none px-1.5 py-0.5'>{activos}</span>}
        </button>
        {extra}
      </div>

      {abierto && (
        <div id='panel-filtros' className='bg-backgroundDark rounded-xl p-3 flex flex-col gap-3 border border-white/10'>
          <div className='flex flex-wrap gap-3'>
            <CampoMonto etiqueta='Precio mínimo' valor={filtros.precioMin} onCambio={(n) => poner({ precioMin: n })} />
            <CampoMonto etiqueta='Precio máximo' valor={filtros.precioMax} onCambio={(n) => poner({ precioMax: n })} />
          </div>
          <div className='flex flex-col gap-1 text-xs'>
            <span className='opacity-70'>Habitaciones</span>
            <div className='flex flex-wrap gap-2' role='group' aria-label='Habitaciones mínimas'>
              {[null, 1, 2, 3, 4].map((h) => (
                <button key={String(h)} onClick={() => poner({ habMin: h })} aria-pressed={filtros.habMin === h} className={chip(filtros.habMin === h)}>
                  {h === null ? 'Todas' : `${h}+`}
                </button>
              ))}
            </div>
          </div>
          <div className='flex flex-wrap gap-3 items-end'>
            <label className='flex flex-col gap-1 text-xs flex-1 min-w-48'>
              <span className='opacity-70'>Zona o barrio</span>
              <select
                value={filtros.zona ?? ''}
                onChange={(e) => poner({ zona: e.target.value || null })}
                className='bg-background border border-white/25 rounded-lg p-2 text-sm focus:border-blue-500 focus:outline-hidden'
              >
                <option value=''>Todas las zonas</option>
                {zonas.map((z) => (
                  <option key={z.zona} value={z.zona}>{z.zona} ({z.cantidad})</option>
                ))}
              </select>
            </label>
            {hayArriendos && (
              <button onClick={() => poner({ soloConfirmados: !filtros.soloConfirmados })} aria-pressed={filtros.soloConfirmados} className={chip(filtros.soloConfirmados)}>
                ✅ Solo arriendos confirmados
              </button>
            )}
            {hayDestacados && (
              <button onClick={() => poner({ soloDestacados: !filtros.soloDestacados })} aria-pressed={filtros.soloDestacados} className={chip(filtros.soloDestacados)}>
                ⭐ Solo me interesan
              </button>
            )}
          </div>
          <div className='flex justify-between gap-2'>
            <button onClick={() => onCambio({ ...FILTROS_VACIOS, texto: filtros.texto })} disabled={activos === 0} className='text-sm underline opacity-80 disabled:opacity-30'>
              Limpiar filtros
            </button>
            <button onClick={() => setAbierto(false)} className='rounded-lg px-4 min-h-[36px] bg-blue-700 hover:bg-blue-800 text-white'>
              Listo
            </button>
          </div>
        </div>
      )}

      {chipsActivos.length > 0 && !abierto && (
        <div className='flex flex-wrap gap-2 items-center'>
          {chipsActivos.map((c) => (
            <button key={c.texto} onClick={c.quitar} className='rounded-full pl-3 pr-2 py-1 text-xs bg-blue-900/50 border border-blue-700 flex items-center gap-1'>
              {c.texto} <span aria-hidden className='opacity-70'>✕</span>
              <span className='sr-only'>Quitar filtro</span>
            </button>
          ))}
          <button onClick={() => onCambio({ ...FILTROS_VACIOS, texto: filtros.texto })} className='text-xs underline opacity-70'>
            Limpiar todo
          </button>
        </div>
      )}
    </div>
  );
}

/* ───────────────────────────── Lista de resultados ───────────────────────────── */

type Vista = 'tarjetas' | 'tabla';
const CLAVE_VISTA = 'lista-visor';

function useVistaGuardada() {
  const [vista, setVista] = useState<Vista>('tarjetas');
  const [agrupar, setAgrupar] = useState(false);
  useEffect(() => {
    try {
      const v = JSON.parse(window.localStorage.getItem(CLAVE_VISTA) ?? '{}');
      if (v.vista === 'tabla' || v.vista === 'tarjetas') setVista(v.vista);
      if (typeof v.agrupar === 'boolean') setAgrupar(v.agrupar);
    } catch {
      /* sin almacenamiento: se usan los valores por defecto */
    }
  }, []);
  useEffect(() => {
    try {
      window.localStorage.setItem(CLAVE_VISTA, JSON.stringify({ vista, agrupar }));
    } catch {
      /* no pasa nada si no se puede guardar */
    }
  }, [vista, agrupar]);
  return { vista, setVista, agrupar, setAgrupar };
}

interface PropsLista {
  elementos: ElementoMapa[];
  /** Total antes de filtrar, para el mensaje "12 de 340". */
  total: number;
  seleccion: string | null;
  onElegir: (clave: string) => void;
  distancia: (e: ElementoMapa) => number | null;
  hayLugar: boolean;
  orden: Orden;
  onOrden: (o: Orden) => void;
  hayFiltros: boolean;
  onLimpiar: () => void;
  vacio: ReactNode;
}

export function ListaResultados(p: PropsLista) {
  const { vista, setVista, agrupar, setAgrupar } = useVistaGuardada();
  const [limite, setLimite] = useState(TAMANO_PAGINA);
  const [cerradas, setCerradas] = useState<Set<string>>(new Set());
  const [porGrupo, setPorGrupo] = useState<Record<string, number>>({});

  // Cada búsqueda u orden nuevo vuelve a la primera página.
  useEffect(() => {
    setLimite(TAMANO_PAGINA);
    setPorGrupo({});
  }, [p.elementos]);

  // Lo que se elige en el mapa aparece y se resalta en la lista, aunque esté más abajo.
  useEffect(() => {
    if (!p.seleccion) return;
    const i = p.elementos.findIndex((e) => e.clave === p.seleccion);
    if (i >= limite) setLimite(Math.ceil((i + 1) / TAMANO_PAGINA) * TAMANO_PAGINA);
    const t = setTimeout(() => document.getElementById(`item-${p.seleccion}`)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 80);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.seleccion]);

  const grupos = useMemo(() => (agrupar ? agruparPorZona(p.elementos) : []), [agrupar, p.elementos]);
  const ordenes = ORDENES.filter((o) => !o.requiereLugar || p.hayLugar);

  const render = (els: ElementoMapa[]) =>
    vista === 'tabla' ? (
      <Tabla {...p} elementos={els} />
    ) : (
      <ul className='grid grid-cols-1 sm:grid-cols-2 md:grid-cols-1 gap-2'>
        {els.map((e) => (
          <li key={e.clave}>
            <Tarjeta e={e} activo={p.seleccion === e.clave} onElegir={p.onElegir} distancia={p.distancia(e)} />
          </li>
        ))}
      </ul>
    );

  return (
    <div className='flex flex-col gap-2'>
      {/* Encabezado fijo: conteo, orden y forma de ver la lista. */}
      <div className='sticky top-[52px] md:top-0 z-20 bg-background/95 backdrop-blur-sm py-2 flex flex-col gap-2 border-b border-white/10'>
        <div className='flex items-center justify-between gap-2'>
          <p className='text-sm' aria-live='polite'>
            <strong>{p.elementos.length.toLocaleString('es-CO')}</strong>
            <span className='opacity-70'>
              {' '}{p.elementos.length === 1 ? 'resultado' : 'resultados'}
              {p.hayFiltros && p.total !== p.elementos.length && ` de ${p.total.toLocaleString('es-CO')}`}
            </span>
          </p>
          <div className='flex rounded-lg border border-white/25 overflow-hidden text-xs' role='group' aria-label='Forma de ver la lista'>
            {(['tarjetas', 'tabla'] as Vista[]).map((v) => (
              <button
                key={v}
                onClick={() => setVista(v)}
                aria-pressed={vista === v}
                className={`px-2.5 min-h-[32px] ${vista === v ? 'bg-blue-700 text-white' : 'hover:bg-white/10'}`}
              >
                {v === 'tarjetas' ? '▦ Tarjetas' : '☰ Tabla'}
              </button>
            ))}
          </div>
        </div>
        <div className='flex items-center gap-2 flex-wrap'>
          <label className='flex items-center gap-1 text-xs flex-1 min-w-40'>
            <span className='opacity-70 shrink-0'>Ordenar:</span>
            <select
              value={p.orden}
              onChange={(e) => p.onOrden(e.target.value as Orden)}
              className='bg-backgroundDark border border-white/25 rounded-lg px-2 min-h-[32px] w-full text-sm'
            >
              {ordenes.map((o) => (
                <option key={o.valor} value={o.valor}>{o.texto}</option>
              ))}
            </select>
          </label>
          <button onClick={() => setAgrupar((x) => !x)} aria-pressed={agrupar} className={`${chip(agrupar)} min-h-[32px]! text-xs`}>
            🗂 Agrupar por zona
          </button>
        </div>
      </div>

      {p.elementos.length === 0 ? (
        <div className='bg-backgroundDark rounded-xl p-4 text-sm flex flex-col gap-2 items-start'>
          {p.hayFiltros ? (
            <>
              <p>Ningún resultado coincide con la búsqueda y los filtros.</p>
              <button onClick={p.onLimpiar} className='rounded-lg px-3 min-h-[36px] bg-blue-700 hover:bg-blue-800 text-white'>Quitar filtros</button>
            </>
          ) : (
            p.vacio
          )}
        </div>
      ) : agrupar ? (
        <div className='flex flex-col gap-2'>
          {grupos.map((g) => {
            const abierta = !cerradas.has(g.zona);
            const n = porGrupo[g.zona] ?? 6;
            return (
              <section key={g.zona} className='rounded-xl border border-white/10 overflow-hidden'>
                <button
                  onClick={() => setCerradas((s) => { const c = new Set(s); if (c.has(g.zona)) c.delete(g.zona); else c.add(g.zona); return c; })}
                  aria-expanded={abierta}
                  className='w-full flex items-center justify-between gap-2 px-3 min-h-[44px] bg-backgroundDark hover:bg-white/5 text-left'
                >
                  <span className='min-w-0'>
                    <span className='font-medium'>{g.zona}</span>
                    <span className='text-xs opacity-60'> · {g.elementos.length}</span>
                  </span>
                  <span className='flex items-center gap-2 text-xs opacity-70 shrink-0'>
                    {g.precioMin !== null && (g.precioMin === g.precioMax ? pesosCorto(g.precioMin) : `${pesosCorto(g.precioMin)} – ${pesosCorto(g.precioMax)}`)}
                    <span aria-hidden className={`transition-transform ${abierta ? 'rotate-90' : ''}`}>›</span>
                  </span>
                </button>
                {abierta && (
                  <div className='p-2 flex flex-col gap-2'>
                    {render(g.elementos.slice(0, n))}
                    {g.elementos.length > n && (
                      <button onClick={() => setPorGrupo((x) => ({ ...x, [g.zona]: g.elementos.length }))} className='text-xs underline opacity-80 self-start px-1'>
                        Ver los {g.elementos.length - n} restantes de {g.zona}
                      </button>
                    )}
                  </div>
                )}
              </section>
            );
          })}
        </div>
      ) : (
        <>
          {render(p.elementos.slice(0, limite))}
          <div className='flex flex-col items-center gap-2 py-3 text-xs'>
            <span className='opacity-60'>Mostrando {Math.min(limite, p.elementos.length)} de {p.elementos.length}</span>
            {p.elementos.length > limite && (
              <button onClick={() => setLimite((l) => l + TAMANO_PAGINA)} className='rounded-full px-4 min-h-[40px] border border-white/30 hover:border-white/60 text-sm'>
                Ver {Math.min(TAMANO_PAGINA, p.elementos.length - limite)} más
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function Tarjeta({ e, activo, onElegir, distancia }: { e: ElementoMapa; activo: boolean; onElegir: (c: string) => void; distancia: number | null }) {
  const datos = [e.habitaciones ? `${e.habitaciones} hab.` : null, e.area ? `${e.area} m²` : null].filter(Boolean).join(' · ');
  return (
    <button
      id={`item-${e.clave}`}
      onClick={() => onElegir(e.clave)}
      aria-current={activo || undefined}
      className={`w-full text-left bg-backgroundDark rounded-xl p-3 flex gap-3 items-start border transition-colors scroll-mt-28 ${activo ? 'border-blue-500 ring-1 ring-blue-500' : 'border-transparent hover:border-white/20'}`}
    >
      <span className='pt-1.5'><Punto color={COLORES[e.tipo]} aproximado={e.aproximado} /></span>
      <span className='flex flex-col gap-1 min-w-0 flex-1'>
        <span className='flex items-baseline justify-between gap-2'>
          <span className='text-[11px] uppercase tracking-wide opacity-60'>{TIPO[e.tipo]} · {e.zona}</span>
          {e.destacado && <span aria-label='Me interesa'>⭐</span>}
        </span>
        <span className='font-medium leading-snug line-clamp-2'>{e.titulo}</span>
        <span className='flex items-baseline gap-1'>
          <span className='text-base font-semibold'>{e.precio !== null ? pesos(e.precio) : 'Sin precio'}</span>
          {sufijo(e) && <span className='text-xs opacity-60'>{sufijo(e)}</span>}
        </span>
        {(datos || distancia !== null || e.confirmado === false) && (
          <span className='flex flex-wrap gap-x-3 gap-y-0.5 text-xs opacity-70'>
            {datos && <span>{datos}</span>}
            {e.confirmado === false && <span className='text-amber-300'>🕓 Sin confirmar</span>}
            {distancia !== null && <span>📍 {km(distancia)}{e.aproximado ? ' aprox.' : ''}</span>}
          </span>
        )}
      </span>
    </button>
  );
}

function Tabla({ elementos, seleccion, onElegir, distancia, hayLugar, orden, onOrden }: { elementos: ElementoMapa[] } & PropsLista) {
  // Encabezado que ordena al tocarlo; el precio alterna entre ascendente y descendente.
  type Dir = 'ascending' | 'descending';
  const Th = ({ texto, opciones, className = '' }: { texto: string; opciones: [Orden, Dir][]; className?: string }) => {
    const i = opciones.findIndex(([o]) => o === orden);
    const actual = i >= 0 ? opciones[i] : null;
    const siguiente = opciones[(i + 1) % opciones.length][0];
    return (
      <th scope='col' aria-sort={actual ? actual[1] : 'none'} className={`px-2 py-2 font-medium text-right whitespace-nowrap ${className}`}>
        <button onClick={() => onOrden(siguiente)} className={`inline-flex items-center gap-0.5 min-h-[28px] ${actual ? 'text-white' : 'opacity-70 hover:opacity-100'}`}>
          {texto}
          <span aria-hidden className='text-[10px] w-2'>{actual ? (actual[1] === 'ascending' ? '▲' : '▼') : ''}</span>
        </button>
      </th>
    );
  };
  return (
    <div className='overflow-x-auto rounded-xl border border-white/10'>
      <table className='w-full text-sm'>
        <thead className='bg-backgroundDark text-xs'>
          <tr>
            <th scope='col' className='px-2 py-2 text-left font-medium opacity-70'>Inmueble</th>
            <Th texto='Precio' opciones={[['precio-asc', 'ascending'], ['precio-desc', 'descending']]} />
            <Th texto='m²' opciones={[['area-desc', 'descending']]} className='hidden sm:table-cell md:hidden lg:table-cell' />
            <Th texto='$/m²' opciones={[['precio-m2', 'ascending']]} className='hidden sm:table-cell md:hidden xl:table-cell' />
            {hayLugar && <Th texto='Km' opciones={[['cercania', 'ascending']]} />}
          </tr>
        </thead>
        <tbody>
          {elementos.map((e) => {
            const d = distancia(e);
            const m2 = precioM2(e);
            const activo = seleccion === e.clave;
            return (
              <tr
                key={e.clave}
                id={`item-${e.clave}`}
                onClick={() => onElegir(e.clave)}
                onKeyDown={(ev) => (ev.key === 'Enter' || ev.key === ' ') && (ev.preventDefault(), onElegir(e.clave))}
                tabIndex={0}
                aria-selected={activo}
                className={`border-t border-white/10 cursor-pointer scroll-mt-28 focus:outline-hidden focus-visible:bg-white/10 ${activo ? 'bg-blue-900/50' : 'hover:bg-white/5'}`}
              >
                <td className='px-2 py-2 max-w-0 w-full'>
                  <span className='flex items-center gap-2 min-w-0'>
                    <Punto color={COLORES[e.tipo]} aproximado={e.aproximado} />
                    <span className='flex flex-col min-w-0'>
                      <span className='truncate'>{e.destacado && '⭐ '}{e.titulo}</span>
                      <span className='text-[11px] opacity-60 truncate'>
                        {e.zona}
                        {e.habitaciones ? ` · ${e.habitaciones} hab.` : ''}
                        {e.area ? ` · ${e.area} m²` : ''}
                      </span>
                    </span>
                  </span>
                </td>
                <td className='px-2 py-2 text-right whitespace-nowrap tabular-nums'>
                  {pesosCorto(e.precio)}
                  {e.operacion === 'arriendo' && <span className='text-[10px] opacity-60'>/mes</span>}
                </td>
                <td className='px-2 py-2 text-right tabular-nums hidden sm:table-cell md:hidden lg:table-cell'>{e.area ?? '—'}</td>
                <td className='px-2 py-2 text-right tabular-nums whitespace-nowrap hidden sm:table-cell md:hidden xl:table-cell'>{pesosCorto(m2)}</td>
                {hayLugar && <td className='px-2 py-2 text-right tabular-nums whitespace-nowrap'>{d !== null ? d.toLocaleString('es-CO', { maximumFractionDigits: 1 }) : '—'}</td>}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
