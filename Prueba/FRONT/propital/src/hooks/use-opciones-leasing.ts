import { useEffect, useState } from 'react';
import { apiFetch } from '@/services/api';
import { FECHA_REVISION, OPCIONES_LEASING, type OpcionLeasing } from '@/data/leasing';

interface CondicionBackend {
  entidad_id: string;
  entidad: string;
  nombre_superfinanciera?: string | null;
  tasa_ea?: number | null;
  tasa_texto: string;
  segmento: OpcionLeasing['segmento'];
  financia_max_pct?: number | null;
  financia_texto: string;
  opcion_compra: string;
  plazo: string;
  valor_inmueble: string;
  requisitos: string;
  sobre_planos: string;
  notas?: string | null;
  fuentes: OpcionLeasing['fuentes'];
  verificado_en: string;
}

export interface OpcionesLeasing {
  opciones: OpcionLeasing[];
  /** Fecha de la verificación más reciente. */
  fecha: string;
  /** 'busqueda' si vienen de la búsqueda semanal; 'base' si son los datos incluidos en la app. */
  origen: 'busqueda' | 'base';
}

const BASE: OpcionesLeasing = { opciones: OPCIONES_LEASING, fecha: FECHA_REVISION, origen: 'base' };

function convertir(c: CondicionBackend): OpcionLeasing {
  return {
    id: c.entidad_id,
    entidad: c.entidad,
    nombreSuperfinanciera: c.nombre_superfinanciera ?? undefined,
    tasaEA: c.tasa_ea ?? null,
    tasaTexto: c.tasa_texto,
    segmento: c.segmento,
    financiaMaxPct: c.financia_max_pct ?? null,
    financiaTexto: c.financia_texto,
    opcionCompra: c.opcion_compra,
    plazo: c.plazo,
    valorInmueble: c.valor_inmueble,
    requisitos: c.requisitos,
    sobrePlanos: c.sobre_planos,
    notas: c.notas ?? undefined,
    fuentes: c.fuentes,
  };
}

// Una sola consulta por visita, compartida por la página /leasing y los simuladores.
let pendiente: Promise<OpcionesLeasing> | null = null;

function cargar(): Promise<OpcionesLeasing> {
  if (!pendiente) {
    pendiente = apiFetch<{ data: CondicionBackend[] }>('/leasing-condiciones')
      .then((r) => {
        if (!r.data?.length) return BASE;
        const fecha = r.data.map((c) => c.verificado_en).sort().at(-1) ?? FECHA_REVISION;
        return { opciones: r.data.map(convertir), fecha, origen: 'busqueda' as const };
      })
      .catch(() => {
        pendiente = null;
        return BASE;
      });
  }
  return pendiente;
}

/** Condiciones de leasing: primero las de la app y, cuando responde el backend, las verificadas por la búsqueda semanal. */
export function useOpcionesLeasing(): OpcionesLeasing {
  const [estado, setEstado] = useState<OpcionesLeasing>(BASE);
  useEffect(() => {
    let vivo = true;
    cargar().then((r) => vivo && setEstado(r));
    return () => {
      vivo = false;
    };
  }, []);
  return estado;
}
