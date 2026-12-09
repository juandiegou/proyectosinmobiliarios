import { useComparar } from '@/hooks/use-comparar';

export function BotonComparar({ clave }: { clave: string }) {
  const { elegidos, alternar, lleno } = useComparar();
  const activo = elegidos.includes(clave);
  return (
    <label className={`flex items-center gap-1 text-xs ${!activo && lleno ? 'opacity-50' : ''}`} title={!activo && lleno ? 'Ya elegiste 3 para comparar' : ''} onClick={(e) => e.stopPropagation()}>
      <input type='checkbox' checked={activo} disabled={!activo && lleno} onChange={() => alternar(clave)} />
      Comparar
    </label>
  );
}
