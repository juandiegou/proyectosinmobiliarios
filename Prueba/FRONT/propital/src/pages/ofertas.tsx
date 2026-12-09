import { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import { SkeletonLista } from '@/components/skeleton';
import { PropertyPanel } from '@/components/property-panel';
import { listarOfertasExternas } from '@/services/ofertas';
import { obtenerTasas, type Tasas } from '@/services/currency';
import type { Property } from '@/types';

const pesos = (n: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n));

export default function Ofertas() {
  const [ofertas, setOfertas] = useState<Property[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<Property | null>(null);
  const [municipio, setMunicipio] = useState('Todos');
  const [tasas, setTasas] = useState<Tasas | null>(null);

  useEffect(() => {
    listarOfertasExternas()
      .then(setOfertas)
      .catch(() => setError('No se pudieron cargar las ofertas.'))
      .finally(() => setCargando(false));
    obtenerTasas().then(setTasas).catch(() => setTasas(null));
  }, []);

  const municipios = useMemo(
    () => ['Todos', ...Array.from(new Set(ofertas.map((o) => o.details?.municipio).filter(Boolean)))],
    [ofertas],
  );
  const visibles = municipio === 'Todos' ? ofertas : ofertas.filter((o) => o.details?.municipio === municipio);

  return (
    <main className='min-h-full bg-background p-3 md:p-6'>
      <Head>
        <title>Ofertas de vivienda</title>
      </Head>
      <div className='max-w-5xl mx-auto flex flex-col gap-4 text-white'>
        <header className='flex flex-col gap-1'>
          <h1 className='text-xl font-semibold'>Ofertas de vivienda</h1>
          <p className='text-sm opacity-70'>
            Proyectos encontrados por la búsqueda semanal, con su fuente y la fecha en que se vieron. Son datos publicados por terceros: confirma precio y disponibilidad en la fuente antes de decidir.
          </p>
        </header>

        {municipios.length > 2 && (
          <div className='flex gap-2 flex-wrap text-sm'>
            {municipios.map((m) => (
              <button
                key={m}
                onClick={() => setMunicipio(m)}
                className={`rounded-full px-3 py-1 border ${municipio === m ? 'border-blue-500 bg-blue-900/40' : 'border-white/30'}`}
              >
                {m}
              </button>
            ))}
          </div>
        )}

        {abierta && (
          <PropertyPanel property={abierta} onClose={() => setAbierta(null)} monedaElegida='COP' tasas={tasas} />
        )}

        {cargando ? (
          <SkeletonLista />
        ) : error ? (
          <p className='text-sm opacity-70'>{error}</p>
        ) : visibles.length === 0 ? (
          <p className='text-sm opacity-70'>Todavía no hay ofertas. Aparecerán después de la próxima búsqueda semanal.</p>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
            {visibles.map((o) => (
              <button
                key={o.id}
                onClick={() => {
                  setAbierta(o);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                className='text-left bg-backgroundDark rounded-xl p-4 flex flex-col gap-1 text-sm hover:ring-1 hover:ring-blue-500'
              >
                <div className='flex justify-between gap-2 items-baseline'>
                  <h2 className='font-semibold text-base'>{o.address}</h2>
                  {o.details?.segmento && <span className='text-xs border border-white/30 rounded-full px-2 py-0.5'>{o.details.segmento}</span>}
                </div>
                <p>
                  <span className='opacity-70'>Desde </span>
                  {pesos(o.price)}
                  {o.size_sqft ? <span className='opacity-70'> · {o.size_sqft} m²</span> : null}
                </p>
                {o.details?.constructora && <p className='opacity-70'>{o.details.constructora}</p>}
                <p className='text-xs opacity-60'>Última revisión: {o.ultima_vez_vista ?? 'sin fecha'}</p>
              </button>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
