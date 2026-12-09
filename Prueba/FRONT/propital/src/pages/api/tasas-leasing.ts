import type { NextApiRequest, NextApiResponse } from 'next';
import { agruparTasas, type RespuestaTasas, type FilaSuperfinanciera } from '@/data/tasas-superfinanciera';

// Tasas de leasing habitacional reportadas por las entidades a la Superintendencia Financiera
// (formato 414, datos abiertos: "Tasas de interés activas por tipo de crédito – Últimos dos meses").
// Se consulta desde el servidor para evitar problemas de CORS y se guarda en la caché de Vercel.
const DATASET = 'https://www.datos.gov.co/resource/qzsc-9esp.json';
const PREFIJO = 'Adquisición leasing habitacional';

async function consultar(params: Record<string, string>) {
  const url = `${DATASET}?${new URLSearchParams(params).toString()}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) throw new Error(`datos.gov.co respondió ${res.status}`);
  return res.json();
}

export default async function handler(_req: NextApiRequest, res: NextApiResponse<RespuestaTasas | { error: string }>) {
  try {
    const [{ corte } = { corte: undefined }] = await consultar({
      $select: 'max(fecha_corte) as corte',
      $where: `starts_with(producto_de_cr_dito, '${PREFIJO}')`,
    });
    if (!corte) throw new Error('La Superfinanciera no devolvió una fecha de corte.');

    const filas: FilaSuperfinanciera[] = await consultar({
      $select: 'nombre_entidad,producto_de_cr_dito,tasa_efectiva_promedio,montos_desembolsados,numero_de_creditos',
      $where: `fecha_corte = '${corte}' AND starts_with(producto_de_cr_dito, '${PREFIJO}')`,
      $limit: '5000',
    });

    // Los datos se publican una vez por semana: 6 horas en caché y hasta 1 día sirviendo la copia anterior.
    res.setHeader('Cache-Control', 'public, s-maxage=21600, stale-while-revalidate=86400');
    res.status(200).json(agruparTasas(String(corte).slice(0, 10), filas));
  } catch (e) {
    res.setHeader('Cache-Control', 'no-store');
    res.status(502).json({ error: e instanceof Error ? e.message : 'No se pudo consultar la Superfinanciera.' });
  }
}
