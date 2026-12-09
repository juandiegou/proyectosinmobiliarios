import Link from 'next/link';
import { useRouter } from 'next/router';
import { useSesion } from '@/hooks/use-sesion';
import { cerrarSesion } from '@/services/sesion';
import { useNovedades } from '@/hooks/use-novedades';
import { useComparar } from '@/hooks/use-comparar';

const ENLACE_POR_ROL: Record<string, { href: string; texto: string }> = {
    admin: { href: '/admin/gestion', texto: 'Administración' },
    inmobiliaria: { href: '/inmobiliaria', texto: 'Mi inmobiliaria' },
    asesor: { href: '/asesor', texto: 'Mis propiedades' },
    cliente: { href: '/cuenta', texto: 'Mi cuenta' },
};

export function Navbar() {
    const router = useRouter();
    const { rol, listo } = useSesion();
    const enlace = rol ? ENLACE_POR_ROL[rol] : undefined;
    const { alertas } = useNovedades();
    const { elegidos } = useComparar();

    function salir() {
        cerrarSesion();
        router.push('/');
    }

    return (
        <nav className='min-h-[4rem] flex flex-row flex-wrap items-center justify-between gap-2 p-4 bg-backgroundDark shadow-sm shadow-gray'>
            <div className='flex flex-row flex-wrap items-center gap-x-4 gap-y-1'>
                <Link href='/'>Mapa</Link>
                <Link href='/ofertas' className='text-sm'>Ofertas</Link>
                {listo && rol === 'admin' && <Link href='/arriendos' className='text-sm'>Mis arriendos</Link>}
                <Link href='/novedades' className='text-sm'>
                    Novedades{alertas > 0 && <span className='ml-1 rounded-full bg-amber-600 px-1.5 text-xs'>{alertas}</span>}
                </Link>
                <Link href='/comparar' className='text-sm'>Comparar{elegidos.length > 0 && ` (${elegidos.length})`}</Link>
                <Link href='/calculadora' className='text-sm'>Calculadora</Link>
                <Link href='/leasing' className='text-sm'>Leasing</Link>
            </div>
            {listo && (
                <div className='flex flex-row items-center gap-4 text-sm'>
                    {enlace ? (
                        <>
                            <Link href={enlace.href}>{enlace.texto}</Link>
                            <button onClick={salir} className='opacity-80 hover:opacity-100'>Salir</button>
                        </>
                    ) : (
                        <Link href='/login'>Ingresar</Link>
                    )}
                </div>
            )}
        </nav>
    );
}
