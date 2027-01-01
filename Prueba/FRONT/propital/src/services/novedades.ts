import type { Property } from '@/types';
import type { Arriendo, ListadoArriendos } from './arriendos';
import { normalizar } from '@/data/tasas-superfinanciera';
import { estaConfirmado } from '@/utils/confirmacion';
import { pesos } from '@/utils/finanzas';
import { MANIZALES, barrioDe, lugarDe, municipioDe, separarBarrio } from '@/utils/municipio';

export interface Novedad {
  fecha: string;
  tipo: 'arriendo-nuevo' | 'arriendo-precio' | 'arriendo-retirado' | 'oferta-nueva' | 'oferta-precio' | 'leasing-tasa';
  titulo: string;
  detalle: string;
  alerta: boolean;
  motivo?: string;
  enlace: string;
}

interface CondicionLeasing {
  entidad: string;
  historial_tasa?: { fecha: string; tasa_ea: number | null }[];
}

/** Un preferido sin ciudad ("San Jorge") es de Manizales; para otra ciudad se escribe "Pereira - Pinares". */
export function enBarrioPreferido(a: Arriendo, preferidos: string[]): boolean {
  const barrio = normalizar(barrioDe(a));
  const municipio = municipioDe(a);
  return preferidos.some((p) => {
    const buscado = separarBarrio(p);
    return !!buscado.barrio && (buscado.municipio ?? MANIZALES) === municipio && barrio.includes(normalizar(buscado.barrio));
  });
}

export function dentroDelTope(a: Arriendo, tope: number | null): boolean {
  return tope !== null && (a.total_mes ?? a.canon) <= tope;
}

/** Fecha AAAA-MM-DD de hace n días. */
export function haceDias(n: number): string {
  return new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
}

export function calcularNovedades(
  desde: string,
  arriendos: ListadoArriendos | null,
  ofertas: Property[],
  leasing: CondicionLeasing[],
): Novedad[] {
  const lista: Novedad[] = [];

  if (arriendos) {
    const { presupuesto, barrios_preferidos: preferidos } = arriendos;
    for (const a of arriendos.arriendos) {
      if (a.decision === 'Descartado') continue;
      const preferido = enBarrioPreferido(a, preferidos);
      const titulo = `${a.tipo} en ${lugarDe(a)}`;
      const total = a.total_mes !== null ? pesos(a.total_mes) : `${pesos(a.canon)} + admin no publicada`;

      if (a.visto_primera_vez > desde) {
        const cumple = preferido && dentroDelTope(a, presupuesto) && a.estado !== 'Ya no aparece';
        lista.push({
          fecha: a.visto_primera_vez,
          tipo: 'arriendo-nuevo',
          titulo,
          detalle: `Arriendo nuevo · ${total} al mes${a.confirmado_en_vivo === undefined || estaConfirmado(a) ? '' : ' · sin confirmar que siga publicado'}`,
          alerta: cumple,
          motivo: cumple ? 'Barrio preferido y dentro de tu tope' : undefined,
          enlace: '/arriendos',
        });
      }

      const historial = a.historial_precio ?? [];
      for (let k = 1; k < historial.length; k++) {
        const h = historial[k];
        if (!h.fecha || h.fecha <= desde) continue;
        const antes = historial[k - 1].total_mes ?? historial[k - 1].canon;
        const ahora = h.total_mes ?? h.canon;
        const bajo = ahora < antes;
        const importa = a.decision === 'Me interesa' || preferido;
        lista.push({
          fecha: h.fecha,
          tipo: 'arriendo-precio',
          titulo,
          detalle: `${bajo ? 'Bajó' : 'Subió'} de ${pesos(antes)} a ${pesos(ahora)}`,
          alerta: bajo && importa,
          motivo: bajo && importa ? (a.decision === 'Me interesa' ? 'Bajó un arriendo que marcaste ⭐' : 'Bajó en un barrio preferido') : undefined,
          enlace: '/arriendos',
        });
      }

      if (a.estado === 'Ya no aparece' && a.ultima_revision > desde) {
        lista.push({
          fecha: a.ultima_revision,
          tipo: 'arriendo-retirado',
          titulo,
          detalle: 'Ya no aparece publicado',
          alerta: a.decision === 'Me interesa',
          motivo: a.decision === 'Me interesa' ? 'Lo habías marcado ⭐' : undefined,
          enlace: '/arriendos',
        });
      }
    }
  }

  for (const o of ofertas) {
    if (o.primera_vez_vista && o.primera_vez_vista > desde) {
      lista.push({
        fecha: o.primera_vez_vista,
        tipo: 'oferta-nueva',
        titulo: o.address,
        detalle: `Proyecto nuevo · desde ${pesos(o.price)}`,
        alerta: true,
        motivo: 'Proyecto nuevo dentro de tu búsqueda',
        enlace: '/ofertas',
      });
    }
    const historial: { fecha: string; precio: number }[] = (o as unknown as { historial_precio?: { fecha: string; precio: number }[] }).historial_precio ?? [];
    for (let k = 1; k < historial.length; k++) {
      if (historial[k].fecha <= desde) continue;
      const bajo = historial[k].precio < historial[k - 1].precio;
      lista.push({
        fecha: historial[k].fecha,
        tipo: 'oferta-precio',
        titulo: o.address,
        detalle: `${bajo ? 'Bajó' : 'Subió'} de ${pesos(historial[k - 1].precio)} a ${pesos(historial[k].precio)}`,
        alerta: bajo,
        motivo: bajo ? 'Bajó el precio de un proyecto' : undefined,
        enlace: '/ofertas',
      });
    }
  }

  for (const c of leasing) {
    const h = c.historial_tasa ?? [];
    for (let k = 1; k < h.length; k++) {
      if (h[k].fecha <= desde || h[k].tasa_ea === h[k - 1].tasa_ea) continue;
      lista.push({
        fecha: h[k].fecha,
        tipo: 'leasing-tasa',
        titulo: `Leasing ${c.entidad}`,
        detalle: `Tasa de ${h[k - 1].tasa_ea ?? 'sin dato'} % a ${h[k].tasa_ea ?? 'sin dato'} % E.A.`,
        alerta: (h[k].tasa_ea ?? Infinity) < (h[k - 1].tasa_ea ?? Infinity),
        motivo: 'Bajó una tasa de leasing',
        enlace: '/leasing',
      });
    }
  }

  return lista.sort((x, y) => Number(y.alerta) - Number(x.alerta) || y.fecha.localeCompare(x.fecha));
}
