import Head from 'next/head';
import type { ReactNode } from 'react';

/** Piezas visuales comunes para que todas las páginas de la búsqueda se vean iguales. */

export function Pagina({ titulo, descripcion, acciones, children }: { titulo: string; descripcion?: ReactNode; acciones?: ReactNode; children: ReactNode }) {
  return (
    <main className='min-h-full bg-background p-3 md:p-6 text-white'>
      <Head>
        <title>{titulo}</title>
      </Head>
      <div className='max-w-5xl mx-auto flex flex-col gap-4'>
        <header className='flex flex-wrap items-end justify-between gap-3'>
          <div className='flex flex-col gap-1'>
            <h1 className='text-xl font-semibold'>{titulo}</h1>
            {descripcion && <p className='text-sm opacity-70 max-w-3xl'>{descripcion}</p>}
          </div>
          {acciones && <div className='flex gap-2 flex-wrap'>{acciones}</div>}
        </header>
        {children}
      </div>
    </main>
  );
}

export function Seccion({ titulo, extra, children, className = '' }: { titulo?: ReactNode; extra?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-backgroundDark rounded-xl p-4 flex flex-col gap-3 ${className}`}>
      {(titulo || extra) && (
        <div className='flex justify-between items-baseline gap-2 flex-wrap'>
          {titulo && <h2 className='font-semibold text-base'>{titulo}</h2>}
          {extra}
        </div>
      )}
      {children}
    </section>
  );
}

export function Pestanas<T extends string>({ opciones, valor, onCambio }: { opciones: { valor: T; texto: ReactNode }[]; valor: T; onCambio: (v: T) => void }) {
  return (
    <div className='flex gap-2 flex-wrap text-sm'>
      {opciones.map((o) => (
        <button
          key={o.valor}
          onClick={() => onCambio(o.valor)}
          className={`rounded-full px-3 py-1 border ${valor === o.valor ? 'border-blue-500 bg-blue-900/40' : 'border-white/30 hover:border-white/60'}`}
        >
          {o.texto}
        </button>
      ))}
    </div>
  );
}

export function Dato({ etiqueta, valor, fuerte = false }: { etiqueta: ReactNode; valor: ReactNode; fuerte?: boolean }) {
  return (
    <div className={`flex justify-between gap-4 text-sm ${fuerte ? 'font-semibold' : ''}`}>
      <span className='opacity-70'>{etiqueta}</span>
      <span className='text-right'>{valor}</span>
    </div>
  );
}

export function Campo({ etiqueta, ayuda, children }: { etiqueta: ReactNode; ayuda?: ReactNode; children: ReactNode }) {
  return (
    <label className='flex flex-col gap-1 text-xs'>
      <span className='opacity-70'>{etiqueta}</span>
      {children}
      {ayuda && <span className='opacity-50'>{ayuda}</span>}
    </label>
  );
}

export const claseInput = 'bg-background border border-white/30 rounded-lg p-2 text-sm w-full focus:border-blue-500 focus:outline-hidden';
export const claseBoton = 'rounded-lg px-3 py-2 text-sm font-medium border border-white/30 hover:border-white/60 disabled:opacity-50';
export const claseBotonPrimario = 'rounded-lg px-3 py-2 text-sm font-medium bg-blue-700 hover:bg-blue-800 disabled:opacity-50';

export function Etiqueta({ children, tono = 'neutro' }: { children: ReactNode; tono?: 'neutro' | 'verde' | 'ambar' | 'rojo' | 'azul' }) {
  const tonos = {
    neutro: 'border-white/30',
    verde: 'border-green-500/60 text-green-300',
    ambar: 'border-amber-500/60 text-amber-300',
    rojo: 'border-red-500/60 text-red-300',
    azul: 'border-blue-500/60 text-blue-300',
  };
  return <span className={`text-xs border rounded-full px-2 py-0.5 whitespace-nowrap ${tonos[tono]}`}>{children}</span>;
}

/** Línea simple de precios en el tiempo, sin librerías. */
export function Grafica({ puntos, alto = 60 }: { puntos: { fecha: string; valor: number }[]; alto?: number }) {
  if (puntos.length === 0) return <p className='text-xs opacity-60'>Sin historial.</p>;
  if (puntos.length === 1) return <p className='text-xs opacity-60'>Un solo registro ({puntos[0].fecha}): todavía no hay cambios.</p>;
  const ancho = 240;
  const valores = puntos.map((p) => p.valor);
  const min = Math.min(...valores);
  const max = Math.max(...valores);
  const rango = max - min || 1;
  const x = (k: number) => (k / (puntos.length - 1)) * (ancho - 8) + 4;
  const y = (v: number) => alto - 4 - ((v - min) / rango) * (alto - 8);
  const d = puntos.map((p, k) => `${k === 0 ? 'M' : 'L'}${x(k).toFixed(1)},${y(p.valor).toFixed(1)}`).join(' ');
  return (
    <svg viewBox={`0 0 ${ancho} ${alto}`} className='w-full max-w-xs' role='img' aria-label='Historial de precio'>
      <path d={d} fill='none' stroke='#60a5fa' strokeWidth='2' />
      {puntos.map((p, k) => (
        <circle key={k} cx={x(k)} cy={y(p.valor)} r='3' fill='#60a5fa'>
          <title>{`${p.fecha}: ${p.valor.toLocaleString('es-CO')}`}</title>
        </circle>
      ))}
    </svg>
  );
}
