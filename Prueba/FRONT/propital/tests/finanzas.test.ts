import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cuotaFija, saldoTras, compararOpciones, distanciaKm, tasaMensual, aNumero } from '@/utils/finanzas';
import { canonLeasing } from '@/data/leasing';

const cerca = (a: number, b: number, tol = 1) => assert.ok(Math.abs(a - b) <= tol, `${a} vs ${b}`);

const base = {
  arriendoMes: 1.5e6, incrementoArriendoPct: 0, precioVivienda: 200e6, cuotaInicial: 40e6, gastosCierre: 5e6,
  tasaCreditoEA: 12, tasaLeasingEA: 12, opcionCompraPct: 10, plazoAnios: 20, valorizacionPct: 0,
  rentabilidadPct: 0, tarifaMarginalPct: 0, uvt: 52374,
};

test('cuota fija coincide con la fórmula estándar', () => {
  const i = Math.pow(1.12, 1 / 12) - 1;
  cerca(cuotaFija(100e6, 12, 240), (100e6 * i) / (1 - Math.pow(1 + i, -240)));
  cerca(tasaMensual(12) * 100, 0.9489, 0.001);
  cerca(cuotaFija(120e6, 0, 120), 1e6);
});

test('con opción de compra el saldo final es la opción y el canon es menor', () => {
  const c = cuotaFija(100e6, 12, 240, 10e6);
  cerca(saldoTras(100e6, 12, c, 240), 10e6, 0.01);
  assert.ok(c < cuotaFija(100e6, 12, 240));
  // el simulador de leasing usa la misma fórmula
  cerca(canonLeasing(100e6, 12, 240, 10), c, 0.01);
});

test('comparación: arriendo, crédito y leasing a 20 y 21 años', () => {
  const r = compararOpciones(base, 20);
  cerca(r.arriendo.costoNeto, 1.5e6 * 240);
  cerca(r.credito.costoNeto, cuotaFija(160e6, 12, 240) * 240 - 160e6 + 5e6, 5);
  cerca(r.credito.patrimonio, 200e6, 5);
  cerca(r.leasing.patrimonio, 200e6 - 16e6, 5);
  const r21 = compararOpciones(base, 21);
  cerca(r21.leasing.patrimonio, 200e6, 5);
  cerca(r21.leasing.pagado - r.leasing.pagado, 16e6, 5);
});

test('beneficio tributario limitado a 1.200 UVT al año', () => {
  const r = compararOpciones({ ...base, precioVivienda: 2000e6, cuotaInicial: 0, tarifaMarginalPct: 33 }, 1);
  cerca(r.credito.beneficioTributario, 1200 * 52374 * 0.33);
  const sinUvt = compararOpciones({ ...base, tarifaMarginalPct: 33, uvt: null }, 1);
  assert.equal(sinUvt.credito.beneficioTributario, 0);
});

test('rendimiento de los ahorros e incremento del arriendo', () => {
  cerca(compararOpciones({ ...base, rentabilidadPct: 10 }, 5).arriendo.rendimiento, 45e6 * (Math.pow(1.1, 5) - 1));
  cerca(compararOpciones({ ...base, incrementoArriendoPct: 5 }, 2).arriendo.pagado, 1.5e6 * 12 + 1.5e6 * 1.05 * 12);
});

test('distancia y lectura de montos', () => {
  const d = distanciaKm([5.0689, -75.5174], [4.711, -74.0721]);
  assert.ok(d > 155 && d < 175, `Manizales–Bogotá ${d}`);
  assert.equal(aNumero('$ 1.500.000'), 1500000);
  assert.equal(aNumero('sin número'), 0);
});
