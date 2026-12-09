import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearIcs } from '@/utils/calendario';
import { presupuestoTotal, textoDistancia } from '@/utils/presupuesto';
import type { Arriendo } from '@/services/arriendos';
import type { Preferencias } from '@/hooks/use-preferencias';

test('el evento de visita queda en hora de Colombia (UTC−5) con aviso una hora antes', () => {
  const ics = crearIcs({ titulo: 'Visita: apto, San Jorge', fechaHora: '2026-12-12 10:30', lugar: 'San Jorge; Manizales' }, new Date('2026-12-09T00:00:00Z'));
  assert.match(ics, /DTSTART:20261212T153000Z/);
  assert.match(ics, /DTEND:20261212T163000Z/);
  assert.match(ics, /TRIGGER:-PT1H/);
  assert.match(ics, /SUMMARY:Visita: apto\\, San Jorge/);
  assert.match(ics, /LOCATION:San Jorge\; Manizales/);
  assert.ok(ics.includes('\r\n'));
});

test('cruce de medianoche al pasar a UTC', () => {
  assert.match(crearIcs({ titulo: 'x', fechaHora: '2026-12-31 21:00' }), /DTSTART:20270101T020000Z/);
});

const prefs: Preferencias = { lugar: { nombre: 'Oficina', latitude: 5.06, longitude: -75.5 }, ingresoMensual: 4e6, serviciosMes: 200000, transporteMes: 100000, ahorros: null, ultimaRevision: null };

test('presupuesto total suma gastos y calcula % del ingreso', () => {
  const a = { total_mes: 1.5e6 } as Arriendo;
  const p = presupuestoTotal(a, prefs)!;
  assert.equal(p.total, 1.8e6);
  assert.equal(p.pct, 45);
  assert.equal(presupuestoTotal({ total_mes: null } as Arriendo, prefs), null);
});

test('distancia solo si hay lugar y punto', () => {
  assert.match(textoDistancia([5.07, -75.51], true, prefs)!, /km de Oficina en línea recta \(punto aproximado\)/);
  assert.equal(textoDistancia(null, false, prefs), null);
  assert.equal(textoDistancia([5.07, -75.51], false, { ...prefs, lugar: null }), null);
});
