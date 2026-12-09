import { useEffect, useMemo, useState } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useSesion } from '@/hooks/use-sesion';
import { useToast } from '@/hooks';
import { SkeletonLista } from '@/components/skeleton';
import { ApiError } from '@/services/api';
import { cerrarSesion } from '@/services/sesion';
import { cambiarPresupuesto, decidirArriendo, listarArriendos, type Arriendo, type Decision, type ListadoArriendos } from '@/services/arriendos';

const pesos = (n: number) =>
  new Intl.NumberFormat('es-CO', { style: 'currency', currency: 'COP', maximumFractionDigits: 0 }).format(Math.round(n));

const admin = (a: Arriendo) =>
  a.administracion === 'incluida' ? 'incluida' : a.administracion === 'no publicada' ? 'no publicada' : pesos(a.administracion);

type Filtro = 'interesan' | 'disponibles' | 'sin-admin' | 'descartados' | 'ya-no';

export default function Arriendos() {
  const router = useRouter();
  const { rol, listo } = useSesion();
  const { addToast } = useToast();
  const [datos, setDatos] = useState<ListadoArriendos | null>(null);
  const [filtro, setFiltro] = useState<Filtro>('disponibles');
  const [nuevoTope, setNuevoTope] = useState('');

  useEffect(() => {
    if (!listo) return;
    if (rol !== 'admin') {
      router.replace('/login');
      return;
    }
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listo, rol]);

  async function cargar() {
    try {
      const d = await listarArriendos();
      setDatos(d);
      setNuevoTope(String(Math.round(d.presupuesto)));
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        cerrarSesion();
        router.replace('/login');
      } else {
        addToast('No se pudieron cargar los arriendos.', 'info');
      }
    }
  }

  async function decidir(a: Arriendo, decision: Decision) {
    try {
      await decidirArriendo(a.id, a.decision === decision ? null : decision);
      await cargar();
    } catch {
      addToast('No se pudo guardar tu decisión.', 'info');
    }
  }

  async function guardarTope() {
    const valor = Number(nuevoTope.replace(/\D/g, ''));
    if (!valor) return;
    try {
      await cambiarPresupuesto(valor);
      addToast('Presupuesto actualizado. La próxima búsqueda lo usará.', 'info');
      await cargar();
    } catch {
      addToast('No se pudo cambiar el presupuesto.', 'info');
    }
  }

  const grupos = useMemo(() => {
    const lista = datos?.arriendos ?? [];
    const activos = lista.filter((a) => a.estado !== 'Ya no aparece');
    return {
      interesan: lista.filter((a) => a.decision === 'Me interesa'),
      disponibles: activos.filter((a) => a.decision !== 'Descartado' && a.decision !== 'Me interesa' && a.total_mes !== null),
      'sin-admin': activos.filter((a) => a.decision !== 'Descartado' && a.decision !== 'Me interesa' && a.total_mes === null),
      descartados: lista.filter((a) => a.decision === 'Descartado'),
      'ya-no': lista.filter((a) => a.estado === 'Ya no aparece' && a.decision !== 'Descartado'),
    } as Record<Filtro, Arriendo[]>;
  }, [datos]);

  if (!listo || rol !== 'admin') return null;

  const pestañas: { clave: Filtro; texto: string }[] = [
    { clave: 'interesan', texto: '⭐ Me interesan' },
    { clave: 'disponibles', texto: 'Disponibles' },
    { clave: 'sin-admin', texto: 'Admin no publicada' },
    { clave: 'ya-no', texto: 'Ya no aparecen' },
    { clave: 'descartados', texto: 'Descartados' },
  ];

  return (
    <main className='min-h-full bg-background p-3 md:p-6'>
      <Head>
        <title>Mis arriendos</title>
      </Head>
      <div className='max-w-5xl mx-auto flex flex-col gap-4 text-white'>
        <header className='flex flex-col gap-2'>
          <h1 className='text-xl font-semibold'>Mis arriendos en Manizales</h1>
          <p className='text-sm opacity-70'>
            Anuncios encontrados por la búsqueda diaria. Tus marcas y el presupuesto solo se cambian aquí: la búsqueda los respeta.
          </p>
          <div className='flex items-end gap-2 flex-wrap text-sm'>
            <label className='flex flex-col gap-1'>
              <span className='opacity-70'>Presupuesto máximo (canon + administración)</span>
              <input
                inputMode='numeric'
                value={nuevoTope}
                onChange={(e) => setNuevoTope(e.target.value)}
                className='bg-backgroundDark border border-white/30 rounded-lg p-2 w-40'
              />
            </label>
            <button onClick={guardarTope} className='rounded-lg p-2 bg-blue-700 hover:bg-blue-800'>Guardar</button>
            {datos && <span className='opacity-70'>Actual: {pesos(datos.presupuesto)}</span>}
          </div>
        </header>

        <div className='flex gap-2 flex-wrap text-sm'>
          {pestañas.map((p) => (
            <button
              key={p.clave}
              onClick={() => setFiltro(p.clave)}
              className={`rounded-full px-3 py-1 border ${filtro === p.clave ? 'border-blue-500 bg-blue-900/40' : 'border-white/30'}`}
            >
              {p.texto} ({grupos[p.clave].length})
            </button>
          ))}
        </div>

        {!datos ? (
          <SkeletonLista />
        ) : grupos[filtro].length === 0 ? (
          <p className='text-sm opacity-70'>No hay anuncios en este grupo.</p>
        ) : (
          <div className='grid grid-cols-1 md:grid-cols-2 gap-3'>
            {grupos[filtro].map((a) => (
              <article key={a.id} className='bg-backgroundDark rounded-xl p-4 flex flex-col gap-1 text-sm'>
                <div className='flex justify-between gap-2 items-baseline'>
                  <h2 className='font-semibold text-base'>
                    {a.decision === 'Me interesa' && '⭐ '}
                    {a.tipo} · {a.barrio}
                  </h2>
                  {a.estado !== 'Disponible' && <span className='text-xs text-amber-400'>{a.estado}</span>}
                </div>
                <p>
                  <span className='opacity-70'>Total mes: </span>
                  {a.total_mes !== null ? pesos(a.total_mes) : `canon ${pesos(a.canon)} + admin no publicada (margen ${pesos((datos?.presupuesto ?? 0) - a.canon)})`}
                </p>
                <p className='opacity-80'>
                  Canon {pesos(a.canon)} · admin {admin(a)}
                  {a.habitaciones != null && ` · ${a.habitaciones} hab.`}
                  {a.banos != null && ` · ${a.banos} baños`}
                  {a.area_m2 != null && ` · ${a.area_m2} m²`}
                </p>
                <p className='text-xs opacity-60'>
                  {a.anunciante ? `${a.anunciante} · ` : ''}Publicado: {a.publicado ?? 'no revisado'} · Visto desde {a.visto_primera_vez} · Revisado {a.ultima_revision}
                </p>
                {a.cambios.length > 0 && (
                  <details className='text-xs opacity-80'>
                    <summary className='cursor-pointer'>Cambios ({a.cambios.length})</summary>
                    <ul className='list-disc pl-4'>
                      {a.cambios.map((c) => (
                        <li key={c}>{c}</li>
                      ))}
                    </ul>
                  </details>
                )}
                {a.notas && <p className='text-xs opacity-80'>{a.notas}</p>}
                {!a.ubicacion && <p className='text-xs opacity-60'>Sin ubicación en el mapa.</p>}
                {a.ubicacion && a.ubicacion_fuente !== 'anuncio' && <p className='text-xs opacity-60'>En el mapa: centro del barrio (aproximado).</p>}
                <div className='flex gap-3 flex-wrap text-xs'>
                  {a.enlaces.map((e) => (
                    <a key={e.url} href={e.url} target='_blank' rel='noopener noreferrer' className='underline'>
                      {e.portal}
                    </a>
                  ))}
                </div>
                <div className='flex gap-2 pt-1'>
                  <button
                    onClick={() => decidir(a, 'Me interesa')}
                    className={`rounded-lg px-3 py-1 text-xs border ${a.decision === 'Me interesa' ? 'bg-amber-600 border-amber-600' : 'border-white/30'}`}
                  >
                    ⭐ Me interesa
                  </button>
                  <button
                    onClick={() => decidir(a, 'Descartado')}
                    className={`rounded-lg px-3 py-1 text-xs border ${a.decision === 'Descartado' ? 'bg-red-800 border-red-800' : 'border-white/30'}`}
                  >
                    Descartar
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
