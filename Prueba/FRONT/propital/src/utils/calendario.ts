/**
 * Evento de calendario (.ics) para una visita. Colombia no tiene horario de verano,
 * así que la hora local de Bogotá se convierte a UTC sumando 5 horas.
 */
export interface Visita {
  titulo: string;
  fechaHora: string; // "AAAA-MM-DD HH:MM" en hora de Colombia
  lugar?: string;
  descripcion?: string;
  enlace?: string;
  duracionMin?: number;
}

const dosDigitos = (n: number) => String(n).padStart(2, '0');

function aUtc(fechaHora: string, sumarMin = 0): string {
  const [f, h = '09:00'] = fechaHora.trim().split(/[ T]/);
  const [a, m, d] = f.split('-').map(Number);
  const [hh, mm] = h.split(':').map(Number);
  const fecha = new Date(Date.UTC(a, m - 1, d, hh + 5, mm + sumarMin));
  return `${fecha.getUTCFullYear()}${dosDigitos(fecha.getUTCMonth() + 1)}${dosDigitos(fecha.getUTCDate())}T${dosDigitos(fecha.getUTCHours())}${dosDigitos(fecha.getUTCMinutes())}00Z`;
}

/** Escapa texto según RFC 5545 (barra, punto y coma, coma y saltos de línea). */
function escapar(t: string): string {
  return t.replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
}

export function crearIcs(v: Visita, ahora = new Date()): string {
  const inicio = aUtc(v.fechaHora);
  const fin = aUtc(v.fechaHora, v.duracionMin ?? 60);
  const sello = ahora.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const descripcion = [v.descripcion, v.enlace].filter(Boolean).join('\n');
  return [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//proyectosinmobiliarios//visitas//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:visita-${inicio}-${Math.random().toString(36).slice(2, 10)}@proyectosinmobiliarios`,
    `DTSTAMP:${sello}`,
    `DTSTART:${inicio}`,
    `DTEND:${fin}`,
    `SUMMARY:${escapar(v.titulo)}`,
    v.lugar ? `LOCATION:${escapar(v.lugar)}` : '',
    descripcion ? `DESCRIPTION:${escapar(descripcion)}` : '',
    v.enlace ? `URL:${v.enlace}` : '',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapar(v.titulo)}`,
    'TRIGGER:-PT1H',
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
    .filter(Boolean)
    .join('\r\n');
}

export function descargarIcs(v: Visita) {
  const blob = new Blob([crearIcs(v)], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `visita-${v.fechaHora.slice(0, 10)}.ics`;
  a.click();
  URL.revokeObjectURL(url);
}
