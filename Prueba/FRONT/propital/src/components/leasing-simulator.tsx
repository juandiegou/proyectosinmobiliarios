import { useEffect, useMemo, useState } from 'react';
import { LIMITE_CANON, NOTA_SOBRE_PLANOS, canonLeasing, type OpcionLeasing } from '@/data/leasing';
import { useOpcionesLeasing } from '@/hooks/use-opciones-leasing';
import { useArriendoReferencia } from '@/hooks/use-arriendo-referencia';
import { usePreferencias } from '@/hooks/use-preferencias';
import { tasasDeEntidad } from '@/data/tasas-superfinanciera';
import { useTasasLeasing } from '@/hooks/use-tasas-leasing';

interface Props {
  /** Valor del inmueble en pesos colombianos, si se conoce. */
  valorInicial?: number | null;
}

const pesos = (n: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n));

function aNumero(texto: string): number {
  const limpio = texto.replace(/[^\d,.-]/g, '').replace(/\./g, '').replace(',', '.');
  const n = Number(limpio);
  return Number.isFinite(n) ? n : 0;
}

function Campo({ etiqueta, children }: { etiqueta: string; children: React.ReactNode }) {
  return (
    <label className='flex flex-col gap-1 text-xs'>
      <span className='opacity-70'>{etiqueta}</span>
      {children}
    </label>
  );
}

const claseInput = 'bg-background border border-white/30 rounded-lg p-2 text-sm w-full focus:border-blue-500 focus:outline-hidden';

