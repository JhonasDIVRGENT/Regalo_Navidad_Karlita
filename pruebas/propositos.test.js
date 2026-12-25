import test from 'node:test';
import assert from 'node:assert/strict';
import { crearPropositos } from '../src/servicios/propositos.js';

function cajaFalsa(inicial = {}) {
  const datos = { ...inicial };
  return { getItem: (k) => datos[k] ?? null, setItem: (k, v) => { datos[k] = v; }, datos };
}

test('lo escrito sigue ahí al volver a abrir', () => {
  const caja = cajaFalsa();
  const a = crearPropositos(caja);
  a.agregar('  Viajar juntos  ');
  a.alternar(a.todos()[0].id);
  const b = crearPropositos(caja);
  assert.equal(b.todos()[0].texto, 'Viajar juntos');
  assert.equal(b.todos()[0].cumplido, true);
  b.borrar(b.todos()[0].id);
  assert.deepEqual(crearPropositos(caja).todos(), []);
});

test('ignora textos vacíos y datos dañados', () => {
  assert.equal(crearPropositos(cajaFalsa()).agregar('   '), false);
  assert.deepEqual(crearPropositos(cajaFalsa({ 'navidad-karla:propositos': '{roto' })).todos(), []);
});

test('si el navegador no deja guardar, sigue funcionando y lo avisa', () => {
  const caja = { getItem: () => null, setItem: () => { throw new Error('bloqueado'); } };
  const p = crearPropositos(caja);
  p.agregar('Bailar más');
  assert.equal(p.todos().length, 1);
  assert.equal(p.seGuarda(), false);
});
