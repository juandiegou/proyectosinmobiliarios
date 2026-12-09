// Opciones de leasing habitacional en Colombia, tomadas de fuentes públicas.
// Son datos de referencia con fecha y fuente: NO son ofertas ni preaprobaciones.
// Antes de decidir hay que confirmarlos con cada entidad, porque las tasas cambian.

export type Segmento = 'VIS' | 'No VIS' | 'VIS y No VIS' | 'Segmento por confirmar';

export interface FuenteLeasing {
  titulo: string;
  url: string;
  fecha: string; // fecha de la fuente o de la consulta (AAAA-MM-DD)
}

export interface OpcionLeasing {
  id: string;
  entidad: string;
  /** Tasa E.A. que se usa por defecto en el simulador (null si no hay una publicada y vigente). */
  tasaEA: number | null;
  tasaTexto: string;
  segmento: Segmento;
  financiaMaxPct: number | null;
  financiaTexto: string;
  opcionCompra: string;
  plazo: string;
  valorInmueble: string;
  requisitos: string;
  sobrePlanos: string;
  notas?: string;
  fuentes: FuenteLeasing[];
}

export const FECHA_REVISION = '2026-12-08';

export const OPCIONES_LEASING: OpcionLeasing[] = [
  {
    id: 'bbva',
    entidad: 'BBVA',
    tasaEA: 12.0,
    tasaTexto:
      'Leasing VIS en pesos 12,00 % E.A. y No VIS 12,62 % E.A., con nómina en BBVA; sin nómina suma 1,50 (VIS) o 1,80 (No VIS) puntos. Vigente desde el 9-nov-2026 según su PDF de tasas. La Superfinanciera reportó 14,05 % para leasing No VIS (corte 16-oct-2026).',
    segmento: 'Segmento por confirmar',
    financiaMaxPct: 90,
    financiaTexto: 'Hasta 85 %; 90 % en proyectos financiados por BBVA.',
    opcionCompra: 'Entre 0 % y 30 % del valor financiado.',
    plazo: '5 a 30 años.',
    valorInmueble: 'Monto mínimo a financiar: $50 millones. Estrato 2 en adelante.',
    requisitos:
      'Ingreso mínimo $2.500.000 (se pueden sumar ingresos familiares). En leasing familiar el primer canon no puede pasar del 30 % del ingreso. No publica antigüedad laboral mínima.',
    sobrePlanos: 'No lo dice de forma explícita; menciona proyectos financiados por BBVA.',
    notas:
      'Su página de leasing dice que el producto es para No VIS, pero su PDF de tasas incluye una línea "Leasing VIS". Hay que confirmarlo con el banco.',
    fuentes: [
      {
        titulo: 'BBVA – Tasas de vivienda (PDF)',
        url: 'https://www.bbva.com.co/content/dam/public-web/colombia/documents/home/prefooter/tarifas/DO-11-TASAS-VIVIENDA.pdf',
        fecha: '2026-12-08',
      },
      {
        titulo: 'BBVA – Leasing habitacional',
        url: 'https://www.bbva.com.co/personas/productos/prestamos/vivienda/leasing-habitacional.html',
        fecha: '2026-12-09',
      },
    ],
  },
  {
    id: 'davivienda',
    entidad: 'Davivienda',
    tasaEA: 13.0,
    tasaTexto:
      'Vivienda nueva VIS en UVR: 13,00 % E.A. (dato de octubre de 2025; no se encontró una tasa más reciente publicada). La Superfinanciera reportó 14,84 % para leasing No VIS (corte 16-oct-2026).',
    segmento: 'VIS y No VIS',
    financiaMaxPct: 90,
    financiaTexto: 'Hasta 80 %; hasta 90 % con programas como "Mi Primera Vivienda".',
    opcionCompra: 'Valor residual pactado al inicio (en el ejemplo publicado: 0 % o 10 %).',
    plazo: '5 a 30 años.',
    valorInmueble: 'No publicado.',
    requisitos:
      'Primer canon hasta el 40 % de los ingresos familiares. Actividad económica estable e historial crediticio favorable. No publica antigüedad laboral mínima.',
    sobrePlanos: 'No lo menciona.',
    fuentes: [
      {
        titulo: 'Noticias Caracol – Leasing de Davivienda (oct-2025)',
        url: 'https://www.noticiascaracol.com/economia/davivienda-presta-para-comprar-vivienda-pagando-arriendo-con-tasas-desde-9-asi-serian-las-cuotas-so35',
        fecha: '2025-10-03',
      },
      {
        titulo: 'Noticias RCN – Entidades que prestan el 90 % (jul-2026)',
        url: 'https://www.noticiasrcn.com/economia/bancos-prestan-90-ciento-comprar-vivienda-2026-1043012',
        fecha: '2026-07-22',
      },
    ],
  },
  {
    id: 'fna',
    entidad: 'Fondo Nacional del Ahorro',
    tasaEA: 11.0,
    tasaTexto:
      'Ingresos de 2 a 4 SMMLV: 11,00 % (afiliado por cesantías) o 12,00 % (ahorro voluntario). Son tasas publicadas en nov-2025. La Superfinanciera reportó 12,1 % para leasing No VIS (corte 16-oct-2026).',
    segmento: 'No VIS',
    financiaMaxPct: 90,
    financiaTexto: 'Hasta 90 % del valor comercial.',
    opcionCompra: '0 %, 1 %, 10 %, 20 % o 30 %, según el porcentaje financiado.',
    plazo: '5 a 20 años, en pesos.',
    valorInmueble: 'Hasta 180 SMMLV fuera de Bogotá (dato de nov-2025).',
    requisitos:
      'Estar afiliado al FNA (cesantías o ahorro voluntario). Empleados: 6 meses de ingresos en los últimos 12 con contrato indefinido, u 8 meses con otro tipo de contrato.',
    sobrePlanos: 'No lo menciona. Aplica a vivienda urbana nueva o usada.',
    notas:
      'Una nota de nov-2026 dice que el leasing del FNA es solo para No VIS, mientras que la nota de nov-2025 no lo limitaba.',
    fuentes: [
      {
        titulo: 'La Kalle – Leasing habitacional del FNA (nov-2026)',
        url: 'https://lakalle.bluradio.com/noticias/economia/suenas-con-tener-casa-propia-asi-puedes-financiar-hasta-el-90-con-leasing-habitacional-so35',
        fecha: '2026-11-10',
      },
      {
        titulo: 'Noticias Caracol – Leasing FNA (nov-2025)',
        url: 'https://www.noticiascaracol.com/economia/leasing-habitacional-fna-credito-para-comprar-vivienda-mientras-paga-arriendo-so35',
        fecha: '2025-11-14',
      },
    ],
  },
  {
    id: 'bancolombia',
    entidad: 'Bancolombia',
    tasaEA: 14.5,
    tasaTexto: 'Desde 14,50 % E.A. (tasa informativa; la final se fija al desembolso). Descuento si recibe la nómina en Bancolombia.',
    segmento: 'No VIS',
    financiaMaxPct: 90,
    financiaTexto: 'Hasta 80 % o 90 % según la solicitud.',
    opcionCompra: 'No publica el porcentaje.',
    plazo: '5 a 20 años.',
    valorInmueble: 'Valor comercial mínimo de 140 SMMLV.',
    requisitos: 'Ingresos desde 1 SMMLV (se pueden sumar los familiares). Ser cliente Bancolombia. No publica antigüedad laboral mínima.',
    sobrePlanos: 'Sí: vivienda nueva, usada o sobre planos.',
    fuentes: [
      {
        titulo: 'Bancolombia – Leasing habitacional',
        url: 'https://www.bancolombia.com/personas/creditos/vivienda/leasing-habitacional',
        fecha: '2026-12-09',
      },
    ],
  },
  {
    id: 'bogota',
    entidad: 'Banco de Bogotá',
    tasaEA: 14.73,
    tasaTexto: '14,73 % E.A. en leasing No VIS (Superfinanciera, corte 16-oct-2026).',
    segmento: 'No VIS',
    financiaMaxPct: 90,
    financiaTexto: 'Hasta 90 % (según Noticias RCN, jul-2026).',
    opcionCompra: 'No publicado.',
    plazo: 'No publicado.',
    valorInmueble: 'No publicado.',
    requisitos: 'No publicado.',
    sobrePlanos: 'No publicado.',
    fuentes: [
      {
        titulo: 'La República – Tasas de leasing habitacional',
        url: 'https://www.larepublica.co/finanzas/las-tasas-para-leasing-habitacional-inician-en-12-1-4512575',
        fecha: '2026-10-28',
      },
    ],
  },
  {
    id: 'occidente',
    entidad: 'Banco de Occidente',
    tasaEA: 14.47,
    tasaTexto: '14,47 % E.A. en leasing No VIS (Superfinanciera, corte 16-oct-2026).',
    segmento: 'No VIS',
    financiaMaxPct: null,
    financiaTexto: 'No publicado.',
    opcionCompra: 'No publicado.',
    plazo: 'No publicado.',
    valorInmueble: 'No publicado.',
    requisitos: 'No publicado.',
    sobrePlanos: 'No publicado.',
    fuentes: [
      {
        titulo: 'La República – Tasas de leasing habitacional',
        url: 'https://www.larepublica.co/finanzas/las-tasas-para-leasing-habitacional-inician-en-12-1-4512575',
        fecha: '2026-10-28',
      },
    ],
  },
];

