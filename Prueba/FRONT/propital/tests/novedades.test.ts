import { test } from 'node:test';
import assert from 'node:assert/strict';
import { calcularNovedades } from '@/services/novedades';
import type { ListadoArriendos } from '@/services/arriendos';
import type { Property } from '@/types';

const base = { tipo: 'apartamento', canon: 1e6, administracion: 'incluida', enlaces: [], estado: 'Disponible', decision: null, cambios: [], ultima_revision: '2026-12-10' };
const arriendos = {
  presupuesto: 2e6,
  barrios_preferidos: ['San Jorge', 'La Asunción'],
  arriendos: [
    { ...base, id: '1', barrio: 'San Jorge (La Primavera)', total_mes: 1.2e6, visto_primera_vez: '2026-12-10' },
    { ...base, id: '2', barrio: 'Chipre', total_mes: 1.2e6, visto_primera_vez: '2026-12-10' },
    { ...base, id: '3', barrio: 'La Asuncion', total_mes: 2.5e6, visto_primera_vez: '2026-12-10' },
    { ...base, id: '4', barrio: 'Chipre', total_mes: 1.1e6, visto_primera_vez: '2026-12-01', decision: 'Me interesa',
      historial_precio: [{ fecha: '2026-12-01', canon: 1.2e6, administracion: 'incluida', total_mes: 1.2e6 }, { fecha: '2026-12-10', canon: 1.1e6, administracion: 'incluida', total_mes: 1.1e6 }] },
    { ...base, id: '5', barrio: 'San Jorge', total_mes: 1e6, visto_primera_vez: '2026-12-10', decision: 'Descartado' },
    { ...base, id: '6', barrio: 'San Jorge', total_mes: 1e6, visto_primera_vez: '2026-12-01', estado: 'Ya no aparece', decision: 'Me interesa' },
  ],
} as unknown as ListadoArriendos;
const ofertas = [{ address: 'Proyecto A', price: 150e6, primera_vez_vista: '2026-12-11' }] as unknown as Property[];
const leasing = [{ entidad: 'FNA', historial_tasa: [{ fecha: '2026-12-08', tasa_ea: 11.6 }, { fecha: '2026-12-11', tasa_ea: 11.2 }] }];

const n = calcularNovedades('2026-12-09', arriendos, ofertas, leasing);

test('arriendo nuevo en barrio preferido y bajo el tope es alerta (sin importar tildes)', () => {
  assert.equal(n.find((x) => x.titulo.includes('La Primavera'))?.alerta, true);
  assert.equal(n.find((x) => x.titulo.includes('La Asuncion'))?.alerta, false); // sobre el tope
  assert.equal(n.find((x) => x.titulo.includes('Chipre') && x.tipo === 'arriendo-nuevo')?.alerta, false);
});

test('bajada de precio en ⭐ y retiro de ⭐ son alertas', () => {
  assert.ok(n.some((x) => x.tipo === 'arriendo-precio' && x.alerta && x.detalle.startsWith('Bajó')));
  assert.ok(n.some((x) => x.tipo === 'arriendo-retirado' && x.alerta));
});

test('descartados no aparecen; proyectos nuevos y bajas de tasa sí', () => {
  assert.ok(!n.some((x) => x.tipo === 'arriendo-nuevo' && x.titulo === 'apartamento en San Jorge'));
  assert.ok(n.some((x) => x.tipo === 'oferta-nueva' && x.alerta));
  assert.ok(n.some((x) => x.tipo === 'leasing-tasa' && x.alerta));
});

test('las alertas van primero', () => {
  const primeraNoAlerta = n.findIndex((x) => !x.alerta);
  assert.ok(n.slice(primeraNoAlerta).every((x) => !x.alerta));
});
