import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { ElementoMapa } from '@/services/elementos-mapa';
import {
  FILTROS_VACIOS,
  agruparPorZona,
  filtrar,
  filtrosActivos,
  ordenar,
  pesosCorto,
  zonaDeDireccion,
  zonasDisponibles,
} from '@/utils/lista-resultados';

const el = (clave: string, x: Partial<ElementoMapa> = {}): ElementoMapa => ({
  clave,
  tipo: 'oferta',
  operacion: 'compra',
  titulo: clave,
  precio: null,
  detalle: '',
  coords: null,
  aproximado: false,
  destacado: false, confirmado: null,
  habitaciones: null,
  area: null,
  zona: 'Sin zona',
  fecha: null,
  ...x,
});

const claves = (els: ElementoMapa[]) => els.map((e) => e.clave);

test('la zona sale del barrio de la dirección', () => {
  assert.equal(zonaDeDireccion('Mirador de los Alcázares, Los Alcázares (Av. Gilberto Alzate / Av. Centenario), Manizales'), 'Los Alcázares');
  assert.equal(zonaDeDireccion('Torre Norte, Villamaría'), 'Villamaría');
  assert.equal(zonaDeDireccion('Sin comas'), 'Sin zona');
  assert.equal(zonaDeDireccion(undefined), 'Sin zona');
});

test('el buscador ignora tildes y mayúsculas y exige todas las palabras', () => {
  const els = [el('a', { titulo: 'Mirador de los Alcázares', zona: 'Los Alcázares' }), el('b', { titulo: 'Torre Palermo', zona: 'Palermo' })];
  assert.deepEqual(claves(filtrar(els, { ...FILTROS_VACIOS, texto: 'ALCAZARES' })), ['a']);
  assert.deepEqual(claves(filtrar(els, { ...FILTROS_VACIOS, texto: 'mirador palermo' })), []);
});

test('rango de precio, habitaciones, zona y destacados', () => {
  const els = [
    el('barato', { precio: 100, habitaciones: 1, zona: 'A' }),
    el('medio', { precio: 200, habitaciones: 2, zona: 'B', destacado: true }),
    el('caro', { precio: 300, habitaciones: 3, zona: 'B' }),
    el('sin-precio', { zona: 'B' }),
  ];
  assert.deepEqual(claves(filtrar(els, { ...FILTROS_VACIOS, precioMin: 150, precioMax: 250 })), ['medio']);
  assert.deepEqual(claves(filtrar(els, { ...FILTROS_VACIOS, habMin: 2 })), ['medio', 'caro']);
  assert.deepEqual(claves(filtrar(els, { ...FILTROS_VACIOS, zona: 'B' })), ['medio', 'caro', 'sin-precio']);
  assert.deepEqual(claves(filtrar(els, { ...FILTROS_VACIOS, soloDestacados: true })), ['medio']);
  assert.equal(filtrar(els, FILTROS_VACIOS).length, 4);
});

test('ordenar deja siempre al final los datos que faltan', () => {
  const els = [el('sin', {}), el('c', { precio: 300, area: 100 }), el('a', { precio: 100, area: 20 }), el('b', { precio: 200, area: 50 })];
  const d = () => null;
  assert.deepEqual(claves(ordenar(els, 'precio-asc', d)), ['a', 'b', 'c', 'sin']);
  assert.deepEqual(claves(ordenar(els, 'precio-desc', d)), ['c', 'b', 'a', 'sin']);
  assert.deepEqual(claves(ordenar(els, 'area-desc', d)), ['c', 'b', 'a', 'sin']);
  // precio/m²: c=3, b=4, a=5
  assert.deepEqual(claves(ordenar(els, 'precio-m2', d)), ['c', 'b', 'a', 'sin']);
});

test('recomendados pone primero los destacados; cercanía usa la distancia', () => {
  const els = [el('a', { precio: 100 }), el('b', { precio: 500, destacado: true }), el('c', { precio: 50 })];
  assert.deepEqual(claves(ordenar(els, 'relevancia', () => null)), ['b', 'c', 'a']);
  const km: Record<string, number | null> = { a: 3, b: null, c: 1 };
  assert.deepEqual(claves(ordenar(els, 'cercania', (e) => km[e.clave])), ['c', 'a', 'b']);
});

test('agrupar por zona: más resultados primero y "Sin zona" al final', () => {
  const els = [el('1', { zona: 'Sin zona', precio: 1 }), el('2', { zona: 'B', precio: 5 }), el('3', { zona: 'A', precio: 9 }), el('4', { zona: 'B', precio: 2 })];
  const g = agruparPorZona(els);
  assert.deepEqual(g.map((x) => x.zona), ['B', 'A', 'Sin zona']);
  assert.deepEqual(claves(g[0].elementos), ['2', '4']);
  assert.equal(g[0].precioMin, 2);
  assert.equal(g[0].precioMax, 5);
  assert.deepEqual(zonasDisponibles(els).map((z) => `${z.zona}:${z.cantidad}`), ['A:1', 'B:2', 'Sin zona:1']);
});

test('conteo de filtros activos y precio corto', () => {
  assert.equal(filtrosActivos(FILTROS_VACIOS), 0);
  assert.equal(filtrosActivos({ ...FILTROS_VACIOS, texto: ' x ', habMin: 2 }), 2);
  assert.equal(pesosCorto(157582000), '$157,6 M');
  assert.equal(pesosCorto(1850000), '$1,85 M');
  assert.equal(pesosCorto(950000), '$950 mil');
  assert.equal(pesosCorto(null), '—');
});
