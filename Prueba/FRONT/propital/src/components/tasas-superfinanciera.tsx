import { useTasasLeasing } from '@/hooks/use-tasas-leasing';

/** Tabla con las tasas de leasing habitacional (en pesos) que las entidades reportaron a la Superfinanciera en la última semana publicada. */
export function TasasSuperfinanciera() {
  const { datos, error, cargando } = useTasasLeasing();

  if (cargando) return <p className='text-sm opacity-70'>Consultando la Superfinanciera…</p>;
  if (error || !datos) return <p className='text-sm opacity-70'>No se pudo consultar la Superfinanciera en este momento ({error}). Las condiciones por entidad de abajo siguen disponibles.</p>;

  const enPesos = datos.tasas.filter((t) => t.moneda === 'pesos');
  const grupos: Array<'VIS' | 'No VIS'> = ['VIS', 'No VIS'];

  return (
    <div className='flex flex-col gap-3 text-sm'>
      <p className='opacity-70'>
        Semana con corte al {datos.corte}. Es el promedio ponderado de lo que cada entidad desembolsó esa semana: sirve para comparar el mercado, pero no es la tasa que te ofrecerán. Una entidad que no aparece no reportó desembolsos esa semana.
      </p>
      <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
        {grupos.map((segmento) => {
          const filas = enPesos.filter((t) => t.segmento === segmento);
          return (
            <div key={segmento} className='flex flex-col gap-1'>
              <h3 className='font-medium'>Leasing {segmento} (pesos)</h3>
              {filas.length === 0 ? (
                <p className='opacity-70'>Sin desembolsos reportados.</p>
              ) : (
                filas.map((t) => (
                  <div key={t.entidad} className='flex justify-between gap-4 border-b border-white/10 py-1'>
                    <span>{t.entidad}</span>
                    <span className='text-right whitespace-nowrap'>
                      {t.tasa.toFixed(2)} % <span className='opacity-60 text-xs'>({t.creditos} {t.creditos === 1 ? 'crédito' : 'créditos'})</span>
                    </span>
                  </div>
                ))
              )}
            </div>
          );
        })}
      </div>
      <a className='underline text-xs opacity-80' href={datos.fuente} target='_blank' rel='noopener noreferrer'>
        Fuente: Superintendencia Financiera – Tasas de interés activas por tipo de crédito (datos abiertos)
      </a>
    </div>
  );
}
