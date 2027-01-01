import type { Arriendo } from '@/services/arriendos';
import { normalizar } from '@/data/tasas-superfinanciera';

export const MANIZALES = 'Manizales';

/** Municipios que la búsqueda usa como prefijo del barrio ("Pereira - Pinares") en los anuncios sin el campo `municipio`. */
const CONOCIDOS = ['Manizales', 'Villamaría', 'Chinchiná', 'Neira', 'Palestina', 'Pereira', 'Dosquebradas', 'Santa Rosa de Cabal', 'Armenia', 'Calarcá', 'Circasia'];

/** Separa "Pereira - Pinares". Sin un municipio conocido al comienzo, municipio es null. */
export function separarBarrio(texto: string): { barrio: string; municipio: string | null } {
  const m = texto.trim().match(/^(.+?)\s+[-–]\s+(.+)$/);
  const municipio = m ? CONOCIDOS.find((c) => normalizar(c) === normalizar(m[1].trim())) : undefined;
  return m && municipio ? { barrio: m[2].trim(), municipio } : { barrio: texto.trim(), municipio: null };
}

type ConLugar = Pick<Arriendo, 'barrio' | 'municipio'>;

export const municipioDe = (a: ConLugar): string => a.municipio || separarBarrio(a.barrio ?? '').municipio || MANIZALES;

/** Solo el barrio, sin el prefijo de su municipio. */
export function barrioDe(a: ConLugar): string {
  const s = separarBarrio(a.barrio ?? '');
  return s.municipio === municipioDe(a) ? s.barrio : (a.barrio ?? '').trim();
}

/** "Palermo" en Manizales; "Pinares, Pereira" en las demás ciudades. */
export function lugarDe(a: ConLugar): string {
  const municipio = municipioDe(a);
  return municipio === MANIZALES ? barrioDe(a) : [barrioDe(a), municipio].filter(Boolean).join(', ');
}

/** Ciudades presentes con su número de anuncios: Manizales primero y luego por cantidad. */
export function contarMunicipios(lista: ConLugar[]): { municipio: string; cantidad: number }[] {
  const conteo = new Map<string, number>();
  for (const a of lista) conteo.set(municipioDe(a), (conteo.get(municipioDe(a)) ?? 0) + 1);
  return Array.from(conteo, ([municipio, cantidad]) => ({ municipio, cantidad })).sort(
    (x, y) => Number(y.municipio === MANIZALES) - Number(x.municipio === MANIZALES) || y.cantidad - x.cantidad || x.municipio.localeCompare(y.municipio, 'es'),
  );
}
