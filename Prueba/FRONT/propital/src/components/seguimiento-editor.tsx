import { useEffect, useState } from 'react';
import { useSesion } from '@/hooks/use-sesion';
import { useToast } from '@/hooks';
import { Campo, Etiqueta, claseBotonPrimario, claseInput } from '@/components/ui';
import {
  ESTADOS_SEGUIMIENTO,
  REVISION_SUGERIDA,
  guardarSeguimiento,
  listarSeguimiento,
  type Seguimiento,
} from '@/services/seguimiento';
import { descargarIcs } from '@/utils/calendario';
import { getToken } from '@/services/api';

// Una sola carga por visita y por sesión, compartida entre todas las tarjetas.
let cache: Promise<Record<string, Seguimiento>> | null = null;
let cacheToken: string | null = null;
const oyentes = new Set<() => void>();

/** El administrador sigue arriendos y ofertas; el cliente, solo sus arriendos. */
const puedeSeguir = (rol: string | null, tipo?: 'arriendo' | 'oferta') => rol === 'admin' || (rol === 'cliente' && tipo !== 'oferta');

function cargar(refrescar = false) {
  if (cacheToken !== getToken()) {
    cache = null;
    cacheToken = getToken();
  }
  if (!cache || refrescar) {
    cache = listarSeguimiento()
      .then((l) => Object.fromEntries(l.map((s) => [`${s.tipo}:${s.ref}`, s])))
      .catch(() => {
        cache = null;
        return {};
      });
  }
  return cache;
}

/** Seguimiento guardado del usuario: el del administrador, o el propio de cada cliente. */
export function useSeguimientos(): Record<string, Seguimiento> {
  const { rol, listo } = useSesion();
  const [datos, setDatos] = useState<Record<string, Seguimiento>>({});
  useEffect(() => {
    if (!listo || !puedeSeguir(rol)) return;
    const actualizar = () => cargar().then(setDatos);
    actualizar();
    oyentes.add(actualizar);
    return () => {
      oyentes.delete(actualizar);
    };
  }, [listo, rol]);
  return datos;
}

export function tonoEstado(estado?: string): 'neutro' | 'azul' | 'verde' | 'ambar' {
  if (estado === 'Visitado' || estado === 'En trámite') return 'verde';
  if (estado === 'Visita agendada') return 'ambar';
  if (estado === 'Contactado') return 'azul';
  return 'neutro';
}

/** Editor de visitas y notas de un arriendo u oferta. Lo ve el administrador; el cliente, solo en sus arriendos. */
export function SeguimientoEditor({ tipo, refId, titulo, lugar, enlace }: { tipo: 'arriendo' | 'oferta'; refId: string; titulo?: string; lugar?: string; enlace?: string }) {
  const { rol, listo } = useSesion();
  const { addToast } = useToast();
  const todos = useSeguimientos();
  const guardado = todos[`${tipo}:${refId}`];
  const [s, setS] = useState<Seguimiento>({ tipo, ref: refId, estado: 'Por contactar', fecha_visita: null, pros: '', contras: '', notas: '', revision: {} });
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    if (guardado) setS(guardado);
  }, [guardado]);

  if (!listo || !puedeSeguir(rol, tipo)) return null;

  async function guardar() {
    setOcupado(true);
    try {
      await guardarSeguimiento(s);
      await cargar(true);
      oyentes.forEach((f) => f());
      addToast('Seguimiento guardado.', 'info');
    } catch {
      addToast('No se pudo guardar el seguimiento.', 'info');
    } finally {
      setOcupado(false);
    }
  }

  const revisados = Object.values(s.revision).filter(Boolean).length;

  return (
    <details className='border border-white/20 rounded-lg p-3 text-sm'>
      <summary className='cursor-pointer flex items-center gap-2'>
        <span className='font-medium'>Visita y notas</span>
        <Etiqueta tono={tonoEstado(guardado?.estado)}>{guardado?.estado ?? 'Sin seguimiento'}</Etiqueta>
        {guardado?.fecha_visita && <span className='text-xs opacity-70'>{guardado.fecha_visita}</span>}
      </summary>
      <div className='grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3'>
        <Campo etiqueta='Estado'>
          <select className={claseInput} value={s.estado} onChange={(e) => setS({ ...s, estado: e.target.value as Seguimiento['estado'] })}>
            {ESTADOS_SEGUIMIENTO.map((e) => (
              <option key={e}>{e}</option>
            ))}
          </select>
        </Campo>
        <Campo etiqueta='Fecha de visita'>
          <input type='datetime-local' className={claseInput} value={s.fecha_visita?.replace(' ', 'T') ?? ''} onChange={(e) => setS({ ...s, fecha_visita: e.target.value ? e.target.value.replace('T', ' ') : null })} />
        </Campo>
        <Campo etiqueta='A favor'>
          <textarea className={claseInput} rows={2} value={s.pros} onChange={(e) => setS({ ...s, pros: e.target.value })} />
        </Campo>
        <Campo etiqueta='En contra'>
          <textarea className={claseInput} rows={2} value={s.contras} onChange={(e) => setS({ ...s, contras: e.target.value })} />
        </Campo>
        <div className='sm:col-span-2'>
          <Campo etiqueta='Notas'>
            <textarea className={claseInput} rows={2} value={s.notas} onChange={(e) => setS({ ...s, notas: e.target.value })} />
          </Campo>
        </div>
        <fieldset className='sm:col-span-2 flex flex-col gap-1'>
          <legend className='text-xs opacity-70 pb-1'>Qué revisar en la visita ({revisados} de {REVISION_SUGERIDA.length})</legend>
          <div className='grid grid-cols-1 sm:grid-cols-2 gap-1'>
            {REVISION_SUGERIDA.map((p) => (
              <label key={p} className='flex items-center gap-2 text-xs'>
                <input type='checkbox' checked={!!s.revision[p]} onChange={(e) => setS({ ...s, revision: { ...s.revision, [p]: e.target.checked } })} />
                {p}
              </label>
            ))}
          </div>
        </fieldset>
        <div className='sm:col-span-2 flex gap-2 flex-wrap'>
          <button onClick={guardar} disabled={ocupado} className={claseBotonPrimario}>
            Guardar
          </button>
          {s.fecha_visita && (
            <button
              type='button'
              className='rounded-lg px-3 py-2 text-sm font-medium border border-white/30 hover:border-white/60'
              onClick={() =>
                descargarIcs({
                  titulo: `Visita: ${titulo ?? (tipo === 'arriendo' ? 'arriendo' : 'proyecto')}`,
                  fechaHora: s.fecha_visita!,
                  lugar,
                  descripcion: [s.notas, s.pros && `A favor: ${s.pros}`, s.contras && `En contra: ${s.contras}`].filter(Boolean).join('\n'),
                  enlace,
                })
              }
            >
              📅 Agregar al calendario
            </button>
          )}
        </div>
      </div>
    </details>
  );
}
