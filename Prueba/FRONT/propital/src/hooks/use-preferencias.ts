import { useCallback, useEffect, useState } from 'react';

/**
 * Preferencias de cada usuario, guardadas solo en su navegador (no viajan al servidor):
 * su lugar de referencia, ingreso, gastos estimados y la fecha de su última revisión de novedades.
 */
export interface Preferencias {
  lugar: { nombre: string; latitude: number; longitude: number } | null;
  ingresoMensual: number | null;
  serviciosMes: number | null;
  transporteMes: number | null;
  ahorros: number | null;
  ultimaRevision: string | null; // AAAA-MM-DD
}

const CLAVE = 'preferencias-busqueda';
const VACIAS: Preferencias = { lugar: null, ingresoMensual: null, serviciosMes: null, transporteMes: null, ahorros: null, ultimaRevision: null };
const EVENTO = 'preferencias-cambiaron';

function leer(): Preferencias {
  try {
    const crudo = window.localStorage.getItem(CLAVE);
    return crudo ? { ...VACIAS, ...JSON.parse(crudo) } : VACIAS;
  } catch {
    return VACIAS;
  }
}

export function usePreferencias() {
  const [prefs, setPrefs] = useState<Preferencias>(VACIAS);

  useEffect(() => {
    setPrefs(leer());
    const recargar = () => setPrefs(leer());
    window.addEventListener(EVENTO, recargar);
    window.addEventListener('storage', recargar);
    return () => {
      window.removeEventListener(EVENTO, recargar);
      window.removeEventListener('storage', recargar);
    };
  }, []);

  const guardar = useCallback((cambios: Partial<Preferencias>) => {
    const nuevas = { ...leer(), ...cambios };
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(nuevas));
    } catch {
      /* navegador sin almacenamiento: se usa solo en esta pantalla */
    }
    setPrefs(nuevas);
    window.dispatchEvent(new Event(EVENTO));
  }, []);

  return { prefs, guardar };
}
