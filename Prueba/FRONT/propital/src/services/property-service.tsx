import { Property } from "@/types";

/** Devuelve [lat, lon] aceptando {latitude, longitude} (formato del back) o [lat, lon]. */
export function getCoordinates(property: Property): [number, number] | null {
  const loc = property.location as unknown;
  if (Array.isArray(loc) && loc.length >= 2) {
    return [Number(loc[0]), Number(loc[1])];
  }
  if (loc && typeof loc === "object" && "latitude" in loc && "longitude" in loc) {
    const { latitude, longitude } = loc as { latitude: number; longitude: number };
    return [Number(latitude), Number(longitude)];
  }
  return null;
}



/** Precio con su moneda; las propiedades actuales están en pesos colombianos. */
export function formatPrice(price: number, moneda: string | undefined) {
  const codigo = moneda || "COP";
  try {
    return new Intl.NumberFormat("es-CO", { style: "currency", currency: codigo, maximumFractionDigits: 0 }).format(price);
  } catch {
    return `${price} ${codigo}`;
  }
}
