import type { Arriendo } from '@/services/arriendos';

/** Días que vale una confirmación en vivo. Después, el anuncio vuelve a estar sin confirmar. */
export const DIAS_CONFIRMADO = 3;

type ConFecha = Pick<Arriendo, 'estado' | 'confirmado_en_vivo'>;

/** Hoy en Colombia (AAAA-MM-DD): las fechas del backend son de ese huso. */
export const hoyColombia = (ahora = new Date()) => new Date(ahora.getTime() - 5 * 3600000).toISOString().slice(0, 10);

/** true si la página del anuncio se abrió en vivo hace 3 días o menos. */
export function estaConfirmado(a: ConFecha, hoy = hoyColombia()): boolean {
  if (!a.confirmado_en_vivo) return false;
  return (Date.parse(hoy) - Date.parse(a.confirmado_en_vivo)) / 86400000 <= DIAS_CONFIRMADO;
}

/** Texto para la persona. tono "alerta" cuando no se debe dar por disponible. */
export function textoConfirmacion(a: ConFecha, hoy = hoyColombia()): { texto: string; alerta: boolean } {
  if (a.estado === 'Ya no aparece') {
    return { texto: `❌ Ya no está publicado${a.confirmado_en_vivo ? ` (comprobado el ${a.confirmado_en_vivo})` : ''}`, alerta: true };
  }
  if (estaConfirmado(a, hoy)) return { texto: `✅ Publicado: comprobado en vivo el ${a.confirmado_en_vivo}`, alerta: false };
  return {
    texto: a.confirmado_en_vivo ? `🕓 Sin confirmar desde el ${a.confirmado_en_vivo}: puede que ya no esté` : '🕓 Sin confirmar: puede que ya no esté publicado',
    alerta: true,
  };
}
