import { apiFetch } from './api';

export const ESTADOS_SEGUIMIENTO = ['Por contactar', 'Contactado', 'Visita agendada', 'Visitado', 'En trámite'] as const;
export type EstadoSeguimiento = (typeof ESTADOS_SEGUIMIENTO)[number];

/** Puntos sugeridos para revisar en la visita; se pueden marcar uno a uno. */
export const REVISION_SUGERIDA = [
  'Humedad o filtraciones',
  'Presión del agua y calentador',
  'Iluminación y ventilación',
  'Ruido de la calle o vecinos',
  'Estado de pisos, puertas y ventanas',
  'Cocina y baños',
  'Seguridad del sector y portería',
  'Transporte y tiempo al trabajo',
  'Parqueadero o lugar para moto',
  'Señal de celular e internet',
  'Qué incluye la administración',
  'Depósito y condiciones del contrato',
];

export interface Seguimiento {
  tipo: 'arriendo' | 'oferta';
  ref: string;
  estado: EstadoSeguimiento;
  fecha_visita: string | null;
  pros: string;
  contras: string;
  notas: string;
  revision: Record<string, boolean>;
}

export async function listarSeguimiento(): Promise<Seguimiento[]> {
  const r = await apiFetch<{ data: Seguimiento[] }>('/admin/seguimiento');
  return r.data;
}

export function guardarSeguimiento(s: Seguimiento) {
  const { tipo, ref, ...cuerpo } = s;
  return apiFetch(`/admin/seguimiento/${tipo}/${encodeURIComponent(ref)}`, { method: 'PUT', body: JSON.stringify(cuerpo) });
}
