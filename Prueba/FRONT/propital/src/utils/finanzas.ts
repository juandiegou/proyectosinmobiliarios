// Cálculos de la búsqueda de vivienda. Son estimaciones sin seguros: no reemplazan la oferta de una entidad.

export const pesos = (n: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n));

/** Convierte texto como "1.500.000" o "$ 1,500,000" a número (0 si no hay dígitos). */
export function aNumero(texto: string): number {
  const solo = texto.replace(/[^\d]/g, '');
  return solo ? Number(solo) : 0;
}

/** Tasa mensual equivalente a una efectiva anual en % (12 -> 0,00949). */
export function tasaMensual(tasaEAPct: number): number {
  return Math.pow(1 + tasaEAPct / 100, 1 / 12) - 1;
}

/** Cuota fija mensual de un préstamo que termina con un saldo final (0 en crédito; la opción de compra en leasing). */
export function cuotaFija(monto: number, tasaEAPct: number, meses: number, saldoFinal = 0): number {
  if (monto <= 0 || meses <= 0) return 0;
  const i = tasaMensual(tasaEAPct);
  if (i === 0) return (monto - saldoFinal) / meses;
  return ((monto - saldoFinal / Math.pow(1 + i, meses)) * i) / (1 - Math.pow(1 + i, -meses));
}

/** Saldo pendiente después de t pagos de una cuota fija. */
export function saldoTras(monto: number, tasaEAPct: number, cuota: number, t: number): number {
  const i = tasaMensual(tasaEAPct);
  if (i === 0) return Math.max(monto - cuota * t, 0);
  return monto * Math.pow(1 + i, t) - (cuota * (Math.pow(1 + i, t) - 1)) / i;
}

/** Distancia en línea recta entre dos puntos, en km (fórmula del haversine). */
export function distanciaKm(a: [number, number], b: [number, number]): number {
  const rad = (g: number) => (g * Math.PI) / 180;
  const dLat = rad(b[0] - a[0]);
  const dLon = rad(b[1] - a[1]);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.sqrt(h));
}

export interface EntradaComparacion {
  arriendoMes: number;
  incrementoArriendoPct: number; // anual
  precioVivienda: number;
  cuotaInicial: number; // ahorros + subsidio que se aportan al inicio
  gastosCierre: number; // escrituración, registro, avalúo, estudio
  tasaCreditoEA: number;
  tasaLeasingEA: number;
  opcionCompraPct: number; // % del valor financiado en leasing
  plazoAnios: number;
  valorizacionPct: number; // anual
  rentabilidadPct: number; // anual, de lo que no se gasta en comprar
  tarifaMarginalPct: number; // para la deducción de intereses
  uvt: number | null;
}

export interface ResultadoOpcion {
  pagado: number; // todo lo que salió del bolsillo en el horizonte
  patrimonio: number; // valor de la vivienda menos lo que se debe (0 en arriendo)
  rendimiento: number; // lo que habría ganado el dinero no usado (solo arriendo)
  beneficioTributario: number;
  costoNeto: number; // pagado − patrimonio − rendimiento − beneficio
  cuotaInicialMes: number; // primera cuota o primer arriendo
}

/**
 * Compara arriendo, crédito hipotecario y leasing a un horizonte en años.
 * Costo neto = lo pagado − el patrimonio acumulado − lo que rinde el dinero no gastado − el beneficio tributario.
 * La deducción de intereses se limita a 1.200 UVT al año (art. 119 del Estatuto Tributario).
 */
export function compararOpciones(e: EntradaComparacion, horizonteAnios: number) {
  const meses = Math.round(horizonteAnios * 12);
  const n = Math.round(e.plazoAnios * 12);
  const financiado = Math.max(e.precioVivienda - e.cuotaInicial, 0);
  const valorFinal = e.precioVivienda * Math.pow(1 + e.valorizacionPct / 100, horizonteAnios);
  const topeDeduccionAnual = e.uvt ? 1200 * e.uvt : 0;

  function financiar(tasa: number, saldoFinal: number): ResultadoOpcion {
    const cuota = cuotaFija(financiado, tasa, n, saldoFinal);
    const i = tasaMensual(tasa);
    let saldo = financiado;
    let pagado = e.cuotaInicial + e.gastosCierre;
    let beneficio = 0;
    let interesesAnio = 0;
    for (let m = 1; m <= meses; m++) {
      if (m <= n) {
        const interes = saldo * i;
        saldo = saldo + interes - cuota;
        pagado += cuota;
        interesesAnio += interes;
      } else if (m === n + 1 && saldoFinal > 0) {
        pagado += saldo; // se ejerce la opción de compra
        saldo = 0;
      }
      if (m % 12 === 0 || m === meses) {
        beneficio += Math.min(interesesAnio, topeDeduccionAnual) * (e.tarifaMarginalPct / 100);
        interesesAnio = 0;
      }
    }
    const patrimonio = valorFinal - Math.max(saldo, 0);
    return { pagado, patrimonio, rendimiento: 0, beneficioTributario: beneficio, costoNeto: pagado - patrimonio - beneficio, cuotaInicialMes: cuota };
  }

  // Arriendo: paga el canon (con su incremento anual) y el dinero de la cuota inicial y los gastos queda invertido.
  let pagadoArriendo = 0;
  for (let m = 0; m < meses; m++) pagadoArriendo += e.arriendoMes * Math.pow(1 + e.incrementoArriendoPct / 100, Math.floor(m / 12));
  const capital = e.cuotaInicial + e.gastosCierre;
  const rendimiento = capital * (Math.pow(1 + e.rentabilidadPct / 100, horizonteAnios) - 1);
  const arriendo: ResultadoOpcion = {
    pagado: pagadoArriendo,
    patrimonio: 0,
    rendimiento,
    beneficioTributario: 0,
    costoNeto: pagadoArriendo - rendimiento,
    cuotaInicialMes: e.arriendoMes,
  };

  return {
    arriendo,
    credito: financiar(e.tasaCreditoEA, 0),
    leasing: financiar(e.tasaLeasingEA, (financiado * e.opcionCompraPct) / 100),
  };
}
