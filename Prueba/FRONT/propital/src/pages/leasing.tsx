import Head from 'next/head';
import { LeasingSimulator } from '@/components/leasing-simulator';
import { TasasSuperfinanciera } from '@/components/tasas-superfinanciera';
import { BENEFICIO_TRIBUTARIO } from '@/data/leasing';
import { useOpcionesLeasing } from '@/hooks/use-opciones-leasing';

export default function Leasing() {
  const { opciones: OPCIONES_LEASING, fecha: FECHA_REVISION, origen } = useOpcionesLeasing();
  return (
    <main className='min-h-full bg-background p-3 md:p-6'>
      <Head>
        <title>Leasing habitacional</title>
      </Head>
      <div className='max-w-5xl mx-auto flex flex-col gap-6 text-white'>
        <header className='flex flex-col gap-1'>
          <h1 className='text-xl font-semibold'>Opciones de leasing habitacional</h1>
          <p className='text-sm opacity-70'>
            {origen === 'busqueda' ? 'Condiciones verificadas por la búsqueda semanal' : 'Datos públicos revisados'} el {FECHA_REVISION}. Son una referencia: confirma tasa, porcentaje financiado y requisitos con cada entidad antes de decidir.
          </p>
        </header>

        <section className='bg-backgroundDark rounded-xl p-4 flex flex-col gap-3'>
          <h2 className='font-semibold text-base'>Simulador de canon</h2>
          <LeasingSimulator />
        </section>

        <section className='bg-backgroundDark rounded-xl p-4 flex flex-col gap-3'>
          <h2 className='font-semibold text-base'>Tasas reportadas esta semana a la Superfinanciera</h2>
          <TasasSuperfinanciera />
        </section>

        <section className='flex flex-col gap-3'>
          <h2 className='font-semibold text-base'>Condiciones publicadas por entidad</h2>
          <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
            {OPCIONES_LEASING.map((o) => (
              <article key={o.id} className='bg-backgroundDark rounded-xl p-4 flex flex-col gap-2 text-sm'>
                <div className='flex justify-between items-baseline gap-2'>
                  <h3 className='font-semibold text-base'>{o.entidad}</h3>
                  <span className='text-xs border border-white/30 rounded-full px-2 py-0.5'>{o.segmento}</span>
                </div>
                <p><span className='opacity-70'>Tasa: </span>{o.tasaTexto}</p>
                <p><span className='opacity-70'>Financia: </span>{o.financiaTexto}</p>
                <p><span className='opacity-70'>Opción de compra: </span>{o.opcionCompra}</p>
                <p><span className='opacity-70'>Plazo: </span>{o.plazo}</p>
                <p><span className='opacity-70'>Valor del inmueble: </span>{o.valorInmueble}</p>
                <p><span className='opacity-70'>Requisitos: </span>{o.requisitos}</p>
                <p><span className='opacity-70'>Sobre planos: </span>{o.sobrePlanos}</p>
                {o.notas && <p className='text-xs'>⚠️ {o.notas}</p>}
                <ul className='text-xs opacity-80 list-disc pl-4'>
                  {o.fuentes.map((f) => (
                    <li key={f.url}>
                      <a className='underline' href={f.url} target='_blank' rel='noopener noreferrer'>{f.titulo}</a> ({f.fecha})
                    </li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </section>

        <section className='bg-backgroundDark rounded-xl p-4 flex flex-col gap-2 text-sm'>
          <h2 className='font-semibold text-base'>Beneficio tributario</h2>
          <p>{BENEFICIO_TRIBUTARIO.texto}</p>
          <ul className='text-xs opacity-80 list-disc pl-4'>
            {BENEFICIO_TRIBUTARIO.fuentes.map((f) => (
              <li key={f.url}>
                <a className='underline' href={f.url} target='_blank' rel='noopener noreferrer'>{f.titulo}</a> ({f.fecha})
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
