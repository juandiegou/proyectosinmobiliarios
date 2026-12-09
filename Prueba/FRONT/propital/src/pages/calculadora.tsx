import { useEffect, useMemo, useState } from 'react';
import { Pagina, Seccion, Pestanas, Campo, Dato, Etiqueta, claseInput, claseBoton } from '@/components/ui';
import { usePreferencias } from '@/hooks/use-preferencias';
import { useOpcionesLeasing } from '@/hooks/use-opciones-leasing';
import { useArriendoReferencia } from '@/hooks/use-arriendo-referencia';
import { leerParametros, type ParametrosVivienda, type Subsidio } from '@/services/parametros';
import { aNumero, compararOpciones, pesos, type EntradaComparacion } from '@/utils/finanzas';

type Vista = 'comparar' | 'subsidios';

function CampoPesos({ etiqueta, valor, onCambio, ayuda }: { etiqueta: string; valor: number; onCambio: (n: number) => void; ayuda?: string }) {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda}>
      <input className={claseInput} inputMode='numeric' value={valor ? valor.toLocaleString('es-CO') : ''} onChange={(e) => onCambio(aNumero(e.target.value))} placeholder='0' />
    </Campo>
  );
}

function CampoPct({ etiqueta, valor, onCambio, ayuda }: { etiqueta: string; valor: number; onCambio: (n: number) => void; ayuda?: string }) {
  return (
    <Campo etiqueta={etiqueta} ayuda={ayuda}>
      <input className={claseInput} type='number' step={0.1} min={0} value={valor} onChange={(e) => onCambio(Number(e.target.value) || 0)} />
    </Campo>
  );
}

/** Monto de un subsidio para un ingreso, según sus tramos en salarios mínimos. */
function montoSubsidio(s: Subsidio, ingreso: number, smmlv: number): number {
  const enSmmlv = ingreso / smmlv;
  const tramo = s.tramos.find((t) => enSmmlv > t.ingreso_desde_smmlv - 1e-9 && enSmmlv <= t.ingreso_hasta_smmlv + 1e-9);
  return tramo ? tramo.monto_smmlv * smmlv : 0;
}

