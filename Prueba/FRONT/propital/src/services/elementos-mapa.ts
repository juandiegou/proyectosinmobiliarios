import type { Property } from '@/types';
import type { Arriendo } from './arriendos';
import { getCoordinates } from './property-service';

/** Todo lo que se muestra en el mapa de inicio, con una forma común para el mapa y la lista. */
export interface ElementoMapa {
  clave: string;
  tipo: 'propiedad' | 'oferta' | 'arriendo';
  operacion: 'compra' | 'arriendo';
  titulo: string;
  /** Precio de compra ("desde" en ofertas) o total del mes en arriendos (null si la administración no está publicada). */
  precio: number | null;
  detalle: string;
  coords: [number, number] | null;
  aproximado: boolean;
  destacado: boolean;
  propiedad?: Property;
  arriendo?: Arriendo;
}

export function desdePropiedad(p: Property): ElementoMapa {
  const oferta = p.estado === 'externa';
  const partes = [
    p.bedrooms ? `${p.bedrooms} hab.` : null,
    p.size_sqft ? `${p.size_sqft} m²` : null,
    oferta ? p.details?.constructora : null,
    !oferta && p.estado && p.estado !== 'disponible' ? p.estado : null,
  ].filter(Boolean);
  return {
    clave: `p-${p.id}`,
    tipo: oferta ? 'oferta' : 'propiedad',
    operacion: 'compra',
    titulo: p.address,
    precio: p.price,
    detalle: partes.join(' · '),
    coords: getCoordinates(p),
    aproximado: !!p.ubicacion_aproximada,
    destacado: false,
    propiedad: p,
  };
}

export function desdeArriendo(a: Arriendo): ElementoMapa {
  const partes = [
    a.tipo,
    a.habitaciones != null ? `${a.habitaciones} hab.` : null,
    a.area_m2 != null ? `${a.area_m2} m²` : null,
    a.total_mes === null ? 'admin no publicada' : null,
    a.duplicados?.length ? `en ${a.duplicados.length + 1} portales` : null,
  ].filter(Boolean);
  return {
    clave: `a-${a.id}`,
    tipo: 'arriendo',
    operacion: 'arriendo',
    titulo: a.barrio,
    precio: a.total_mes ?? a.canon,
    detalle: partes.join(' · '),
    coords: a.ubicacion ? [a.ubicacion.latitude, a.ubicacion.longitude] : null,
    aproximado: a.ubicacion_fuente !== 'anuncio',
    destacado: a.decision === 'Me interesa',
    arriendo: a,
  };
}
