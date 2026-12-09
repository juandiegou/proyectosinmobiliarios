import { apiFetch } from './api';
import type { Property } from '@/types';

/** Ofertas de vivienda encontradas por la búsqueda semanal que siguen activas. */
export async function listarOfertasExternas(): Promise<Property[]> {
  const res = await apiFetch<{ data: Property[] }>('/ofertas-externas');
  return res.data;
}
