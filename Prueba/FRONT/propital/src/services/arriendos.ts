import { lugarDe } from '@/utils/municipio';
import { apiFetch, getRol } from './api';

/** Los clientes tienen su propia búsqueda (/mis-arriendos); el administrador usa la de siempre. */
export const esCliente = () => getRol() === 'cliente';

export type Decision = 'Me interesa' | 'Descartado' | null;

export interface Arriendo {
  id: string;
  clave: string;
  barrio: string;
  /** Falta en los anuncios que el backend todavía no ha actualizado; usar municipioDe(). */
  municipio?: string | null;
  tipo: 'apartamento' | 'casa' | 'apartaestudio';
  canon: number;
  administracion: number | 'incluida' | 'no publicada';
  total_mes: number | null;
  enlaces: { portal: string; url: string }[];
  estado: 'Disponible' | 'Cambió precio' | 'Ya no aparece';
  decision: Decision;
  habitaciones?: number | null;
  banos?: number | null;
  area_m2?: number | null;
  anunciante?: string | null;
  publicado?: string | null;
  como_se_verifico?: string | null;
  notas?: string | null;
  cambios: string[];
  visto_primera_vez: string;
  ultima_revision: string;
  /** Último día en que la página del anuncio se abrió en vivo; null si solo se ha visto en copias guardadas. */
  confirmado_en_vivo?: string | null;
  /** Día en que se buscó la administración en la ficha y no estaba publicada. */
  admin_revisada_en?: string | null;
  ubicacion?: { latitude: number; longitude: number } | null;
  ubicacion_fuente?: 'anuncio' | 'barrio' | null;
  historial_precio?: { fecha: string | null; canon: number; administracion: Arriendo['administracion']; total_mes: number | null }[];
  /** Clave del anuncio principal si este es el mismo inmueble publicado en otro portal. */
  duplicado_de?: string | null;
  /** Solo en la app: anuncios marcados como duplicados de este (sus enlaces ya están sumados a `enlaces`). */
  duplicados?: Arriendo[];
  /** Oculto sin borrar: no sale en la app y se recupera con PATCH { eliminado: false }. */
  eliminado?: boolean;
  /** Por qué se ocultó. La búsqueda diaria usa "Ya no disponible: …"; los que ocultas a mano no llevan motivo. */
  motivo_eliminado?: string | null;
}

export interface ListadoArriendos {
  /** Tope mensual (canon + administración). null: el cliente todavía no lo ha definido. */
  presupuesto: number | null;
  barrios_preferidos: string[];
  /** Anuncios principales: los duplicados van dentro de su principal (`duplicados`). */
  arriendos: Arriendo[];
  /** Anuncios vigentes tal como los guarda el backend, duplicados incluidos. */
  todos: Arriendo[];
  /** Anuncios ocultos sin borrar (se pueden recuperar). */
  eliminados: Arriendo[];
}

const portalDe = (a: Arriendo) => a.enlaces[0]?.portal ?? a.clave;

/**
 * Junta cada duplicado dentro de su anuncio principal: el principal suma los enlaces de sus duplicados
 * y los duplicados dejan de salir como anuncios aparte. Si el principal no está en la lista, el duplicado
 * se muestra solo (para no perderlo de vista). No cambia los datos guardados.
 */
export function agruparDuplicados(lista: Arriendo[]): Arriendo[] {
  const porClave = new Map(lista.map((a) => [a.clave, a]));
  const hijos = new Map<string, Arriendo[]>();
  for (const a of lista) {
    if (a.duplicado_de && a.duplicado_de !== a.clave && porClave.has(a.duplicado_de)) {
      hijos.set(a.duplicado_de, [...(hijos.get(a.duplicado_de) ?? []), a]);
    }
  }
  const esDuplicadoVisible = (a: Arriendo) => !!a.duplicado_de && a.duplicado_de !== a.clave && porClave.has(a.duplicado_de);
  return lista
    .filter((a) => !esDuplicadoVisible(a))
    .map((a) => {
      const dups = hijos.get(a.clave);
      if (!dups) return a;
      const urls = new Set(a.enlaces.map((e) => e.url));
      const enlaces = [...a.enlaces];
      for (const e of dups.flatMap((d) => d.enlaces)) {
        if (urls.has(e.url)) continue;
        urls.add(e.url);
        enlaces.push(e);
      }
      return { ...a, enlaces, duplicados: dups };
    });
}

/** Nota con el barrio que da cada portal para un anuncio con duplicados (null si no tiene). */
export function notaBarriosPortales(a: Arriendo): string | null {
  if (!a.duplicados?.length) return null;
  const partes = [a, ...a.duplicados].map((x) => `${portalDe(x)}: ${lugarDe(x)}`);
  const iguales = new Set([a, ...a.duplicados].map((x) => lugarDe(x).toLowerCase())).size === 1;
  return iguales ? `Mismo inmueble en varios portales (${partes.join(' · ')}).` : `Cada portal da un barrio distinto: ${partes.join(' · ')}.`;
}

export async function listarArriendos(): Promise<ListadoArriendos> {
  const res = await apiFetch<{ data: Omit<ListadoArriendos, 'todos' | 'eliminados'> }>(esCliente() ? '/mis-arriendos' : '/arriendos?incluir_eliminados=true');
  const todos = res.data.arriendos.filter((a) => !a.eliminado);
  const eliminados = res.data.arriendos.filter((a) => a.eliminado);
  return { ...res.data, todos, eliminados, arriendos: agruparDuplicados(todos) };
}

const ruta = (clave: string) => `/arriendos/${encodeURIComponent(clave)}`;

/** Cambia solo los campos enviados de un anuncio (PATCH por su clave). */
export function cambiarArriendo(clave: string, campos: Partial<Pick<Arriendo, 'duplicado_de' | 'eliminado'>>) {
  return apiFetch(ruta(clave), { method: 'PATCH', body: JSON.stringify(campos) });
}

/** Marca el anuncio `clave` como duplicado del anuncio `principal`, o lo desmarca con null. No borra nada. */
export const marcarDuplicado = (clave: string, principal: string | null) => cambiarArriendo(clave, { duplicado_de: principal });

/** Borra el anuncio de la base de datos (no se puede deshacer; si sigue publicado, la búsqueda diaria lo vuelve a traer). */
export function eliminarArriendo(clave: string) {
  return apiFetch(ruta(clave), { method: 'DELETE' });
}

/** Oculta el anuncio sin borrarlo; se puede recuperar. */
export const ocultarArriendo = (clave: string) => cambiarArriendo(clave, { eliminado: true });

export const recuperarArriendo = (clave: string) => cambiarArriendo(clave, { eliminado: false });

const base = () => (esCliente() ? '/mis-arriendos' : '/admin/arriendos');

export function decidirArriendo(id: string, decision: Decision) {
  return apiFetch(`${base()}/${id}/decision`, { method: 'PATCH', body: JSON.stringify({ decision }) });
}

export function cambiarPresupuesto(presupuesto: number) {
  return apiFetch(`${base()}/presupuesto`, { method: 'PATCH', body: JSON.stringify({ presupuesto }) });
}

export function cambiarBarriosPreferidos(barrios: string[]) {
  return apiFetch(`${base()}/barrios-preferidos`, { method: 'PATCH', body: JSON.stringify({ barrios }) });
}
