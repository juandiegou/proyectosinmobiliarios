import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Pagina, Seccion, Grafica, Etiqueta, claseBoton } from '@/components/ui';
import { useSeguimientos, tonoEstado } from '@/components/seguimiento-editor';
import { useComparar } from '@/hooks/use-comparar';
import { usePreferencias } from '@/hooks/use-preferencias';
import { useSesion } from '@/hooks/use-sesion';
import { apiFetch } from '@/services/api';
import { listarArriendos, type Arriendo } from '@/services/arriendos';
import { lugarDe } from '@/utils/municipio';
import { getCoordinates } from '@/services/property-service';
import type { Property } from '@/types';
import { pesos } from '@/utils/finanzas';
import { presupuestoTotal, textoDistancia } from '@/utils/presupuesto';

interface Columna {
  clave: string;
  titulo: string;
  tipo: string;
  precio: string;
  presupuesto: string;
  area: string;
  porM2: string;
  hab: string;
  distancia: string;
  seguimiento?: string;
  pros: string;
  contras: string;
  enlace: string;
  historial: { fecha: string; valor: number }[];
}

export default function Comparar() {
  const { elegidos, alternar, limpiar } = useComparar();
  const { prefs } = usePreferencias();
  const { rol, listo } = useSesion();
  const seg = useSeguimientos();
  const [arriendos, setArriendos] = useState<Arriendo[]>([]);
  const [props, setProps] = useState<Property[]>([]);

  useEffect(() => {
    if (!listo) return;
    if (rol === 'admin' || rol === 'cliente') listarArriendos().then((d) => setArriendos(d.arriendos)).catch(() => setArriendos([]));
    apiFetch<{ data: Property[] }>('/getall').then((r) => setProps(r.data)).catch(() => setProps([]));
  }, [listo, rol]);

  const columnas: Columna[] = useMemo(
    () =>
      elegidos
        .map((clave): Columna | null => {
          if (clave.startsWith('a-')) {
            const a = arriendos.find((x) => `a-${x.id}` === clave);
            if (!a) return null;
            const p = presupuestoTotal(a, prefs);
            const s = seg[`arriendo:${a.id}`];
            return {
              clave,
              titulo: `${a.tipo} en ${lugarDe(a)}`,
              tipo: 'Arriendo',
              precio: a.total_mes !== null ? `${pesos(a.total_mes)} / mes` : `${pesos(a.canon)} + admin no publicada`,
              presupuesto: p ? `${pesos(p.total)}${p.pct !== null ? ` (${p.pct.toFixed(0)} % del ingreso)` : ''}` : 'no calculable',
              area: a.area_m2 ? `${a.area_m2} m²` : 'no publicada',
              porM2: a.area_m2 && a.total_mes ? `${pesos(a.total_mes / a.area_m2)} / m²` : '—',
              hab: [a.habitaciones != null ? `${a.habitaciones} hab.` : null, a.banos != null ? `${a.banos} baños` : null].filter(Boolean).join(' · ') || 'no publicado',
              distancia: textoDistancia(a.ubicacion ? [a.ubicacion.latitude, a.ubicacion.longitude] : null, a.ubicacion_fuente !== 'anuncio', prefs) ?? '—',
              seguimiento: s?.estado,
              pros: s?.pros || '—',
              contras: s?.contras || '—',
              enlace: a.enlaces[0]?.url ?? '',
              historial: (a.historial_precio ?? []).map((h) => ({ fecha: h.fecha ?? '', valor: h.total_mes ?? h.canon })),
            };
          }
          const o = props.find((x) => `p-${x.id}` === clave);
          if (!o) return null;
          const s = seg[`oferta:${o.id}`];
          const historial = (o as unknown as { historial_precio?: { fecha: string; precio: number }[] }).historial_precio ?? [];
          return {
            clave,
            titulo: o.address,
            tipo: o.estado === 'externa' ? 'Proyecto (compra)' : 'Propiedad (compra)',
            precio: `${pesos(o.price)}${o.estado === 'externa' ? ' (desde)' : ''}`,
            presupuesto: '—',
            area: o.size_sqft ? `${o.size_sqft} m²` : 'no publicada',
            porM2: o.size_sqft ? `${pesos(o.price / o.size_sqft)} / m²` : '—',
            hab: [o.bedrooms ? `${o.bedrooms} hab.` : null, o.bathrooms ? `${o.bathrooms} baños` : null].filter(Boolean).join(' · ') || 'no publicado',
            distancia: textoDistancia(getCoordinates(o), !!o.ubicacion_aproximada, prefs) ?? '—',
            seguimiento: s?.estado,
            pros: s?.pros || '—',
            contras: s?.contras || '—',
            enlace: o.fuente_url ?? '',
            historial: historial.map((h) => ({ fecha: h.fecha, valor: h.precio })),
          };
        })
        .filter((c): c is Columna => c !== null),
    [elegidos, arriendos, props, prefs, seg],
  );

  const filas: { etiqueta: string; valor: (c: Columna) => React.ReactNode }[] = [
    { etiqueta: 'Tipo', valor: (c) => c.tipo },
    { etiqueta: 'Precio', valor: (c) => c.precio },
    { etiqueta: 'Presupuesto total al mes', valor: (c) => c.presupuesto },
    { etiqueta: 'Área', valor: (c) => c.area },
    { etiqueta: 'Precio por m²', valor: (c) => c.porM2 },
    { etiqueta: 'Habitaciones y baños', valor: (c) => c.hab },
    { etiqueta: prefs.lugar ? `Distancia a ${prefs.lugar.nombre}` : 'Distancia', valor: (c) => c.distancia },
    { etiqueta: 'Seguimiento', valor: (c) => (c.seguimiento ? <Etiqueta tono={tonoEstado(c.seguimiento)}>{c.seguimiento}</Etiqueta> : '—') },
    { etiqueta: 'A favor', valor: (c) => c.pros },
    { etiqueta: 'En contra', valor: (c) => c.contras },
    { etiqueta: 'Historial de precio', valor: (c) => <Grafica puntos={c.historial} /> },
  ];

  return (
    <Pagina
      titulo='Comparar'
      descripcion='Hasta 3 arriendos, proyectos o propiedades lado a lado. Elígelos con la casilla "Comparar" en el mapa, en Ofertas o en Mis arriendos.'
      acciones={elegidos.length > 0 ? <button className={claseBoton} onClick={limpiar}>Quitar todos</button> : undefined}
    >
      {columnas.length === 0 ? (
        <Seccion>
          <p className='text-sm opacity-70'>
            Todavía no elegiste nada. Marca “Comparar” en <Link href='/' className='underline'>el mapa</Link>, <Link href='/ofertas' className='underline'>Ofertas</Link>
            {(rol === 'admin' || rol === 'cliente') && <> o <Link href='/arriendos' className='underline'>Mis arriendos</Link></>}.
          </p>
        </Seccion>
      ) : (
        <div className='overflow-x-auto'>
          <table className='w-full text-sm border-separate border-spacing-0 bg-backgroundDark rounded-xl'>
            <thead>
              <tr>
                <th className='p-3 text-left opacity-70 font-normal' />
                {columnas.map((c) => (
                  <th key={c.clave} className='p-3 text-left align-top min-w-[200px]'>
                    <div className='flex flex-col gap-1'>
                      <span className='font-semibold'>{c.titulo}</span>
                      <span className='flex gap-3 text-xs font-normal'>
                        {c.enlace && <a href={c.enlace} target='_blank' rel='noopener noreferrer' className='underline'>Ver anuncio</a>}
                        <button className='underline opacity-70' onClick={() => alternar(c.clave)}>Quitar</button>
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filas.map((f) => (
                <tr key={f.etiqueta}>
                  <td className='p-3 opacity-70 border-t border-white/10 align-top whitespace-nowrap'>{f.etiqueta}</td>
                  {columnas.map((c) => (
                    <td key={c.clave} className='p-3 border-t border-white/10 align-top'>{f.valor(c)}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!prefs.lugar && <p className='text-xs opacity-60'>Para ver distancias, elige tu lugar de referencia en el mapa.</p>}
    </Pagina>
  );
}
