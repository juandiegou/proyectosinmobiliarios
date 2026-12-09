import type { Arriendo } from '@/services/arriendos';
import type { Preferencias } from '@/hooks/use-preferencias';
import { distanciaKm, pesos } from './finanzas';

/** Total mensual de vivir en un arriendo: canon + administración + servicios y transporte que el usuario estimó. */
export function presupuestoTotal(a: Arriendo, prefs: Preferencias) {
  if (a.total_mes === null) return null;
  const servicios = prefs.serviciosMes ?? 0;
  const transporte = prefs.transporteMes ?? 0;
  const total = a.total_mes + servicios + transporte;
  const pct = prefs.ingresoMensual ? (total / prefs.ingresoMensual) * 100 : null;
  return { total, servicios, transporte, pct };
}

export function textoPresupuesto(a: Arriendo, prefs: Preferencias): string | null {
  const p = presupuestoTotal(a, prefs);
  if (!p) return null;
  if (!p.servicios && !p.transporte && p.pct === null) return null;
  const partes = [`Total con gastos: ${pesos(p.total)}`];
  if (p.pct !== null) partes.push(`${p.pct.toFixed(0)} % de tu ingreso`);
  return partes.join(' · ');
}

/** "2,4 km de Oficina (línea recta, aprox.)" o null si falta el lugar o el punto. */
export function textoDistancia(coords: [number, number] | null, aproximado: boolean, prefs: Preferencias): string | null {
  if (!coords || !prefs.lugar) return null;
  const km = distanciaKm(coords, [prefs.lugar.latitude, prefs.lugar.longitude]);
  return `${km.toLocaleString('es-CO', { maximumFractionDigits: 1 })} km de ${prefs.lugar.nombre} en línea recta${aproximado ? ' (punto aproximado)' : ''}`;
}
