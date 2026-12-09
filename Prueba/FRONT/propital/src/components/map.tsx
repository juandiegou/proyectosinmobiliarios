import { forwardRef } from 'react';
import Map, { Marker, Popup, type MapRef } from 'react-map-gl';
import type { ElementoMapa } from '@/services/elementos-mapa';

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
    return (
        <div className='map h-full'>
            <Map
                ref={ref}
                initialViewState={{ longitude: -75.50353, latitude: 5.06989, zoom: 12 }}
                maxZoom={17}
                minZoom={5}
                style={{ width: '100%', height: '100%', position: 'absolute' }}
                mapStyle='mapbox://styles/mapbox/streets-v11'
                mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
                testMode={true}
                cursor={onTocarMapa ? 'crosshair' : undefined}
                onClick={onTocarMapa ? (ev) => onTocarMapa(ev.lngLat.lat, ev.lngLat.lng) : undefined}
            >
                {lugar && (
                    <Marker longitude={lugar.longitude} latitude={lugar.latitude} anchor='center'>
                        <div title={lugar.nombre} style={{ fontSize: 22, lineHeight: 1, textShadow: '0 0 3px #000' }}>★</div>
                    </Marker>
                )}
                {elementos.map((e) => {
                    if (!e.coords) return null;
                    const activo = seleccion === e.clave;
                    return (
                        <Marker
                            key={e.clave}
                            longitude={e.coords[1]}
                            latitude={e.coords[0]}
                            anchor='center'
                            onClick={(ev) => {
                                ev.originalEvent.stopPropagation();
                                onSeleccionar(e.clave);
                            }}
                        >
                            <Punto color={activo ? COLORES.seleccion : COLORES[e.tipo]} aproximado={e.aproximado} activo={activo} />
                        </Marker>
                    );
                })}
                {(() => {
                    const e = elementos.find((x) => x.clave === seleccion);
                    if (!e?.coords || !popup) return null;
                    return (
                        <Popup
                            longitude={e.coords[1]}
                            latitude={e.coords[0]}
                            anchor='bottom'
                            offset={14}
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
            </Map>
        </div>
    );
});
