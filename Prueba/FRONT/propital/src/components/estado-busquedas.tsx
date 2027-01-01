import { useEffect, useState } from 'react';
import { useSesion } from '@/hooks/use-sesion';
import { apiFetch } from '@/services/api';

/** Aviso para el administrador cuando una búsqueda programada no corrió o quedó corta. Si todo va bien, no muestra nada. */
export function EstadoBusquedas() {
  const { rol, listo } = useSesion();
  const [problemas, setProblemas] = useState<string[]>([]);

  useEffect(() => {
    if (!listo || rol !== 'admin') return;
    apiFetch<{ data: { problemas: string[] } }>('/admin/busquedas/salud')
      .then((r) => setProblemas(r.data.problemas))
      .catch(() => setProblemas([])); // es un aviso adicional: si falla, la página sigue igual
  }, [listo, rol]);

  if (rol !== 'admin' || problemas.length === 0) return null;
  return (
    <div role='status' className='rounded-xl p-3 text-sm border-l-4 border-amber-500 bg-backgroundDark flex flex-col gap-1'>
      <span className='font-medium'>⚠️ Las búsquedas programadas necesitan revisión</span>
      {problemas.map((p) => (
        <span key={p} className='opacity-80'>{p}</span>
      ))}
    </div>
  );
}
