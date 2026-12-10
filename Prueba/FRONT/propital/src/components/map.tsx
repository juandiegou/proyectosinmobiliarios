import { forwardRef, useMemo, useState } from 'react';
import MapGL, { Marker, Popup, type MapRef } from 'react-map-gl';
import type { ElementoMapa } from '@/services/elementos-mapa';
import { agruparPorPunto, desplazamientos, type Desplazamiento } from '@/utils/agrupar-mapa';

export const COLORES = { propiedad: '#111827', oferta: '#16a34a', arriendo: '#ea580c', seleccion: '#2563eb' };

/** Punto del mapa. Los aproximados (centro del barrio o municipio) llevan borde punteado y transparencia. */
export function Punto({ color, aproximado, activo = false }: { color: string; aproximado: boolean; activo?: boolean }) {
    return (
        <div
            style={{
                width: activo ? 20 : 16,
                height: activo ? 20 : 16,
                borderRadius: '50%',
                background: color,
                opacity: aproximado ? 0.55 : 1,
                border: aproximado ? '2px dashed white' : '2px solid white',
                boxShadow: '0 0 2px rgba(0,0,0,.6)',
                cursor: 'pointer',
                flexShrink: 0,
            }}
        />
    );
}

/** Bolita con el número de anuncios que comparten el mismo punto (casi siempre el centro de un barrio). */
export function Grupo({ cantidad, color, aproximado }: { cantidad: number; color: string; aproximado: boolean }) {
    return (
        <div
            style={{
                minWidth: 26,
                height: 26,
                padding: '0 6px',
                borderRadius: 13,
                background: color,
                opacity: aproximado ? 0.85 : 1,
                border: aproximado ? '2px dashed white' : '2px solid white',
                boxShadow: '0 0 3px rgba(0,0,0,.7)',
                color: 'white',
                fontSize: 12,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
            }}
        >
            {cantidad}
        </div>
    );
}

interface Props {
    elementos: ElementoMapa[];
    seleccion: string | null;
    onSeleccionar: (clave: string) => void;
    /** Lugar de referencia del usuario (se dibuja como estrella). */
    lugar?: { nombre: string; latitude: number; longitude: number } | null;
    /** Si se pasa, un toque en el mapa devuelve las coordenadas (para elegir el lugar). */
    onTocarMapa?: (latitude: number, longitude: number) => void;
    /** Contenido del popup del elemento seleccionado (se dibuja sobre su punto). */
    popup?: React.ReactNode;
    onCerrarPopup?: () => void;
}

