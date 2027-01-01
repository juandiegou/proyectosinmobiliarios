import type { ElementoMapa } from '@/services/elementos-mapa';

/** Lógica pura de la lista del visor: buscar, filtrar, ordenar, agrupar y paginar. */

export type Orden = 'relevancia' | 'precio-asc' | 'precio-desc' | 'precio-m2' | 'area-desc' | 'cercania' | 'recientes';

export const ORDENES: { valor: Orden; texto: string; requiereLugar?: boolean }[] = [
  { valor: 'relevancia', texto: 'Recomendados' },
  { valor: 'precio-asc', texto: 'Precio: menor a mayor' },
  { valor: 'precio-desc', texto: 'Precio: mayor a menor' },
  { valor: 'precio-m2', texto: 'Menor precio por m²' },
  { valor: 'area-desc', texto: 'Más área' },
  { valor: 'recientes', texto: 'Más nuevos' },
  { valor: 'cercania', texto: 'Más cerca de mi lugar', requiereLugar: true },
];

export interface Filtros {
  texto: string;
  precioMin: number | null;
  precioMax: number | null;
  habMin: number | null;
  zona: string | null;
  soloDestacados: boolean;
  /** Oculta los arriendos que no se han comprobado en vivo hace poco. */
  soloConfirmados: boolean;
}

export const FILTROS_VACIOS: Filtros = { texto: '', precioMin: null, precioMax: null, habMin: null, zona: null, soloDestacados: false, soloConfirmados: false };

export const TAMANO_PAGINA = 20;

/** Minúsculas y sin tildes, para que "alcazares" encuentre "Alcázares". */
export function normalizar(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

/**
 * Barrio o sector a partir de una dirección como
 * "Mirador de los Alcázares, Los Alcázares (Av. Centenario), Manizales" → "Los Alcázares".
 */
export function zonaDeDireccion(direccion: string | null | undefined): string {
  const partes = (direccion ?? '')
    .split(',')
    .map((p) => p.replace(/\(.*?\)/g, '').trim())
    .filter(Boolean);
  if (partes.length >= 3) return partes[partes.length - 2];
  if (partes.length === 2) return partes[1];
  return 'Sin zona';
}

export function precioM2(e: ElementoMapa): number | null {
  return e.precio !== null && e.area ? e.precio / e.area : null;
}

export function filtrar(elementos: ElementoMapa[], f: Filtros): ElementoMapa[] {
  const palabras = normalizar(f.texto).split(/\s+/).filter(Boolean);
  return elementos.filter((e) => {
    if (f.precioMin !== null && (e.precio === null || e.precio < f.precioMin)) return false;
    if (f.precioMax !== null && (e.precio === null || e.precio > f.precioMax)) return false;
    if (f.habMin !== null && (e.habitaciones === null || e.habitaciones < f.habMin)) return false;
    if (f.zona !== null && e.zona !== f.zona) return false;
    if (f.soloDestacados && !e.destacado) return false;
    if (f.soloConfirmados && e.confirmado === false) return false;
    if (palabras.length) {
      const texto = normalizar(`${e.titulo} ${e.detalle} ${e.zona}`);
      if (!palabras.every((p) => texto.includes(p))) return false;
    }
    return true;
  });
}

/** Los valores que faltan (null) siempre quedan al final, sea cual sea la dirección. */
function comparar(a: number | null, b: number | null, dir: 1 | -1): number {
  if (a === null && b === null) return 0;
  if (a === null) return 1;
  if (b === null) return -1;
  return (a - b) * dir;
}

export function ordenar(elementos: ElementoMapa[], orden: Orden, distancia: (e: ElementoMapa) => number | null): ElementoMapa[] {
  const lista = [...elementos];
  const porPrecio = (a: ElementoMapa, b: ElementoMapa) => comparar(a.precio, b.precio, 1);
  switch (orden) {
    case 'precio-asc':
      return lista.sort(porPrecio);
    case 'precio-desc':
      return lista.sort((a, b) => comparar(a.precio, b.precio, -1));
    case 'precio-m2':
      return lista.sort((a, b) => comparar(precioM2(a), precioM2(b), 1) || porPrecio(a, b));
    case 'area-desc':
      return lista.sort((a, b) => comparar(a.area, b.area, -1) || porPrecio(a, b));
    case 'cercania':
      return lista.sort((a, b) => comparar(distancia(a), distancia(b), 1) || porPrecio(a, b));
    case 'recientes':
      return lista.sort((a, b) => (b.fecha ?? '').localeCompare(a.fecha ?? '') || porPrecio(a, b));
    default:
      // Recomendados: primero lo que marcaste con ⭐, luego lo más barato.
      return lista.sort((a, b) => Number(b.destacado) - Number(a.destacado) || porPrecio(a, b));
  }
}

export interface GrupoZona {
  zona: string;
  elementos: ElementoMapa[];
  precioMin: number | null;
  precioMax: number | null;
}

/** Agrupa por zona conservando el orden de cada grupo; las zonas con más resultados van primero. */
export function agruparPorZona(elementos: ElementoMapa[]): GrupoZona[] {
  const mapa = new Map<string, ElementoMapa[]>();
  for (const e of elementos) {
    const z = e.zona || 'Sin zona';
    if (!mapa.has(z)) mapa.set(z, []);
    mapa.get(z)!.push(e);
  }
  return Array.from(mapa, ([zona, els]) => {
    const precios = els.map((e) => e.precio).filter((p): p is number => p !== null);
    return {
      zona,
      elementos: els,
      precioMin: precios.length ? Math.min(...precios) : null,
      precioMax: precios.length ? Math.max(...precios) : null,
    };
  }).sort((a, b) => (a.zona === 'Sin zona' ? 1 : b.zona === 'Sin zona' ? -1 : b.elementos.length - a.elementos.length || a.zona.localeCompare(b.zona, 'es')));
}

/** Zonas disponibles con su conteo, en orden alfabético, para el selector de filtros. */
export function zonasDisponibles(elementos: ElementoMapa[]): { zona: string; cantidad: number }[] {
  const conteo = new Map<string, number>();
  for (const e of elementos) conteo.set(e.zona, (conteo.get(e.zona) ?? 0) + 1);
  return Array.from(conteo, ([zona, cantidad]) => ({ zona, cantidad })).sort((a, b) => a.zona.localeCompare(b.zona, 'es'));
}

export function filtrosActivos(f: Filtros): number {
  return [f.texto.trim() !== '', f.precioMin !== null, f.precioMax !== null, f.habMin !== null, f.zona !== null, f.soloDestacados, f.soloConfirmados].filter(Boolean).length;
}

/** Precio corto para espacios pequeños: 157.582.000 → "$157,6 M"; 1.850.000 → "$1,85 M"; 950.000 → "$950 mil". */
export function pesosCorto(n: number | null): string {
  if (n === null) return '—';
  if (n >= 1e9) return `$${(n / 1e9).toLocaleString('es-CO', { maximumFractionDigits: 2 })} mil M`;
  if (n >= 1e6) return `$${(n / 1e6).toLocaleString('es-CO', { maximumFractionDigits: n >= 1e8 ? 1 : 2 })} M`;
  if (n >= 1e3) return `$${Math.round(n / 1e3).toLocaleString('es-CO')} mil`;
  return `$${Math.round(n).toLocaleString('es-CO')}`;
}
