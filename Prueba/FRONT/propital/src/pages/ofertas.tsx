import { useEffect, useMemo, useState } from 'react';
import { SkeletonLista } from '@/components/skeleton';
import { PropertyPanel } from '@/components/property-panel';
import { Pagina, Seccion, Pestanas, Etiqueta, claseBoton } from '@/components/ui';
import { BotonComparar } from '@/components/boton-comparar';
import { useSeguimientos, tonoEstado } from '@/components/seguimiento-editor';
import { usePreferencias } from '@/hooks/use-preferencias';
import { useSesion } from '@/hooks/use-sesion';
import { listarOfertasExternas } from '@/services/ofertas';
import { getCoordinates } from '@/services/property-service';
import type { Property } from '@/types';
import { pesos } from '@/utils/finanzas';
import { textoDistancia } from '@/utils/presupuesto';
import { exportarOfertas } from '@/utils/exportar';

/** Nombre del sitio de un enlace (ej. "maspredios.com"), para saber a dónde lleva antes de abrirlo. */
function sitioDe(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return 'la fuente';
  }
}

export default function Ofertas() {
  const [ofertas, setOfertas] = useState<Property[]>([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [abierta, setAbierta] = useState<Property | null>(null);
  const [municipio, setMunicipio] = useState('Todos');
  const { prefs } = usePreferencias();
  const { rol, listo } = useSesion();
  const seg = useSeguimientos();

  useEffect(() => {
    listarOfertasExternas()
      .then(setOfertas)
      .catch(() => setError('No se pudieron cargar las ofertas.'))
      .finally(() => setCargando(false));
  }, []);

  const municipios = useMemo(
    () => ['Todos', ...Array.from(new Set(ofertas.map((o) => o.details?.municipio).filter(Boolean)))] as string[],
    [ofertas],
  );
  const visibles = municipio === 'Todos' ? ofertas : ofertas.filter((o) => o.details?.municipio === municipio);

  return (
    <Pagina
      titulo='Ofertas de vivienda'
      descripcion='Proyectos que encuentra la búsqueda de cada viernes, con su fuente y la fecha en que se vieron. Son datos de terceros: confirma precio y disponibilidad en la fuente.'
      acciones={
        <button className={claseBoton} disabled={ofertas.length === 0} onClick={() => exportarOfertas(ofertas, seg)}>
          Exportar a Excel
        </button>
      }
    >
      {municipios.length > 2 && <Pestanas opciones={municipios.map((m) => ({ valor: m, texto: m }))} valor={municipio} onCambio={setMunicipio} />}

      {abierta && <PropertyPanel property={abierta} onClose={() => setAbierta(null)} />}

      {cargando ? (
        <SkeletonLista />
      ) : error ? (
        <Seccion><p className='text-sm opacity-70'>{error}</p></Seccion>
      ) : visibles.length === 0 ? (
        <Seccion><p className='text-sm opacity-70'>Todavía no hay ofertas. Aparecerán después de la próxima búsqueda del viernes.</p></Seccion>
      ) : (
        <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
          {visibles.map((o) => {
            const distancia = textoDistancia(getCoordinates(o), !!o.ubicacion_aproximada, prefs);
            const s = listo && rol === 'admin' ? seg[`oferta:${o.id}`] : undefined;
            return (
              <div
                key={o.id}
                role='button'
                tabIndex={0}
                onClick={() => {
                  setAbierta(o);
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                onKeyDown={(e) => e.key === 'Enter' && setAbierta(o)}
                className='text-left bg-backgroundDark rounded-xl p-4 flex flex-col gap-1 text-sm hover:ring-1 hover:ring-blue-500 cursor-pointer'
              >
                <div className='flex justify-between gap-2 items-baseline'>
                  <h2 className='font-semibold text-base'>{o.address}</h2>
                  <span className='flex gap-2 items-center'>
                    {o.details?.segmento && <Etiqueta>{o.details.segmento}</Etiqueta>}
                    <BotonComparar clave={`p-${o.id}`} />
                  </span>
                </div>
                <p>
                  <span className='opacity-70'>Desde </span>
                  {pesos(o.price)}
                  {o.size_sqft ? <span className='opacity-70'> · {o.size_sqft} m²</span> : null}
                </p>
                {o.details?.constructora && <p className='opacity-70'>{o.details.constructora}</p>}
                {distancia && <p className='text-xs opacity-70'>📍 {distancia}</p>}
                <div className='flex gap-2 items-center flex-wrap'>
                  {s && <Etiqueta tono={tonoEstado(s.estado)}>{s.estado}</Etiqueta>}
                  <span className='text-xs opacity-60'>Última revisión: {o.ultima_vez_vista ?? 'sin fecha'}</span>
                </div>
                {o.fuente_url ? (
                  <a
                    href={o.fuente_url}
                    target='_blank'
                    rel='noopener noreferrer'
                    // Que abrir el enlace no abra también la ficha de la tarjeta.
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    className='self-start underline text-xs'
                  >
                    Ver en {sitioDe(o.fuente_url)}
                  </a>
                ) : (
                  <span className='text-xs opacity-60'>Sin enlace a la fuente</span>
                )}
              </div>
            );
          })}
        </div>
      )}
    </Pagina>
  );
}
