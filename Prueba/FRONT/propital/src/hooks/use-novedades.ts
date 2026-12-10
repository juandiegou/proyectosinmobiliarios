import { useEffect, useMemo, useState } from 'react';
import { useSesion } from '@/hooks/use-sesion';
import { usePreferencias } from '@/hooks/use-preferencias';
import { apiFetch } from '@/services/api';
import { listarArriendos, type ListadoArriendos } from '@/services/arriendos';
import { calcularNovedades, haceDias, type Novedad } from '@/services/novedades';
import type { Property } from '@/types';

/**
 * Novedades desde la última revisión del usuario (o de la última semana si nunca ha revisado).
 * Los arriendos solo se incluyen con sesión de administrador o de cliente: cada uno ve su propia búsqueda.
 */
export function useNovedades() {
  const { rol, listo } = useSesion();
  const { prefs, guardar } = usePreferencias();
  const [arriendos, setArriendos] = useState<ListadoArriendos | null>(null);
  const [ofertas, setOfertas] = useState<Property[]>([]);
  const [leasing, setLeasing] = useState<{ entidad: string; historial_tasa?: { fecha: string; tasa_ea: number | null }[] }[]>([]);
  const [cargando, setCargando] = useState(true);
  const conArriendos = listo && (rol === 'admin' || rol === 'cliente');

  useEffect(() => {
    if (!listo) return;
    Promise.all([
      conArriendos ? listarArriendos().catch(() => null) : Promise.resolve(null),
      apiFetch<{ data: Property[] }>('/getall').then((r) => r.data.filter((p) => p.estado === 'externa')).catch(() => []),
      apiFetch<{ data: { entidad: string; historial_tasa?: { fecha: string; tasa_ea: number | null }[] }[] }>('/leasing-condiciones')
        .then((r) => r.data)
        .catch(() => []),
    ]).then(([a, o, l]) => {
      setArriendos(a);
      setOfertas(o);
      setLeasing(l);
      setCargando(false);
    });
  }, [listo, conArriendos]);

  const desde = prefs.ultimaRevision ?? haceDias(7);
  const novedades: Novedad[] = useMemo(() => calcularNovedades(desde, arriendos, ofertas, leasing), [desde, arriendos, ofertas, leasing]);

  return {
    novedades,
    alertas: novedades.filter((n) => n.alerta).length,
    desde,
    cargando,
    marcarRevisado: () => guardar({ ultimaRevision: new Date().toISOString().slice(0, 10) }),
  };
}
