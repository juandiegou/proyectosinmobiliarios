/** Puntos del mapa que caen en el mismo lugar (casi siempre el centro de un barrio). */

export type Desplazamiento = [number, number];

/**
 * Agrupa los elementos que caen en el mismo punto y calcula, en píxeles de pantalla, dónde dibujar cada uno
 * cuando el grupo está abierto (un anillo, o una espiral si son muchos). Las coordenadas no cambian.
 */
export function agruparPorPunto<T extends { clave: string; coords: [number, number] | null }>(elementos: T[]) {
    const grupos = new Map<string, T[]>();
    for (const e of elementos) {
        if (!e.coords) continue;
        const k = `${e.coords[0].toFixed(5)},${e.coords[1].toFixed(5)}`;
        grupos.set(k, [...(grupos.get(k) ?? []), e]);
    }
    return grupos;
}

export function desplazamientos(n: number): Desplazamiento[] {
    if (n <= 10) {
        const r = Math.max(26, n * 6);
        return Array.from({ length: n }, (_, i) => {
            const ang = -Math.PI / 2 + (2 * Math.PI * i) / n;
            return [Math.round(r * Math.cos(ang)), Math.round(r * Math.sin(ang))];
        });
    }
    // Espiral: separa bien hasta varias decenas de puntos sin que se monten.
    return Array.from({ length: n }, (_, i) => {
        const ang = 0.9 * i + 1.2;
        const r = 22 + 5.2 * Math.sqrt(i * 4);
        return [Math.round(r * Math.cos(ang)), Math.round(r * Math.sin(ang))];
    });
}