export const BENEFICIO_TRIBUTARIO = {
  texto:
    'Los intereses (y la corrección monetaria) del leasing habitacional se pueden deducir en renta hasta 1.200 UVT al año, igual que los de un crédito hipotecario (no se pueden pedir ambos a la vez), y dentro del límite conjunto del 40 % de la cédula general (máximo 1.340 UVT). Con la UVT de 2026 ($52.374), 1.200 UVT son unos $62,8 millones. Para asalariados también reduce la base de retención en la fuente (hasta 100 UVT al mes) y las cuotas se pueden pagar desde una cuenta AFC.',
  fuentes: [
    {
      titulo: 'Gerencie – Deducción de intereses de vivienda',
      url: 'https://www.gerencie.com/guia-renta/conceptos/deduccion-de-los-intereses-pagados-en-creditos-de-vivienda',
      fecha: '2026-12-09',
    },
    {
      titulo: 'INCP – Valor de la UVT 2026',
      url: 'https://incp.org.co/publicaciones/infoincp-publicaciones/impuestos/2025/12/dian-fijo-en-52-374-en-valor-de-la-uvt-para-el-ano-gravable-2026/',
      fecha: '2025-12',
    },
  ] as FuenteLeasing[],
};

export const NOTA_SOBRE_PLANOS =
  'En vivienda sobre planos, la cuota inicial se le paga a la constructora durante la obra, y el leasing empieza cuando el banco compra el inmueble. Una guía de Fincaraíz indica que se exige más del 80 % de avance de obra; Bancolombia dice aceptar vivienda sobre planos. Hay que confirmarlo con cada entidad.';

export const LIMITE_CANON =
  'Norma general: el primer canon puede llegar hasta el 40 % del ingreso familiar (Decreto 1077 de 2015, modificado por el Decreto 583 de 2025). BBVA aplica 30 % en leasing familiar.';

/** Tasa mensual equivalente a una tasa efectiva anual (en %). */
export function tasaMensual(tasaEAPct: number): number {
  return Math.pow(1 + tasaEAPct / 100, 1 / 12) - 1;
}

/**
 * Canon mensual de leasing (capital + intereses, sin seguros) con la opción
 * de compra como saldo final: canon = (V − O/(1+i)^n) · i / (1 − (1+i)^−n).
 */
export function canonLeasing(valorFinanciado: number, tasaEAPct: number, meses: number, opcionCompraPct: number): number {
  if (valorFinanciado <= 0 || meses <= 0) return 0;
  const i = tasaMensual(tasaEAPct);
  const opcion = valorFinanciado * (opcionCompraPct / 100);
  if (i === 0) return (valorFinanciado - opcion) / meses;
  return ((valorFinanciado - opcion / Math.pow(1 + i, meses)) * i) / (1 - Math.pow(1 + i, -meses));
}