/** Mapa centrado en Manizales con propiedades, ofertas y arriendos. */
export const Properties = forwardRef<MapRef, Props>(function Properties({ elementos, seleccion, onSeleccionar, lugar, onTocarMapa, popup, onCerrarPopup }, ref) {
    // Grupo abierto con un toque; el del elemento seleccionado también se abre para ubicar su popup.
    const [abierto, setAbierto] = useState<string | null>(null);
    const grupos = useMemo<Map<string, ElementoMapa[]>>(() => agruparPorPunto(elementos), [elementos]);
    const grupoSeleccion = useMemo(() => {
        for (const [k, g] of Array.from(grupos.entries())) if (g.length > 1 && g.some((e) => e.clave === seleccion)) return k;
        return null;
    }, [grupos, seleccion]);
    const abiertos = new Set([abierto, grupoSeleccion].filter(Boolean) as string[]);

    // Desplazamiento en pantalla de cada elemento dentro de su grupo abierto.
    const offsetDe = new Map<string, Desplazamiento>();
    for (const [k, g] of Array.from(grupos.entries())) {
        if (g.length < 2 || !abiertos.has(k)) continue;
        desplazamientos(g.length).forEach((d, i) => offsetDe.set(g[i].clave, d));
    }

    return (
        <div className='map h-full'>
            <MapGL
                ref={ref}
                initialViewState={{ longitude: -75.50353, latitude: 5.06989, zoom: 12 }}
                maxZoom={17}
                minZoom={5}
                style={{ width: '100%', height: '100%', position: 'absolute' }}
                mapStyle='mapbox://styles/mapbox/streets-v11'
                mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
                testMode={true}
                cursor={onTocarMapa ? 'crosshair' : undefined}
                onClick={onTocarMapa ? (ev) => onTocarMapa(ev.lngLat.lat, ev.lngLat.lng) : () => setAbierto(null)}
            >
                {lugar && (
                    <Marker longitude={lugar.longitude} latitude={lugar.latitude} anchor='center'>
                        <div title={lugar.nombre} style={{ fontSize: 22, lineHeight: 1, textShadow: '0 0 3px #000' }}>★</div>
                    </Marker>
                )}
                {Array.from(grupos.entries()).flatMap(([k, g]: [string, ElementoMapa[]]) => {
                    const [lat, lon] = g[0].coords!;
                    const aproximado = g.every((e) => e.aproximado);
                    if (g.length > 1 && !abiertos.has(k)) {
                        const tipos = new Set(g.map((e) => e.tipo));
                        const color = tipos.size === 1 ? COLORES[g[0].tipo] : '#6b7280';
                        return [
                            <Marker
                                key={`g-${k}`}
                                longitude={lon}
                                latitude={lat}
                                anchor='center'
                                onClick={(ev) => {
                                    ev.originalEvent.stopPropagation();
                                    setAbierto(k);
                                }}
                            >
                                <div title={`${g.length} anuncios en este punto${aproximado ? ' (ubicación aproximada: centro del barrio)' : ''}. Tócalo para verlos.`}>
                                    <Grupo cantidad={g.length} color={color} aproximado={aproximado} />
                                </div>
                            </Marker>,
                        ];
                    }
                    const marcas = g.map((e) => {
                        const activo = seleccion === e.clave;
                        return (
                            <Marker
                                key={e.clave}
                                longitude={lon}
                                latitude={lat}
                                anchor='center'
                                offset={offsetDe.get(e.clave) ?? [0, 0]}
                                style={{ zIndex: activo ? 3 : 2 }}
                                onClick={(ev) => {
                                    ev.originalEvent.stopPropagation();
                                    onSeleccionar(e.clave);
                                }}
                            >
                                <Punto color={activo ? COLORES.seleccion : COLORES[e.tipo]} aproximado={e.aproximado} activo={activo} />
                            </Marker>
                        );
                    });
                    if (g.length < 2) return marcas;
                    // Centro del grupo abierto: marca el punto real y lo cierra al tocarlo.
                    return [
                        <Marker
                            key={`c-${k}`}
                            longitude={lon}
                            latitude={lat}
                            anchor='center'
                            style={{ zIndex: 1 }}
                            onClick={(ev) => {
                                ev.originalEvent.stopPropagation();
                                setAbierto(null);
                                if (grupoSeleccion === k) onCerrarPopup?.();
                            }}
                        >
                            <div
                                title={`Cerrar grupo${aproximado ? ' · punto aproximado (centro del barrio)' : ''}`}
                                style={{ width: 10, height: 10, borderRadius: '50%', background: 'white', border: '2px solid #374151', cursor: 'pointer' }}
                            />
                        </Marker>,
                        ...marcas,
                    ];
                })}
                {(() => {
                    const e = elementos.find((x) => x.clave === seleccion);
                    if (!e?.coords || !popup) return null;
                    const [dx, dy] = offsetDe.get(e.clave) ?? [0, 0];
                    return (
                        <Popup
                            longitude={e.coords[1]}
                            latitude={e.coords[0]}
                            anchor='bottom'
                            offset={[dx, dy - 12]}
                            closeOnClick={false}
                            focusAfterOpen={false}
                            onClose={onCerrarPopup}
                            maxWidth='260px'
                            className='popup-mapa'
                        >
                            {popup}
                        </Popup>
                    );
                })()}
            </MapGL>
        </div>
    );
});
