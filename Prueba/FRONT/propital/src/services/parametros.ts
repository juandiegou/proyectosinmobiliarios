import { apiFetch } from './api';

export interface Fuente { titulo: string; url: string; fecha: string }
export interface Tramo { ingreso_desde_smmlv: number; ingreso_hasta_smmlv: number; monto_smmlv: number }
export interface Subsidio {
  id: string;
  nombre: string;
  estado: 'vigente' | 'por confirmar' | 'cerrado';
  estado_texto: string;
  tramos: Tramo[];
  aplica_a: string;
  requisitos: string;
  concurrencia?: string | null;
  fuentes: Fuente[];
}
export interface ParametrosVivienda {
  anio: number;
  smmlv: number;
  uvt: number | null;
  tope_vis_smmlv: number;
  tope_vis_texto: string;
  tope_vip_smmlv: number;
  subsidios: Subsidio[];
  fuentes: Fuente[];
  verificado_en: string;
}

export async function leerParametros(): Promise<ParametrosVivienda | null> {
  const r = await apiFetch<{ data: ParametrosVivienda | null }>('/parametros-vivienda');
  return r.data;
}

export async function geocodificar(q: string): Promise<{ latitude: number; longitude: number }> {
  const r = await apiFetch<{ data: { latitude: number; longitude: number } }>(`/geocodificar?q=${encodeURIComponent(q)}`);
  return r.data;
}
