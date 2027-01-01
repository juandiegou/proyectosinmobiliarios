import Link from 'next/link';
import { Pagina, Seccion, Etiqueta, Pestanas, claseBotonPrimario } from '@/components/ui';
import { EstadoBusquedas } from '@/components/estado-busquedas';
import { SkeletonLista } from '@/components/skeleton';
import { useNovedades } from '@/hooks/use-novedades';
import { useState } from 'react';

const ETIQUETAS: Record<string, string> = {
  'arriendo-nuevo': 'Arriendo nuevo',
  'arriendo-precio': 'Cambio de precio',
  'arriendo-retirado': 'Retirado',
  'oferta-nueva': 'Proyecto nuevo',
  'oferta-precio': 'Cambio de precio',
  'leasing-tasa': 'Tasa de leasing',
};

export default function Novedades() {
  const { novedades, alertas, desde, cargando, marcarRevisado } = useNovedades();
  const [filtro, setFiltro] = useState<'alertas' | 'todo'>('todo');
  const visibles = filtro === 'alertas' ? novedades.filter((n) => n.alerta) : novedades;

  return (
    <Pagina
      titulo='Novedades'
      descripcion={<>Lo que cambió desde tu última revisión ({desde}). Las alertas son lo nuevo que cumple tus criterios: barrio preferido y dentro de tu tope, bajas de precio en lo que marcaste ⭐, proyectos nuevos y bajas de tasa.</>}
      acciones={
        <button onClick={marcarRevisado} className={claseBotonPrimario} disabled={novedades.length === 0}>
          Marcar todo como revisado
        </button>
      }
    >
      <EstadoBusquedas />
      <Pestanas
        opciones={[
          { valor: 'todo', texto: `Todo (${novedades.length})` },
          { valor: 'alertas', texto: `🔔 Alertas (${alertas})` },
        ]}
        valor={filtro}
        onCambio={setFiltro}
      />
      {cargando ? (
        <SkeletonLista />
      ) : visibles.length === 0 ? (
        <Seccion>
          <p className='text-sm opacity-70'>No hay novedades desde {desde}. Las búsquedas programadas traen arriendos cada mañana y proyectos cada viernes.</p>
        </Seccion>
      ) : (
        <div className='flex flex-col gap-2'>
          {visibles.map((n, k) => (
            <Link key={k} href={n.enlace} className={`bg-backgroundDark rounded-xl p-3 flex flex-col gap-1 text-sm hover:ring-1 hover:ring-blue-500 ${n.alerta ? 'border-l-4 border-amber-500' : ''}`}>
              <div className='flex justify-between gap-2 items-baseline flex-wrap'>
                <span className='font-medium'>{n.alerta && '🔔 '}{n.titulo}</span>
                <span className='flex gap-2 items-center'>
                  <Etiqueta tono={n.alerta ? 'ambar' : 'neutro'}>{ETIQUETAS[n.tipo]}</Etiqueta>
                  <span className='text-xs opacity-60'>{n.fecha}</span>
                </span>
              </div>
              <span className='opacity-80'>{n.detalle}</span>
              {n.motivo && <span className='text-xs text-amber-300'>{n.motivo}</span>}
            </Link>
          ))}
        </div>
      )}
    </Pagina>
  );
}
