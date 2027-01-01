import type { Arriendo } from '@/services/arriendos';
import type { Seguimiento } from '@/services/seguimiento';
import type { Property } from '@/types';
import { barrioDe, municipioDe } from '@/utils/municipio';

type Celda = { value: string | number | null | undefined; type?: typeof String | typeof Number; fontWeight?: 'bold' } | null;

const texto = (v: unknown): Celda => ({ value: v === null || v === undefined || v === '' ? null : String(v), type: String });
const numero = (v: unknown): Celda => (typeof v === 'number' ? { value: v, type: Number } : { value: null });
const encabezado = (titulos: string[]): Celda[] => titulos.map((t) => ({ value: t, fontWeight: 'bold' as const }));

async function descargar(filas: Celda[][], nombre: string, anchos: number[]) {
  const { default: writeXlsxFile } = await import('write-excel-file/browser');
  await writeXlsxFile(filas as never, { fileName: nombre, columns: anchos.map((width) => ({ width })) } as never);
}

const hoy = () => new Date().toISOString().slice(0, 10);

export async function exportarArriendos(lista: Arriendo[], seg: Record<string, Seguimiento>) {
  const filas: Celda[][] = [
    encabezado(['Barrio', 'Municipio', 'Tipo', 'Canon', 'Administración', 'Total mes', 'Estado', 'Mi decisión', 'Seguimiento', 'Fecha visita', 'Hab.', 'Baños', 'Área m²', 'Anunciante', 'Publicado', 'Visto desde', 'Última revisión', 'Visto en vivo', 'A favor', 'En contra', 'Notas', 'Enlaces']),
    ...lista.map((a) => {
      const s = seg[`arriendo:${a.id}`];
      return [
        texto(barrioDe(a)), texto(municipioDe(a)), texto(a.tipo), numero(a.canon),
        typeof a.administracion === 'number' ? numero(a.administracion) : texto(a.administracion),
        numero(a.total_mes), texto(a.estado), texto(a.decision), texto(s?.estado), texto(s?.fecha_visita),
        numero(a.habitaciones), numero(a.banos), numero(a.area_m2), texto(a.anunciante), texto(a.publicado),
        texto(a.visto_primera_vez), texto(a.ultima_revision), texto(a.confirmado_en_vivo), texto(s?.pros), texto(s?.contras),
        texto([a.notas, s?.notas].filter(Boolean).join(' | ')), texto(a.enlaces.map((e) => e.url).join(' ')),
      ];
    }),
  ];
  await descargar(filas, `arriendos-${hoy()}.xlsx`, [20, 18, 13, 12, 14, 12, 14, 12, 15, 16, 6, 6, 8, 24, 12, 12, 13, 13, 30, 30, 40, 50]);
}

export async function exportarOfertas(lista: Property[], seg: Record<string, Seguimiento>) {
  const filas: Celda[][] = [
    encabezado(['Proyecto', 'Constructora', 'Municipio', 'Tipo', 'Segmento', 'Precio desde', 'Área m²', 'Hab.', 'Baños', 'Entrega', 'Inicio de pagos', 'Formas de pago', 'Seguimiento', 'A favor', 'En contra', 'Notas', 'Visto desde', 'Última revisión', 'Enlace']),
    ...lista.map((o) => {
      const s = seg[`oferta:${o.id}`];
      const d = o.details ?? {};
      return [
        texto(o.address), texto(d.constructora), texto(d.municipio), texto(d.tipo), texto(d.segmento), numero(o.price),
        numero(o.size_sqft || null), numero(o.bedrooms || null), numero(o.bathrooms || null), texto(d.fecha_entrega), texto(d.inicio_pagos),
        texto((d.formas_pago ?? []).join(', ')), texto(s?.estado), texto(s?.pros), texto(s?.contras),
        texto([o.description, s?.notas].filter(Boolean).join(' | ')), texto(o.primera_vez_vista), texto(o.ultima_vez_vista), texto(o.fuente_url),
      ];
    }),
  ];
  await descargar(filas, `ofertas-${hoy()}.xlsx`, [32, 22, 14, 13, 10, 14, 8, 6, 6, 18, 18, 26, 15, 30, 30, 40, 12, 13, 50]);
}
