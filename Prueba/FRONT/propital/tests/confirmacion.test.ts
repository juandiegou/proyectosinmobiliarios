import { test } from 'node:test';
import assert from 'node:assert/strict';
import { estaConfirmado, hoyColombia, textoConfirmacion } from '@/utils/confirmacion';
import { FILTROS_VACIOS, filtrar, filtrosActivos } from '@/utils/lista-resultados';
import { calcularNovedades } from '@/services/novedades';
import type { ElementoMapa } from '@/services/elementos-mapa';
import type { ListadoArriendos } from '@/services/arriendos';

const a = (confirmado_en_vivo: string | null | undefined, estado: 'Disponible' | 'Ya no aparece' = 'Disponible') => ({ estado, confirmado_en_vivo });

test('la confirmación vale 3 días', () => {
  assert.equal(estaConfirmado(a('2027-01-01'), '2027-01-04'), true);
  assert.equal(estaConfirmado(a('2027-01-01'), '2027-01-05'), false);
  assert.equal(estaConfirmado(a(null), '2027-01-01'), false);
  assert.equal(estaConfirmado(a(undefined), '2027-01-01'), false);
});

test('un anuncio retirado nunca sale con ✅', () => {
  const t = textoConfirmacion(a('2027-01-01', 'Ya no aparece'), '2027-01-01');
  assert.ok(t.alerta && t.texto.startsWith('❌'));
  assert.ok(textoConfirmacion(a(null), '2027-01-01').alerta);
  assert.equal(textoConfirmacion(a('2027-01-01'), '2027-01-01').alerta, false);
});

test('la fecha es la de Colombia', () => assert.equal(hoyColombia(new Date('2027-01-02T03:00:00Z')), '2027-01-01'));

test('"Solo confirmados" quita arriendos sin confirmar y deja lo de compra', () => {
  const els = [
    { clave: 'a1', confirmado: true }, { clave: 'a2', confirmado: false }, { clave: 'p1', confirmado: null },
  ].map((x) => ({ titulo: '', detalle: '', zona: '', ...x })) as ElementoMapa[];
  const f = { ...FILTROS_VACIOS, soloConfirmados: true };
  assert.deepEqual(filtrar(els, f).map((e) => e.clave), ['a1', 'p1']);
  assert.equal(filtrosActivos(f), 1);
});

test('un arriendo nuevo sin confirmar avisa que lo está', () => {
  const base = { id: '1', barrio: 'San Jorge', tipo: 'apartamento', canon: 1e6, total_mes: 1e6, administracion: 'incluida', enlaces: [], estado: 'Disponible', decision: null, cambios: [], ultima_revision: '2026-12-10', visto_primera_vez: '2026-12-10' };
  const n = (c: string | null) => calcularNovedades('2026-12-09', { presupuesto: 2e6, barrios_preferidos: ['San Jorge'], arriendos: [{ ...base, confirmado_en_vivo: c }] } as unknown as ListadoArriendos, [], [])[0];
  assert.match(n(null).detalle, /sin confirmar/);
  assert.doesNotMatch(n(hoyColombia()).detalle, /sin confirmar/);
});
