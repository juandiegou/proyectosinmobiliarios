import { useEffect, useState } from 'react';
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
    const [abierto, setAbierto] = useState(false);

    // En el celular el menú se cierra al cambiar de página.
    useEffect(() => {
        const cerrar = () => setAbierto(false);
        router.events.on('routeChangeStart', cerrar);
        return () => router.events.off('routeChangeStart', cerrar);
    }, [router.events]);

    function salir() {
        cerrarSesion();
        router.push('/');
    }

    const activo = (ruta: string) => (router.pathname === ruta || (ruta === '/' && router.pathname === '/viewer') ? 'text-white font-semibold' : 'opacity-80 hover:opacity-100');
    const contador = alertas > 0 && <span className='ml-1 rounded-full bg-amber-600 px-1.5 text-xs text-white'>{alertas}</span>;

    const enlaces = [
        { href: '/', texto: 'Mapa' },
        { href: '/ofertas', texto: 'Ofertas' },
        ...(listo && (rol === 'admin' || rol === 'cliente') ? [{ href: '/arriendos', texto: 'Mis arriendos' }] : []),
        { href: '/novedades', texto: 'Novedades', extra: contador },
        { href: '/comparar', texto: `Comparar${elegidos.length ? ` (${elegidos.length})` : ''}` },
        { href: '/calculadora', texto: 'Calculadora' },
        { href: '/leasing', texto: 'Leasing' },
    ];

    const sesion = listo && (
        enlace ? (
            <>
                <Link href={enlace.href} className='opacity-80 hover:opacity-100'>{enlace.texto}</Link>
                <button onClick={salir} className='opacity-60 hover:opacity-100 text-left'>Salir</button>
            </>
        ) : (
            <Link href='/login' className='opacity-80 hover:opacity-100'>Ingresar</Link>
        )
    );

    return (
        <nav className='bg-backgroundDark shadow-sm shadow-gray text-sm'>
            {/* Celular: una sola barra con el acceso a novedades y el botón de menú */}
            <div className='flex md:hidden items-center justify-between px-4 h-14'>
                <Link href='/' className='font-semibold text-base'>Mapa</Link>
                <div className='flex items-center gap-4'>
                    <Link href='/novedades' aria-label={`Novedades${alertas ? `, ${alertas} alertas` : ''}`}>🔔{contador}</Link>
                    <button onClick={() => setAbierto((x) => !x)} aria-expanded={abierto} aria-label='Abrir menú' className='text-xl leading-none px-1'>
                        {abierto ? '✕' : '☰'}
                    </button>
                </div>
            </div>
            {abierto && (
                <div className='md:hidden flex flex-col gap-3 px-4 pb-4 border-t border-white/10 pt-3'>
                    {enlaces.map((e) => (
                        <Link key={e.href} href={e.href} className={activo(e.href)}>
                            {e.texto}
                            {e.extra}
                        </Link>
                    ))}
                    <div className='flex flex-col gap-3 border-t border-white/10 pt-3'>{sesion}</div>
                </div>
            )}

            {/* Computador: todo en una fila */}
            <div className='hidden md:flex items-center justify-between gap-4 px-4 h-16'>
                <div className='flex items-center gap-5'>
                    {enlaces.map((e) => (
                        <Link key={e.href} href={e.href} className={activo(e.href)}>
                            {e.texto}
                            {e.extra}
                        </Link>
                    ))}
                </div>
                <div className='flex items-center gap-4'>{sesion}</div>
            </div>
        </nav>
    );
}