export default function Calculadora() {
  const [vista, setVista] = useState<Vista>('comparar');
  const { prefs, guardar } = usePreferencias();
  const { opciones } = useOpcionesLeasing();
  const ref = useArriendoReferencia();
  const [params, setParams] = useState<ParametrosVivienda | null>(null);

  const [e, setE] = useState<EntradaComparacion>({
    arriendoMes: 0,
    incrementoArriendoPct: 0,
    precioVivienda: 0,
    cuotaInicial: 0,
    gastosCierre: 0,
    tasaCreditoEA: 0,
    tasaLeasingEA: 0,
    opcionCompraPct: 10,
    plazoAnios: 20,
    valorizacionPct: 0,
    rentabilidadPct: 0,
    tarifaMarginalPct: 0,
    uvt: null,
  });
  const [financiaPct, setFinanciaPct] = useState(80);
  const set = (c: Partial<EntradaComparacion>) => setE((x) => ({ ...x, ...c }));

  useEffect(() => {
    leerParametros().then(setParams).catch(() => setParams(null));
  }, []);
  useEffect(() => {
    if (params?.uvt) set({ uvt: params.uvt });
  }, [params]);
  useEffect(() => {
    if (ref && ref.cantidad > 0) setE((x) => (x.arriendoMes ? x : { ...x, arriendoMes: Math.round(ref.promedio) }));
  }, [ref]);
  useEffect(() => {
    const t = opciones.find((o) => o.tasaEA != null)?.tasaEA;
    if (t) setE((x) => (x.tasaLeasingEA ? x : { ...x, tasaLeasingEA: t, tasaCreditoEA: t }));
  }, [opciones]);
  useEffect(() => {
    if (prefs.ahorros) setE((x) => (x.cuotaInicial ? x : { ...x, cuotaInicial: prefs.ahorros! }));
  }, [prefs.ahorros]);

  const horizontes = [5, 10, 20];
  const resultados = useMemo(
    () => (e.precioVivienda > 0 && e.arriendoMes > 0 ? horizontes.map((h) => ({ h, r: compararOpciones(e, h) })) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [e],
  );

  // ---- subsidios
  const ingreso = prefs.ingresoMensual ?? 0;
  const ahorros = prefs.ahorros ?? 0;
  const precio = e.precioVivienda;
  const topeVis = params ? params.tope_vis_smmlv * params.smmlv : null;
  const cuotaInicialRequerida = precio * (1 - financiaPct / 100);
  const subsidios = (params?.subsidios ?? []).map((s) => ({ s, monto: params ? montoSubsidio(s, ingreso, params.smmlv) : 0 }));
  const aplicables = subsidios.filter((x) => x.monto > 0 && x.s.estado !== 'cerrado' && topeVis !== null && precio > 0 && precio <= topeVis);
  const mejor = aplicables.reduce((m, x) => (x.monto > m ? x.monto : m), 0);

  return (
    <Pagina
      titulo='Calculadora'
      descripcion='Estimaciones para decidir; no son una oferta ni una preaprobación. Cambia cualquier valor: lo que no sabes déjalo en 0 y el resultado te dirá qué supone.'
    >
      <Pestanas
        opciones={[
          { valor: 'comparar', texto: '¿Arriendo o compro?' },
          { valor: 'subsidios', texto: 'Subsidios' },
        ]}
        valor={vista}
        onCambio={setVista}
      />

      {vista === 'comparar' && (
        <>
          <Seccion titulo='Tus datos'>
            <div className='grid grid-cols-1 sm:grid-cols-3 gap-3'>
              <CampoPesos etiqueta='Arriendo mensual (con administración)' valor={e.arriendoMes} onCambio={(v) => set({ arriendoMes: v })} ayuda={ref && ref.cantidad > 0 ? `Promedio de tus ${ref.cantidad} arriendos ⭐: ${pesos(ref.promedio)}` : undefined} />
              <CampoPesos etiqueta='Precio de la vivienda' valor={e.precioVivienda} onCambio={(v) => set({ precioVivienda: v })} />
              <CampoPesos etiqueta='Cuota inicial (ahorros + subsidio)' valor={e.cuotaInicial} onCambio={(v) => set({ cuotaInicial: v })} />
              <CampoPesos etiqueta='Gastos de cierre' valor={e.gastosCierre} onCambio={(v) => set({ gastosCierre: v })} ayuda='Escrituración, registro, avalúo y estudio.' />
              <CampoPct etiqueta='Tasa del crédito (% E.A.)' valor={e.tasaCreditoEA} onCambio={(v) => set({ tasaCreditoEA: v })} ayuda='Pon la que te ofrezca el banco.' />
              <CampoPct etiqueta='Tasa del leasing (% E.A.)' valor={e.tasaLeasingEA} onCambio={(v) => set({ tasaLeasingEA: v })} />
              <CampoPct etiqueta='Opción de compra del leasing (%)' valor={e.opcionCompraPct} onCambio={(v) => set({ opcionCompraPct: v })} />
              <CampoPct etiqueta='Plazo (años)' valor={e.plazoAnios} onCambio={(v) => set({ plazoAnios: Math.max(1, v) })} />
            </div>
          </Seccion>
          <Seccion titulo='Supuestos (cámbialos)'>
            <div className='grid grid-cols-1 sm:grid-cols-4 gap-3'>
              <CampoPct etiqueta='Aumento anual del arriendo (%)' valor={e.incrementoArriendoPct} onCambio={(v) => set({ incrementoArriendoPct: v })} />
              <CampoPct etiqueta='Valorización anual de la vivienda (%)' valor={e.valorizacionPct} onCambio={(v) => set({ valorizacionPct: v })} />
              <CampoPct etiqueta='Rentabilidad de tus ahorros si arriendas (%)' valor={e.rentabilidadPct} onCambio={(v) => set({ rentabilidadPct: v })} />
              <CampoPct etiqueta='Tu tarifa marginal de renta (%)' valor={e.tarifaMarginalPct} onCambio={(v) => set({ tarifaMarginalPct: v })} ayuda={params?.uvt ? `Deducción de intereses hasta 1.200 UVT al año (${pesos(1200 * params.uvt)}).` : 'Sin UVT cargada: no se calcula el beneficio.'} />
            </div>
          </Seccion>

          {resultados.length === 0 ? (
            <Seccion>
              <p className='text-sm opacity-70'>Escribe el arriendo mensual y el precio de la vivienda para ver la comparación.</p>
            </Seccion>
          ) : (
            <Seccion titulo='Resultado' extra={<span className='text-xs opacity-60'>Costo neto = lo pagado − lo que queda como patrimonio − lo que rinden tus ahorros − el beneficio tributario</span>}>
              <div className='overflow-x-auto'>
                <table className='w-full text-sm'>
                  <thead>
                    <tr className='text-left opacity-70'>
                      <th className='py-2 pr-3 font-normal'>Horizonte</th>
                      <th className='py-2 pr-3 font-normal'>Arriendo</th>
                      <th className='py-2 pr-3 font-normal'>Crédito</th>
                      <th className='py-2 pr-3 font-normal'>Leasing</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resultados.map(({ h, r }) => {
                      const menor = Math.min(r.arriendo.costoNeto, r.credito.costoNeto, r.leasing.costoNeto);
                      const celda = (o: typeof r.arriendo) => (
                        <td className={`py-2 pr-3 align-top ${o.costoNeto === menor ? 'text-green-300 font-semibold' : ''}`}>
                          {pesos(o.costoNeto)}
                          <div className='text-xs opacity-60 font-normal'>
                            pagado {pesos(o.pagado)}
                            {o.patrimonio > 0 && ` · patrimonio ${pesos(o.patrimonio)}`}
                            {o.rendimiento > 0 && ` · rendimiento ${pesos(o.rendimiento)}`}
                            {o.beneficioTributario > 0 && ` · beneficio ${pesos(o.beneficioTributario)}`}
                          </div>
                        </td>
                      );
                      return (
                        <tr key={h} className='border-t border-white/10'>
                          <td className='py-2 pr-3 align-top'>{h} años</td>
                          {celda(r.arriendo)}
                          {celda(r.credito)}
                          {celda(r.leasing)}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className='grid grid-cols-1 sm:grid-cols-3 gap-2'>
                <Dato etiqueta='Primer arriendo' valor={pesos(resultados[0].r.arriendo.cuotaInicialMes)} />
                <Dato etiqueta='Cuota del crédito' valor={pesos(resultados[0].r.credito.cuotaInicialMes)} />
                <Dato etiqueta='Canon del leasing' valor={pesos(resultados[0].r.leasing.cuotaInicialMes)} />
              </div>
              <p className='text-xs opacity-60'>
                Sin seguros ni impuesto predial. En verde, la opción con menor costo neto en cada horizonte. Con los supuestos en 0, la vivienda no se valoriza, el arriendo no sube y tus ahorros no rinden: el resultado cambia mucho con esos valores.
              </p>
            </Seccion>
          )}
        </>
      )}

      {vista === 'subsidios' && (
        <>
          <Seccion titulo='Tus datos' extra={<span className='text-xs opacity-60'>Se guardan solo en este navegador</span>}>
            <div className='grid grid-cols-1 sm:grid-cols-4 gap-3'>
              <CampoPesos etiqueta='Ingreso mensual del hogar' valor={ingreso} onCambio={(v) => guardar({ ingresoMensual: v || null })} />
              <CampoPesos etiqueta='Ahorros para la cuota inicial' valor={ahorros} onCambio={(v) => guardar({ ahorros: v || null })} />
              <CampoPesos etiqueta='Precio de la vivienda' valor={e.precioVivienda} onCambio={(v) => set({ precioVivienda: v })} />
              <CampoPct etiqueta='Porcentaje que financia el banco' valor={financiaPct} onCambio={(v) => setFinanciaPct(Math.min(100, v))} />
            </div>
          </Seccion>

          {!params ? (
            <Seccion>
              <p className='text-sm opacity-70'>Todavía no hay parámetros de subsidios cargados. Los trae la búsqueda de cada viernes.</p>
            </Seccion>
          ) : (
            <>
              <Seccion titulo={`Parámetros ${params.anio}`} extra={<span className='text-xs opacity-60'>Verificados el {params.verificado_en}</span>}>
                <div className='grid grid-cols-1 sm:grid-cols-3 gap-2'>
                  <Dato etiqueta='Salario mínimo' valor={pesos(params.smmlv)} />
                  <Dato etiqueta='Tope VIS' valor={`${params.tope_vis_smmlv} SMMLV · ${pesos(params.tope_vis_smmlv * params.smmlv)}`} />
                  <Dato etiqueta='Tope VIP' valor={`${params.tope_vip_smmlv} SMMLV · ${pesos(params.tope_vip_smmlv * params.smmlv)}`} />
                </div>
                <p className='text-xs opacity-60'>{params.tope_vis_texto}</p>
                {ingreso > 0 && <p className='text-sm'>Tu ingreso equivale a {(ingreso / params.smmlv).toLocaleString('es-CO', { maximumFractionDigits: 2 })} salarios mínimos.</p>}
                {precio > 0 && topeVis !== null && precio > topeVis && <p className='text-sm text-amber-300'>La vivienda pasa el tope VIS: estos subsidios no aplican.</p>}
              </Seccion>

              {subsidios.map(({ s, monto }) => (
                <Seccion key={s.id} titulo={s.nombre} extra={<Etiqueta tono={s.estado === 'vigente' ? 'verde' : s.estado === 'cerrado' ? 'rojo' : 'ambar'}>{s.estado}</Etiqueta>}>
                  <p className='text-xs opacity-80'>{s.estado_texto}</p>
                  <div className='flex flex-col gap-1'>
                    {s.tramos.map((t, k) => (
                      <Dato key={k} etiqueta={`Ingresos de ${t.ingreso_desde_smmlv} a ${t.ingreso_hasta_smmlv} SMMLV`} valor={`${t.monto_smmlv} SMMLV · ${pesos(t.monto_smmlv * params.smmlv)}`} />
                    ))}
                  </div>
                  <Dato etiqueta='Para tu ingreso' valor={ingreso ? (monto ? pesos(monto) : 'No aplica por ingreso') : 'Escribe tu ingreso'} fuerte />
                  <p className='text-xs opacity-70'>Aplica a: {s.aplica_a}</p>
                  <p className='text-xs opacity-70'>Requisitos: {s.requisitos}</p>
                  {s.concurrencia && <p className='text-xs opacity-70'>Con otros subsidios: {s.concurrencia}</p>}
                  <ul className='text-xs opacity-70 list-disc pl-4'>
                    {s.fuentes.map((f) => (
                      <li key={f.url}>
                        <a href={f.url} target='_blank' rel='noopener noreferrer' className='underline'>{f.titulo}</a> ({f.fecha})
                      </li>
                    ))}
                  </ul>
                </Seccion>
              ))}

              {precio > 0 && (
                <Seccion titulo='Cierre de la cuota inicial'>
                  <Dato etiqueta={`Cuota inicial (${100 - financiaPct} % del precio)`} valor={pesos(cuotaInicialRequerida)} />
                  <Dato etiqueta='Tus ahorros' valor={pesos(ahorros)} />
                  <Dato etiqueta='Subsidio que podría aplicar' valor={mejor ? pesos(mejor) : 'ninguno'} />
                  <Dato
                    etiqueta={cuotaInicialRequerida - ahorros - mejor > 0 ? 'Te faltaría' : 'Te sobraría'}
                    valor={pesos(Math.abs(cuotaInicialRequerida - ahorros - mejor))}
                    fuerte
                  />
                  <p className='text-xs opacity-60'>
                    Se toma el subsidio más alto que no esté cerrado; los que están “por confirmar” pueden no salir. No se suman subsidios entre sí: revisa la nota de concurrencia de cada uno.
                  </p>
                  <button className={`${claseBoton} self-start`} onClick={() => { set({ cuotaInicial: ahorros + mejor }); setVista('comparar'); }}>
                    Usar esta cuota inicial en “¿Arriendo o compro?”
                  </button>
                </Seccion>
              )}
            </>
          )}
        </>
      )}
    </Pagina>
  );
}
