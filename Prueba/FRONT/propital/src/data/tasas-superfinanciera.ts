// Tasas de leasing habitacional reportadas a la Superfinanciera (formato 414).
// Son promedios ponderados de lo que cada entidad desembolsó en la semana: sirven de
// referencia del mercado, pero NO son la tasa que la entidad le ofrecerá a una persona.

export const FUENTE_SUPERFINANCIERA =
  'https://www.datos.gov.co/Econom-a-y-Finanzas/Tasas-de-inter-s-activas-por-tipo-de-cr-dito-ltimo/qzsc-9esp/about_data';

export interface FilaSuperfinanciera {
  nombre_entidad: string;
  producto_de_cr_dito: string;
  tasa_efectiva_promedio: string;
  montos_desembolsados: string;
  numero_de_creditos?: string;
}

export interface TasaEntidad {
  entidad: string;
  segmento: 'VIS' | 'No VIS';
  moneda: 'pesos' | 'UVR';
  /** Tasa E.A. en %, promedio ponderado por monto desembolsado. */
  tasa: number;
  monto: number;
  creditos: number;
}

export interface RespuestaTasas {
  corte: string; // AAAA-MM-DD
  fuente: string;
  tasas: TasaEntidad[];
}

/** Quita tildes y pasa a minúsculas para comparar nombres de entidades. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
}

export function agruparTasas(corte: string, filas: FilaSuperfinanciera[]): RespuestaTasas {
  const grupos = new Map<string, { entidad: string; segmento: TasaEntidad['segmento']; moneda: TasaEntidad['moneda']; suma: number; monto: number; creditos: number }>();

  for (const f of filas) {
    const tasa = Number(f.tasa_efectiva_promedio);
    const monto = Number(f.montos_desembolsados);
    if (!Number.isFinite(tasa) || !Number.isFinite(monto) || tasa <= 0 || monto <= 0) continue;

    const producto = normalizar(f.producto_de_cr_dito);
    const segmento = producto.includes('no vis') ? 'No VIS' : 'VIS';
    const moneda = producto.includes('uvr') ? 'UVR' : 'pesos';
    const clave = `${f.nombre_entidad}|${segmento}|${moneda}`;
    const g = grupos.get(clave) ?? { entidad: f.nombre_entidad, segmento, moneda, suma: 0, monto: 0, creditos: 0 };
    g.suma += tasa * monto;
    g.monto += monto;
    g.creditos += Number(f.numero_de_creditos) || 0;
    grupos.set(clave, g);
  }

  const tasas = Array.from(grupos.values())
    .map((g) => ({
      entidad: g.entidad,
      segmento: g.segmento,
      moneda: g.moneda,
      tasa: Math.round((g.suma / g.monto) * 100) / 100,
      monto: g.monto,
      creditos: g.creditos,
    }))
    .sort((a, b) => a.tasa - b.tasa);

  return { corte, fuente: FUENTE_SUPERFINANCIERA, tasas };
}

/** Tasas en pesos de una entidad, buscando su nombre en el reporte (ej. "bbva" → "BBVA Colombia"). */
export function tasasDeEntidad(respuesta: RespuestaTasas | null, claveNombre: string | undefined) {
  if (!respuesta || !claveNombre) return [];
  const clave = normalizar(claveNombre);
  return respuesta.tasas.filter((t) => t.moneda === 'pesos' && normalizar(t.entidad).includes(clave));
}
