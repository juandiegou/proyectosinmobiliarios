import { useState } from 'react';
import { usePreferencias } from '@/hooks/use-preferencias';

type Modo = 'driving' | 'walking' | 'cycling';
const MODOS: { modo: Modo; texto: string }[] = [
  { modo: 'driving', texto: '🚗 Carro' },
  { modo: 'walking', texto: '🚶 A pie' },
  { modo: 'cycling', texto: '🚲 Bici' },
];

// Resultados ya consultados en esta visita (para no repetir llamadas a Mapbox).
const cache = new Map<string, { minutos: number; km: number } | null>();

async function consultar(modo: Modo, desde: [number, number], hasta: [number, number]) {
  const clave = `${modo}:${desde.join(',')}:${hasta.join(',')}`;
  if (cache.has(clave)) return cache.get(clave)!;
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  const url = `https://api.mapbox.com/directions/v5/mapbox/${modo}/${desde[1]},${desde[0]};${hasta[1]},${hasta[0]}?overview=false&access_token=${token}`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(String(r.status));
    const d = await r.json();
    const ruta = d.routes?.[0];
    const res = ruta ? { minutos: Math.round(ruta.duration / 60), km: ruta.distance / 1000 } : null;
    cache.set(clave, res);
    return res;
  } catch {
    return undefined; // error de red: no se guarda, se puede reintentar
  }
}

/** Tiempo estimado por ruta hasta el lugar de referencia del usuario, a pedido. */
export function TiempoDesplazamiento({ coords, aproximado }: { coords: [number, number] | null; aproximado: boolean }) {
  const { prefs } = usePreferencias();
  const [res, setRes] = useState<Partial<Record<Modo, { minutos: number; km: number } | null | 'error'>>>({});
  const [cargando, setCargando] = useState(false);

  if (!coords || !prefs.lugar || !process.env.NEXT_PUBLIC_MAPBOX_TOKEN) return null;
  const destino: [number, number] = [prefs.lugar.latitude, prefs.lugar.longitude];

  async function calcular() {
    setCargando(true);
    const salida: typeof res = {};
    for (const { modo } of MODOS) {
      const r = await consultar(modo, coords!, destino);
      salida[modo] = r === undefined ? 'error' : r;
    }
    setRes(salida);
    setCargando(false);
  }

  const hay = Object.keys(res).length > 0;
  return (
    <div className='text-xs flex flex-col gap-1'>
      {!hay ? (
        <button type='button' onClick={calcular} disabled={cargando} className='self-start underline opacity-80 hover:opacity-100'>
          {cargando ? 'Calculando…' : `⏱️ ¿Cuánto me demoro a ${prefs.lugar.nombre}?`}
        </button>
      ) : (
        <>
          <span className='opacity-70'>Por ruta hasta {prefs.lugar.nombre}{aproximado ? ' (desde el centro del barrio)' : ''}:</span>
          <span className='flex gap-3 flex-wrap'>
            {MODOS.map(({ modo, texto }) => {
              const r = res[modo];
              return (
                <span key={modo}>
                  {texto}: {r === 'error' ? 'no disponible' : r ? `${r.minutos} min · ${r.km.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km` : 'sin ruta'}
                </span>
              );
            })}
          </span>
          <span className='opacity-50'>Sin tráfico (Mapbox). Mapbox no calcula rutas en bus.</span>
        </>
      )}
    </div>
  );
}
