import { test } from 'node:test';
import assert from 'node:assert/strict';
import { agruparDuplicados, notaBarriosPortales, type Arriendo } from '@/services/arriendos';
import { agruparPorPunto, desplazamientos } from '@/utils/agrupar-mapa';

const a = (clave: string, barrio: string, portal: string, extra: Partial<Arriendo> = {}) =>
  ({ id: clave, clave, barrio, enlaces: [{ portal, url: `https://${portal}/${clave}` }], ...extra }) as Arriendo;

test('los duplicados salen dentro del principal con sus enlaces', () => {
  const lista = [
    a('fincaraiz-1', 'San Jorge', 'Fincaraíz'),
    a('ciencuadras-1', 'Palermo', 'Ciencuadras', { duplicado_de: 'fincaraiz-1' }),
    a('fincaraiz-2', 'Chipre', 'Fincaraíz'),
  ];
  const r = agruparDuplicados(lista);
  assert.deepEqual(r.map((x) => x.clave), ['fincaraiz-1', 'fincaraiz-2']);
  assert.deepEqual(r[0].enlaces.map((e) => e.portal), ['Fincaraíz', 'Ciencuadras']);
  assert.equal(r[0].duplicados?.[0].clave, 'ciencuadras-1');
  assert.equal(notaBarriosPortales(r[0]), 'Cada portal da un barrio distinto: Fincaraíz: San Jorge · Ciencuadras: Palermo.');
  assert.equal(notaBarriosPortales(r[1]), null);
  assert.equal(lista[0].enlaces.length, 1); // no modifica los datos de entrada
});

test('un duplicado cuyo principal no está se sigue mostrando', () => {
  const r = agruparDuplicados([a('ciencuadras-9', 'Palermo', 'Ciencuadras', { duplicado_de: 'no-esta' })]);
  assert.equal(r.length, 1);
});

test('los puntos iguales se agrupan y se separan en pantalla sin tocar coordenadas', () => {
  const p = (clave: string, coords: [number, number] | null) => ({ clave, coords });
  const elementos = [p('1', [5.06, -75.5]), p('2', [5.06, -75.5]), p('3', [5.07, -75.5]), p('4', null)];
  const g = agruparPorPunto(elementos);
  assert.deepEqual(Array.from(g.values()).map((x) => x.length), [2, 1]);
  assert.deepEqual(elementos[0].coords, [5.06, -75.5]);
  for (const n of [2, 8, 40]) {
    const d = desplazamientos(n);
    assert.equal(new Set(d.map((x) => x.join(','))).size, n); // ninguno queda encima de otro
  }
});
