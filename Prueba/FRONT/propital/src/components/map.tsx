import { Property } from '@/types';
import { getCoordinates } from '@/services/property-service';
import { CurrencySelector } from '@/components/currency-selector';
import { PropertyPanel } from '@/components/property-panel';
import { useCurrencyStore } from '@/store/currency-store';
import { useSesion } from '@/hooks/use-sesion';
import { listarArriendos, type Arriendo } from '@/services/arriendos';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import Map, { Marker } from 'react-map-gl';

interface PropertiesProps {
    data: { data: Property[] };
}

const pesos = (n: number) =>
    new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n));

/** Punto del mapa. Los aproximados (centro del barrio o municipio) llevan borde punteado y transparencia. */
function Punto({ color, aproximado, activo }: { color: string; aproximado: boolean; activo: boolean }) {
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
            }}
        />
    );
}

const COLOR = { propiedad: '#111827', oferta: '#16a34a', arriendo: '#ea580c', seleccion: '#2563eb' };

export function Properties({ data }: PropertiesProps) {
    const properties: Property[] = data.data ?? [];
    const [seleccionada, setSeleccionada] = useState<Property | null>(null);
    const [arriendoSel, setArriendoSel] = useState<Arriendo | null>(null);
    const [arriendos, setArriendos] = useState<Arriendo[]>([]);
    const [verArriendos, setVerArriendos] = useState(true);
    const monedaElegida = useCurrencyStore((st) => st.moneda);
    const tasas = useCurrencyStore((st) => st.tasas);
    const { rol, listo } = useSesion();
    const esAdmin = listo && rol === 'admin';

    // Tus arriendos solo se cargan con la sesión de administrador (son privados).
    useEffect(() => {
        if (!esAdmin) return;
        listarArriendos()
            .then((d) => setArriendos(d.arriendos.filter((a) => a.ubicacion && a.decision !== 'Descartado' && a.estado !== 'Ya no aparece')))
            .catch(() => setArriendos([]));
    }, [esAdmin]);

    return (
        <div className='container_map'>
            <div className='map'>
                <CurrencySelector />
                <div className='absolute z-10 bottom-2 left-2 bg-backgroundDark/90 text-white text-xs rounded-lg p-2 flex flex-col gap-1'>
                    <span className='flex items-center gap-2'><Punto color={COLOR.propiedad} aproximado={false} activo={false} /> Propiedad publicada</span>
                    <span className='flex items-center gap-2'><Punto color={COLOR.oferta} aproximado={false} activo={false} /> Oferta de la búsqueda semanal</span>
                    {esAdmin && (
                        <label className='flex items-center gap-2'>
                            <input type='checkbox' checked={verArriendos} onChange={(e) => setVerArriendos(e.target.checked)} />
                            <Punto color={COLOR.arriendo} aproximado={false} activo={false} /> Mis arriendos ({arriendos.length})
                        </label>
                    )}
                    <span className='flex items-center gap-2'><Punto color='#9ca3af' aproximado activo={false} /> Ubicación aproximada (centro del barrio)</span>
                </div>
                <Map
                    initialViewState={{
                        longitude: -75.50353,
                        latitude: 5.06989,
                        zoom: 12
                    }}
                    maxZoom={16}
                    minZoom={1}
                    style={{ width: '100%', height: '100%', position: 'absolute' }}
                    mapStyle='mapbox://styles/mapbox/streets-v11'
                    mapboxAccessToken={process.env.NEXT_PUBLIC_MAPBOX_TOKEN}
                    testMode={true}
                >
                    {properties.map((property: Property) => {
                        const coords = getCoordinates(property);
                        if (!coords) return null;
                        const [lat, lon] = coords;
                        const activo = seleccionada?.id === property.id;
                        const color = activo ? COLOR.seleccion : property.estado === 'externa' ? COLOR.oferta : COLOR.propiedad;
                        return (
                            <Marker
                                key={property.id}
                                longitude={lon}
                                latitude={lat}
                                anchor='center'
                                draggable={false}
                                onClick={(e) => {
                                    e.originalEvent.stopPropagation();
                                    setArriendoSel(null);
                                    setSeleccionada(property);
                                }}
                            >
                                <Punto color={color} aproximado={!!property.ubicacion_aproximada} activo={activo} />
                            </Marker>
                        );
                    })}
                    {esAdmin &&
                        verArriendos &&
                        arriendos.map((a) => (
                            <Marker
                                key={a.id}
                                longitude={a.ubicacion!.longitude}
                                latitude={a.ubicacion!.latitude}
                                anchor='center'
                                onClick={(e) => {
                                    e.originalEvent.stopPropagation();
                                    setSeleccionada(null);
                                    setArriendoSel(a);
                                }}
                            >
                                <Punto
                                    color={arriendoSel?.id === a.id ? COLOR.seleccion : COLOR.arriendo}
                                    aproximado={a.ubicacion_fuente !== 'anuncio'}
                                    activo={arriendoSel?.id === a.id}
                                />
                            </Marker>
                        ))}
                </Map>
            </div>

            {seleccionada && (
                <PropertyPanel
                    property={seleccionada}
                    onClose={() => setSeleccionada(null)}
                    monedaElegida={monedaElegida}
                    tasas={tasas}
                />
            )}

            {arriendoSel && (
                <section className='w-full max-w-3xl mx-auto bg-backgroundDark text-white rounded-xl p-4 flex flex-col gap-1 text-sm'>
                    <div className='flex justify-between items-start gap-2'>
                        <h2 className='font-semibold text-base'>
                            {arriendoSel.decision === 'Me interesa' && '⭐ '}Arriendo · {arriendoSel.tipo} · {arriendoSel.barrio}
                        </h2>
                        <button onClick={() => setArriendoSel(null)} className='opacity-70 hover:opacity-100' aria-label='Cerrar'>✕</button>
                    </div>
                    <p>
                        <span className='opacity-70'>Total mes: </span>
                        {arriendoSel.total_mes !== null ? pesos(arriendoSel.total_mes) : `canon ${pesos(arriendoSel.canon)} + admin no publicada`}
                    </p>
                    {arriendoSel.ubicacion_fuente !== 'anuncio' && (
                        <p className='text-xs text-amber-300'>Ubicación aproximada: centro del barrio, no la dirección exacta.</p>
                    )}
                    <div className='flex gap-3 flex-wrap text-xs'>
                        {arriendoSel.enlaces.map((e) => (
                            <a key={e.url} href={e.url} target='_blank' rel='noopener noreferrer' className='underline'>{e.portal}</a>
                        ))}
                        <Link href='/arriendos' className='underline'>Ver en Mis arriendos</Link>
                    </div>
                </section>
            )}
        </div>
    );
}
