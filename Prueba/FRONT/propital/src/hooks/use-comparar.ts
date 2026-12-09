import { useCallback, useEffect, useState } from 'react';

/** Elementos elegidos para comparar (máximo 3), guardados en el navegador. Claves: "a-<id>" arriendo, "p-<id>" propiedad u oferta. */
const CLAVE = 'comparar-elementos';
const EVENTO = 'comparar-cambio';
export const MAX_COMPARAR = 3;

function leer(): string[] {
  try {
    return JSON.parse(window.localStorage.getItem(CLAVE) ?? '[]');
  } catch {
    return [];
  }
}

export function useComparar() {
  const [elegidos, setElegidos] = useState<string[]>([]);

  useEffect(() => {
    setElegidos(leer());
    const recargar = () => setElegidos(leer());
    window.addEventListener(EVENTO, recargar);
    return () => window.removeEventListener(EVENTO, recargar);
  }, []);

  const escribir = useCallback((lista: string[]) => {
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(lista));
    } catch {
      /* sin almacenamiento */
    }
    setElegidos(lista);
    window.dispatchEvent(new Event(EVENTO));
  }, []);

  const alternar = useCallback(
    (clave: string) => {
      const actual = leer();
      if (actual.includes(clave)) escribir(actual.filter((c) => c !== clave));
      else if (actual.length < MAX_COMPARAR) escribir([...actual, clave]);
    },
    [escribir],
  );

  return { elegidos, alternar, limpiar: () => escribir([]), lleno: elegidos.length >= MAX_COMPARAR };
}
