import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularRestante } from '../src/servicios/tiempo.js';
import { momentoDeApertura } from '../src/servicios/modo.js';
import { AJUSTES } from '../src/config/ajustes.js';

const navidad = new Date(AJUSTES.fechaNavidad).getTime();

test('la Navidad empieza a medianoche en Perú (05:00 UTC)', () => {
  assert.equal(new Date(navidad).toISOString(), '2026-12-25T05:00:00.000Z');
});

test('calcula días, horas, minutos y segundos', () => {
  const ms = ((2 * 24 + 3) * 3600 + 4 * 60 + 5) * 1000;
  assert.deepEqual(calcularRestante(navidad - ms, navidad), { dias: 2, horas: 3, minutos: 4, segundos: 5, terminado: false });
});

test('no se abre ni medio segundo antes y sigue abierto después', () => {
  assert.equal(calcularRestante(navidad - 500, navidad).terminado, false);
  assert.equal(calcularRestante(navidad, navidad).terminado, true);
  assert.equal(calcularRestante(navidad + 9e9, navidad).terminado, true);
});

test('solo la clave exacta salta la espera', () => {
  assert.equal(momentoDeApertura('', AJUSTES, 1000), navidad);
  assert.equal(momentoDeApertura('?ver=otra', AJUSTES, 1000), navidad);
  assert.equal(momentoDeApertura('?ver=karlita', AJUSTES, 1000), 1000);
  assert.equal(momentoDeApertura('?ver=karlita-medianoche', AJUSTES, 1000), 11000);
});
