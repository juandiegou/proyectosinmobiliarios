import { useEffect, useState } from 'react';
import type { RespuestaTasas } from '@/data/tasas-superfinanciera';

type Estado = { datos: RespuestaTasas | null; error: string | null; cargando: boolean };

// Una sola consulta por visita, compartida entre la página /leasing y el panel de cada propiedad.
let pendiente: Promise<RespuestaTasas> | null = null;

function cargar(): Promise<RespuestaTasas> {
  if (!pendiente) {
    pendiente = fetch('/api/tasas-leasing')
      .then(async (r) => {
        const cuerpo = await r.json();
        if (!r.ok) throw new Error(cuerpo?.error ?? 'No se pudo consultar la Superfinanciera.');
        return cuerpo as RespuestaTasas;
      })
      .catch((e) => {
        pendiente = null; // permite reintentar en la próxima apertura
        throw e;
      });
  }
  return pendiente;
}

export function useTasasLeasing(): Estado {
  const [estado, setEstado] = useState<Estado>({ datos: null, error: null, cargando: true });

  useEffect(() => {
    let vivo = true;
    cargar()
      .then((datos) => vivo && setEstado({ datos, error: null, cargando: false }))
      .catch((e: Error) => vivo && setEstado({ datos: null, error: e.message, cargando: false }));
    return () => {
      vivo = false;
    };
  }, []);

  return estado;
}
