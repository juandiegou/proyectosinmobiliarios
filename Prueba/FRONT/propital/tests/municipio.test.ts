import { test } from 'node:test';
import assert from 'node:assert/strict';
import { barrioDe, contarMunicipios, lugarDe, municipioDe } from '@/utils/municipio';
import { enBarrioPreferido } from '@/services/novedades';
import type { Arriendo } from '@/services/arriendos';

const a = (barrio: string, municipio?: string) => ({ barrio, municipio }) as Arriendo;

test('municipio sale del campo, del prefijo o es Manizales', () => {
  assert.equal(municipioDe(a('Pinares', 'Pereira')), 'Pereira');
  assert.equal(municipioDe(a('villamaria - La Florida')), 'Villamaría');
  assert.equal(municipioDe(a('Palermo')), 'Manizales');
  assert.equal(municipioDe(a('Milán - Los Cedros')), 'Manizales');
});

test('el lugar muestra la ciudad solo fuera de Manizales', () => {
  assert.equal(lugarDe(a('Pereira - Pinares')), 'Pinares, Pereira');
  assert.equal(lugarDe(a('Pinares', 'Pereira')), 'Pinares, Pereira');
  assert.equal(lugarDe(a('Palermo', 'Manizales')), 'Palermo');
  assert.equal(barrioDe(a('Santa Rosa de Cabal - Centro')), 'Centro');
});

test('un barrio preferido sin ciudad es de Manizales', () => {
  assert.equal(enBarrioPreferido(a('San Jorge'), ['San Jorge']), true);
  assert.equal(enBarrioPreferido(a('San Jorge', 'Pereira'), ['San Jorge']), false);
  assert.equal(enBarrioPreferido(a('Pereira - San Jorge'), ['San Jorge']), false);
  assert.equal(enBarrioPreferido(a('Pinares', 'Pereira'), ['Pereira - Pinares']), true);
  assert.equal(enBarrioPreferido(a('Pinares', 'Armenia'), ['Pereira - Pinares']), false);
});

test('cuenta las ciudades con Manizales primero', () => {
  assert.deepEqual(contarMunicipios([a('X', 'Pereira'), a('Y', 'Pereira'), a('Z')]), [
    { municipio: 'Manizales', cantidad: 1 },
    { municipio: 'Pereira', cantidad: 2 },
  ]);
});