export function LeasingSimulator({ valorInicial }: Props) {
  const { opciones: OPCIONES_LEASING } = useOpcionesLeasing();
  const arriendoRef = useArriendoReferencia();
  const [entidadId, setEntidadId] = useState<string>(OPCIONES_LEASING[0].id);
  const entidad: OpcionLeasing = OPCIONES_LEASING.find((o) => o.id === entidadId) ?? OPCIONES_LEASING[0];

  const [valor, setValor] = useState<string>(valorInicial ? String(Math.round(valorInicial)) : '');
  const [financiaPct, setFinanciaPct] = useState<number>(80);
  const [tasa, setTasa] = useState<number>(entidad.tasaEA ?? 13);
  const [anios, setAnios] = useState<number>(20);
  const [opcionPct, setOpcionPct] = useState<number>(10);
  const { prefs, guardar } = usePreferencias();
  const [ingreso, setIngreso] = useState<string>('');
  useEffect(() => {
    if (prefs.ingresoMensual && !ingreso) setIngreso(String(prefs.ingresoMensual));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prefs.ingresoMensual]);
  const { datos: tasasSFC } = useTasasLeasing();
  const reportadas = tasasDeEntidad(tasasSFC, entidad.nombreSuperfinanciera);

  function elegirEntidad(id: string) {
    setEntidadId(id);
    const nueva = OPCIONES_LEASING.find((o) => o.id === id);
    if (nueva?.tasaEA != null) setTasa(nueva.tasaEA);
    if (nueva?.financiaMaxPct != null && financiaPct > nueva.financiaMaxPct) setFinanciaPct(nueva.financiaMaxPct);
  }

  const r = useMemo(() => {
    const v = aNumero(valor);
    const financiado = (v * financiaPct) / 100;
    const meses = anios * 12;
    const canon = canonLeasing(financiado, tasa, meses, opcionPct);
    const canonSinOpcion = canonLeasing(financiado, tasa, meses, 0);
    const ing = aNumero(ingreso);
    return {
      v,
      financiado,
      inicial: v - financiado,
      opcion: (financiado * opcionPct) / 100,
      canon,
      canonSinOpcion,
      ing,
      pctIngreso: ing > 0 ? (canon / ing) * 100 : null,
      ingresoMin30: canon / 0.3,
      ingresoMin40: canon / 0.4,
    };
  }, [valor, financiaPct, tasa, anios, opcionPct, ingreso]);

  const fila = (etiqueta: string, valorTexto: string, destacado = false) => (
    <div className={`flex justify-between gap-4 text-sm ${destacado ? 'font-semibold' : ''}`}>
      <span className='opacity-70'>{etiqueta}</span>
      <span className='text-right'>{valorTexto}</span>
    </div>
  );

  return (
    <div className='flex flex-col gap-3'>
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-3'>
        <Campo etiqueta='Entidad (carga su tasa de referencia)'>
          <select className={claseInput} value={entidadId} onChange={(e) => elegirEntidad(e.target.value)}>
            {OPCIONES_LEASING.map((o) => (
              <option key={o.id} value={o.id}>
                {o.entidad} · {o.segmento}
              </option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta='Valor del inmueble (COP)'>
          <input className={claseInput} inputMode='numeric' value={valor} onChange={(e) => setValor(e.target.value)} placeholder='Ej. 160000000' />
        </Campo>
        <Campo etiqueta={`Porcentaje financiado: ${financiaPct} %`}>
          <input type='range' className='accent-blue-600' min={50} max={entidad.financiaMaxPct ?? 90} step={5} value={financiaPct} onChange={(e) => setFinanciaPct(Number(e.target.value))} />
        </Campo>
        <Campo etiqueta='Tasa efectiva anual (%)'>
          <input className={claseInput} type='number' step={0.01} min={0} value={tasa} onChange={(e) => setTasa(Number(e.target.value))} />
          {tasasSFC && (
            <span className='opacity-70'>
              {reportadas.length > 0 ? (
                <>
                  Reportada a la Superfinanciera (semana al {tasasSFC.corte}):{' '}
                  {reportadas.map((t) => (
                    <button key={t.segmento} type='button' className='underline mr-2' onClick={() => setTasa(t.tasa)}>
                      {t.segmento} {t.tasa.toFixed(2)} %
                    </button>
                  ))}
                </>
              ) : (
                <>Sin desembolsos de leasing reportados a la Superfinanciera en la semana al {tasasSFC.corte}.</>
              )}
            </span>
          )}
        </Campo>
        <Campo etiqueta={`Plazo: ${anios} años`}>
          <input type='range' className='accent-blue-600' min={5} max={30} step={1} value={anios} onChange={(e) => setAnios(Number(e.target.value))} />
        </Campo>
        <Campo etiqueta={`Opción de compra: ${opcionPct} % del valor financiado`}>
          <input type='range' className='accent-blue-600' min={0} max={30} step={1} value={opcionPct} onChange={(e) => setOpcionPct(Number(e.target.value))} />
        </Campo>
        <Campo etiqueta='Tu ingreso mensual (opcional; se guarda solo en este navegador)'>
          <input className={claseInput} inputMode='numeric' value={ingreso} onChange={(e) => { setIngreso(e.target.value); guardar({ ingresoMensual: aNumero(e.target.value) || null }); }} placeholder='Ej. 4900000' />
        </Campo>
      </div>

      {r.v > 0 ? (
        <div className='flex flex-col gap-1 border border-white/20 rounded-lg p-3'>
          {fila('Valor financiado', pesos(r.financiado))}
          {fila('Cuota inicial que pones tú', pesos(r.inicial))}
          {fila('Valor de la opción de compra (al final)', pesos(r.opcion))}
          {fila('Canon mensual estimado', pesos(r.canon), true)}
          {fila('Canon sin opción de compra (0 %)', pesos(r.canonSinOpcion))}
          {r.pctIngreso !== null && fila('Canon frente a tu ingreso', `${r.pctIngreso.toFixed(1)} %`)}
          {fila('Ingreso mínimo si el límite es 30 %', pesos(r.ingresoMin30))}
          {fila('Ingreso mínimo si el límite es 40 %', pesos(r.ingresoMin40))}
          {arriendoRef && arriendoRef.cantidad > 0 && (
            <>
              {fila(`Tu arriendo de referencia (promedio de ${arriendoRef.cantidad} marcados ⭐)`, pesos(arriendoRef.promedio))}
              {fila(
                r.canon >= arriendoRef.promedio ? 'Pagarías de más con leasing' : 'Pagarías de menos con leasing',
                `${pesos(Math.abs(r.canon - arriendoRef.promedio))} al mes`,
                true,
              )}
              <p className='text-xs opacity-60'>El canon no incluye seguros ni administración del edificio; el arriendo de referencia sí incluye administración.</p>
            </>
          )}
          {arriendoRef && arriendoRef.cantidad === 0 && (
            <p className='text-xs opacity-60'>Marca arriendos con ⭐ en Mis arriendos para compararlos con este canon.</p>
          )}
          <p className='text-xs opacity-60 pt-1'>
            Cálculo propio sin seguros ni gastos de escrituración. No es una oferta ni una preaprobación: la tasa y el monto los define la entidad.
          </p>
        </div>
      ) : (
        <p className='text-sm opacity-70'>Escribe el valor del inmueble para ver el canon estimado.</p>
      )}

      <details className='text-sm border border-white/20 rounded-lg p-3'>
        <summary className='cursor-pointer font-medium'>Condiciones publicadas de {entidad.entidad}</summary>
        <div className='flex flex-col gap-1 pt-2'>
          {fila('Tasa', entidad.tasaTexto)}
          {fila('Segmento', entidad.segmento)}
          {fila('Financia', entidad.financiaTexto)}
          {fila('Opción de compra', entidad.opcionCompra)}
          {fila('Plazo', entidad.plazo)}
          {fila('Valor del inmueble', entidad.valorInmueble)}
          {fila('Requisitos', entidad.requisitos)}
          {fila('Sobre planos', entidad.sobrePlanos)}
          {entidad.notas && <p className='text-xs pt-1'>⚠️ {entidad.notas}</p>}
          <ul className='text-xs opacity-80 pt-1 list-disc pl-4'>
            {entidad.fuentes.map((f) => (
              <li key={f.url}>
                <a className='underline' href={f.url} target='_blank' rel='noopener noreferrer'>
                  {f.titulo}
                </a>{' '}
                ({f.fecha})
              </li>
            ))}
          </ul>
        </div>
      </details>
      <p className='text-xs opacity-60'>{LIMITE_CANON}</p>
      <p className='text-xs opacity-60'>{NOTA_SOBRE_PLANOS}</p>
    </div>
  );
}
