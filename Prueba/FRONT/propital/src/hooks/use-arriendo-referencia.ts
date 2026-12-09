import { useEffect, useState } from 'react';
import { useSesion } from '@/hooks/use-sesion';
import { listarArriendos } from '@/services/arriendos';

export interface ArriendoReferencia {
  /** Promedio del total mensual (canon + administración) de los arriendos marcados "Me interesa". */
  promedio: number;
  cantidad: number;
}

let pendiente: Promise<ArriendoReferencia | null> | null = null;

function cargar(): Promise<ArriendoReferencia | null> {
  if (!pendiente) {
    pendiente = listarArriendos()
      .then((d) => {
        const marcados = d.arriendos.filter((a) => a.decision === 'Me interesa' && a.total_mes !== null);
        if (marcados.length === 0) return { promedio: 0, cantidad: 0 };
        const suma = marcados.reduce((s, a) => s + (a.total_mes ?? 0), 0);
        return { promedio: suma / marcados.length, cantidad: marcados.length };
      })
      .catch(() => {
        pendiente = null;
        return null;
      });
  }
  return pendiente;
}

/** Arriendo de referencia de Juan Diego (solo con sesión de administrador; null en otro caso). */
export function useArriendoReferencia(): ArriendoReferencia | null {
  const { rol, listo } = useSesion();
  const [ref, setRef] = useState<ArriendoReferencia | null>(null);
  useEffect(() => {
    if (!listo || rol !== 'admin') return;
    let vivo = true;
    cargar().then((r) => vivo && setRef(r));
    return () => {
      vivo = false;
    };
  }, [listo, rol]);
  return listo && rol === 'admin' ? ref : null;
}
