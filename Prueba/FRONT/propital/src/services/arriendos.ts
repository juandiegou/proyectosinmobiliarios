import { apiFetch } from './api';

export type Decision = 'Me interesa' | 'Descartado' | null;

export interface Arriendo {
  id: string;
  clave: string;
  barrio: string;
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
  ubicacion?: { latitude: number; longitude: number } | null;
  ubicacion_fuente?: 'anuncio' | 'barrio' | null;
  historial_precio?: { fecha: string | null; canon: number; administracion: Arriendo['administracion']; total_mes: number | null }[];
}

export interface ListadoArriendos {
  presupuesto: number;
  barrios_preferidos: string[];
  arriendos: Arriendo[];
}

export async function listarArriendos(): Promise<ListadoArriendos> {
  const res = await apiFetch<{ data: ListadoArriendos }>('/admin/arriendos');
  return res.data;
}

export function decidirArriendo(id: string, decision: Decision) {
  return apiFetch(`/admin/arriendos/${id}/decision`, { method: 'PATCH', body: JSON.stringify({ decision }) });
}

export function cambiarPresupuesto(presupuesto: number) {
  return apiFetch('/admin/arriendos/presupuesto', { method: 'PATCH', body: JSON.stringify({ presupuesto }) });
}

export function cambiarBarriosPreferidos(barrios: string[]) {
  return apiFetch('/admin/arriendos/barrios-preferidos', { method: 'PATCH', body: JSON.stringify({ barrios }) });
}
