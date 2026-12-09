import { Fragment, useEffect, useState } from 'react';
import Link from 'next/link';
import { LeasingSimulator } from '@/components/leasing-simulator';
import { TasasSuperfinanciera } from '@/components/tasas-superfinanciera';
import { Pagina, Seccion, Pestanas, Etiqueta, Dato } from '@/components/ui';
import { BENEFICIO_TRIBUTARIO, LIMITE_CANON, NOTA_SOBRE_PLANOS, type OpcionLeasing } from '@/data/leasing';
import { useOpcionesLeasing } from '@/hooks/use-opciones-leasing';
import { useTasasLeasing } from '@/hooks/use-tasas-leasing';
import { leerParametros } from '@/services/parametros';
import { tasasDeEntidad } from '@/data/tasas-superfinanciera';
import { pesos } from '@/utils/finanzas';

type Vista = 'simulador' | 'entidades' | 'semana' | 'beneficio';

function tonoSegmento(s: OpcionLeasing['segmento']) {
  return s === 'Segmento por confirmar' ? 'ambar' : 'neutro';
}

function DetalleEntidad({ o }: { o: OpcionLeasing }) {
  return (
    <div className='grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-2 text-sm py-2'>
      <div className='flex flex-col gap-1'>
        <span className='text-xs opacity-60'>Tasas publicadas</span>
        <span>{o.tasaTexto}</span>
      </div>
      <div className='flex flex-col gap-1'>
        <span className='text-xs opacity-60'>Requisitos</span>
        <span>{o.requisitos}</span>
      </div>
      <div className='flex flex-col gap-1'>
        <span className='text-xs opacity-60'>Valor del inmueble</span>
        <span>{o.valorInmueble}</span>
      </div>
      <div className='flex flex-col gap-1'>
        <span className='text-xs opacity-60'>Sobre planos</span>
        <span>{o.sobrePlanos}</span>
      </div>
      {o.notas && <p className='md:col-span-2 text-xs text-amber-300'>⚠️ {o.notas}</p>}
      <ul className='md:col-span-2 text-xs opacity-70 flex flex-wrap gap-x-4'>
        {o.fuentes.map((f) => (
          <li key={f.url}>
            <a className='underline' href={f.url} target='_blank' rel='noopener noreferrer'>{f.titulo}</a> ({f.fecha})
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Leasing() {
  const { opciones, fecha, origen } = useOpcionesLeasing();
  const { datos: semana } = useTasasLeasing();
  const [vista, setVista] = useState<Vista>('simulador');
  const [abierta, setAbierta] = useState<string | null>(null);
  const [uvt, setUvt] = useState<number | null>(null);

  useEffect(() => {
    leerParametros().then((p) => setUvt(p?.uvt ?? null)).catch(() => setUvt(null));
  }, []);

  return (
    <Pagina
      titulo='Leasing habitacional'
      descripcion={
        <>
          {origen === 'busqueda' ? 'Condiciones verificadas por la búsqueda semanal' : 'Condiciones revisadas'} el {fecha}. Son una referencia: confirma tasa, porcentaje y requisitos con cada entidad. Para comparar con arriendo o crédito, usa la <Link href='/calculadora' className='underline'>calculadora</Link>.
        </>
      }
    >
      <Pestanas
        opciones={[
          { valor: 'simulador', texto: 'Simulador' },
          { valor: 'entidades', texto: `Entidades (${opciones.length})` },
          { valor: 'semana', texto: 'Tasas de la semana' },
          { valor: 'beneficio', texto: 'Beneficio tributario' },
        ]}
        valor={vista}
        onCambio={setVista}
      />

      {vista === 'simulador' && (
        <Seccion titulo='¿Cuánto pagaría de canon?'>
          <LeasingSimulator />
        </Seccion>
      )}

      {vista === 'entidades' && (
        <Seccion titulo='Condiciones por entidad' extra={<span className='text-xs opacity-60'>Toca una fila para ver requisitos y fuentes</span>}>
          <div className='overflow-x-auto'>
            <table className='w-full text-sm'>
              <thead>
                <tr className='text-left opacity-60 text-xs'>
                  <th className='py-2 pr-3 font-normal'>Entidad</th>
                  <th className='py-2 pr-3 font-normal'>Tasa usada</th>
                  <th className='py-2 pr-3 font-normal'>Superfinanciera</th>
                  <th className='py-2 pr-3 font-normal'>Segmento</th>
                  <th className='py-2 pr-3 font-normal'>Financia</th>
                  <th className='py-2 pr-3 font-normal'>Opción de compra</th>
                  <th className='py-2 pr-3 font-normal'>Plazo</th>
                </tr>
              </thead>
              <tbody>
                {opciones.map((o) => {
                  const reportadas = tasasDeEntidad(semana, o.nombreSuperfinanciera);
                  return (
                    <Fragment key={o.id}>
                      <tr className='border-t border-white/10 cursor-pointer hover:bg-white/5 align-top' onClick={() => setAbierta(abierta === o.id ? null : o.id)}>
                        <td className='py-2 pr-3 font-medium whitespace-nowrap'>{abierta === o.id ? '▾' : '▸'} {o.entidad}</td>
                        <td className='py-2 pr-3 whitespace-nowrap'>{o.tasaEA != null ? `${o.tasaEA.toFixed(2)} %` : 'no publicada'}</td>
                        <td className='py-2 pr-3 whitespace-nowrap text-xs'>
                          {reportadas.length ? reportadas.map((t) => `${t.segmento} ${t.tasa.toFixed(2)} %`).join(' · ') : <span className='opacity-50'>sin reporte</span>}
                        </td>
                        <td className='py-2 pr-3'><Etiqueta tono={tonoSegmento(o.segmento)}>{o.segmento}</Etiqueta></td>
                        <td className='py-2 pr-3 min-w-[140px]'>{o.financiaTexto}</td>
                        <td className='py-2 pr-3 min-w-[140px]'>{o.opcionCompra}</td>
                        <td className='py-2 pr-3 min-w-[110px]'>{o.plazo}</td>
                      </tr>
                      {abierta === o.id && (
                        <tr>
                          <td colSpan={7} className='pb-3'>
                            <DetalleEntidad o={o} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p className='text-xs opacity-60'>{LIMITE_CANON}</p>
          <p className='text-xs opacity-60'>{NOTA_SOBRE_PLANOS}</p>
        </Seccion>
      )}

      {vista === 'semana' && (
        <Seccion titulo='Tasas reportadas a la Superfinanciera'>
          <TasasSuperfinanciera />
        </Seccion>
      )}

      {vista === 'beneficio' && (
        <Seccion titulo='Beneficio tributario'>
          <p className='text-sm'>{BENEFICIO_TRIBUTARIO.texto}</p>
          {uvt && (
            <div className='flex flex-col gap-1'>
              <Dato etiqueta='UVT vigente' valor={pesos(uvt)} />
              <Dato etiqueta='Tope anual de deducción (1.200 UVT)' valor={pesos(1200 * uvt)} fuerte />
              <Dato etiqueta='Tope mensual en la retención (100 UVT)' valor={pesos(100 * uvt)} />
            </div>
          )}
          <ul className='text-xs opacity-70 list-disc pl-4'>
            {BENEFICIO_TRIBUTARIO.fuentes.map((f) => (
              <li key={f.url}>
                <a className='underline' href={f.url} target='_blank' rel='noopener noreferrer'>{f.titulo}</a> ({f.fecha})
              </li>
            ))}
          </ul>
        </Seccion>
      )}
    </Pagina>
  );
}
