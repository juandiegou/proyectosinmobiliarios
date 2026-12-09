import { useState } from 'react';
import { useToast } from '@/hooks';
import { Spinner } from '@/components/loader';
import { ApiError } from '@/services/api';
import { borrarDatosPrueba, respaldoDatosPrueba, resumenDatosPrueba, type ResumenDatosPrueba } from '@/services/admin';

const NOMBRES: Record<string, string> = {
  properties: 'Propiedades',
  usuarios: 'Usuarios (sin administradores)',
  inmobiliarias: 'Inmobiliarias',
  favoritos: 'Favoritos',
  separaciones: 'Separaciones',
  solicitudes: 'Solicitudes',
};

const boton = 'rounded-lg p-2.5 text-sm font-medium disabled:opacity-60';

/**
 * Borra los datos de prueba en tres pasos: ver cuántos hay, descargar el respaldo y escribir la frase.
 * El botón de borrar no se habilita hasta descargar el respaldo en esta misma sesión.
 */
export function LimpiezaDatosPrueba({ alTerminar }: { alTerminar: () => void }) {
  const { addToast } = useToast();
  const [resumen, setResumen] = useState<ResumenDatosPrueba | null>(null);
  const [respaldado, setRespaldado] = useState(false);
  const [frase, setFrase] = useState('');
  const [ocupado, setOcupado] = useState<string | null>(null);

  async function paso(clave: string, fn: () => Promise<void>) {
    setOcupado(clave);
    try {
      await fn();
    } catch (e) {
      addToast(e instanceof ApiError ? e.message : 'La acción no se pudo completar.', 'info');
    } finally {
      setOcupado(null);
    }
  }

  const verResumen = () =>
    paso('resumen', async () => {
      setResumen(await resumenDatosPrueba());
      setRespaldado(false);
      setFrase('');
    });

  const descargarRespaldo = () =>
    paso('respaldo', async () => {
      const datos = await respaldoDatosPrueba();
      const blob = new Blob([JSON.stringify(datos, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `respaldo-datos-prueba-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      setRespaldado(true);
    });

  const borrar = () =>
    paso('borrar', async () => {
      const borrados = await borrarDatosPrueba(frase);
      const total = Object.values(borrados).reduce((a, b) => a + b, 0);
      addToast(`Se borraron ${total} registros de prueba.`, 'info');
      setResumen(null);
      setRespaldado(false);
      setFrase('');
      alTerminar();
    });

  const totalABorrar = resumen ? Object.values(resumen.colecciones).reduce((a, c) => a + c.a_borrar, 0) : 0;

  return (
    <section className='bg-backgroundDark rounded-xl p-4 flex flex-col gap-3 border border-red-500/40'>
      <h2 className='font-semibold'>Borrar datos de prueba</h2>
      <p className='text-sm opacity-80'>
        Borra todas las propiedades, inmobiliarias, favoritos, separaciones, solicitudes y los usuarios que no son administradores. Se conservan las cuentas de administrador. No se puede deshacer: descarga el respaldo antes.
      </p>

      <button onClick={verResumen} disabled={ocupado !== null} className={`${boton} bg-background self-start`}>
        {ocupado === 'resumen' && <Spinner />} 1. Ver cuántos registros se borrarían
      </button>

      {resumen && (
        <>
          <div className='flex flex-col gap-1 text-sm'>
            {Object.entries(resumen.colecciones).map(([nombre, c]) => (
              <div key={nombre} className='flex justify-between gap-4 border-b border-white/10 py-1'>
                <span>{NOMBRES[nombre] ?? nombre}</span>
                <span>
                  {c.a_borrar} de {c.total}
                </span>
              </div>
            ))}
          </div>

          {totalABorrar === 0 ? (
            <p className='text-sm opacity-70'>No hay datos de prueba para borrar.</p>
          ) : (
            <>
              <button onClick={descargarRespaldo} disabled={ocupado !== null} className={`${boton} bg-background self-start`}>
                {ocupado === 'respaldo' && <Spinner />} 2. Descargar respaldo {respaldado ? '✓' : ''}
              </button>
              <label className='flex flex-col gap-1 text-sm'>
                <span className='opacity-80'>
                  3. Escribe <strong>{resumen.frase}</strong> para confirmar
                </span>
                <input
                  value={frase}
                  onChange={(e) => setFrase(e.target.value)}
                  disabled={!respaldado}
                  className='w-full rounded-lg bg-background border border-white/30 text-white p-2.5 disabled:opacity-50'
                />
              </label>
              <button
                onClick={borrar}
                disabled={ocupado !== null || !respaldado || frase.trim() !== resumen.frase}
                className={`${boton} bg-red-700 hover:bg-red-800 self-start`}
              >
                {ocupado === 'borrar' && <Spinner />} Borrar {totalABorrar} registros
              </button>
            </>
          )}
        </>
      )}
    </section>
  );
}
