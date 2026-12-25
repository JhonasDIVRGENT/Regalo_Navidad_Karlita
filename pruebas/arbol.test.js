import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { repartirBolas } from '../src/escena3d/forma.js';
import { intercalar } from '../src/datos/intercalar.js';

const leer = (r) => JSON.parse(readFileSync(new URL(r, import.meta.url)));
const carpeta = new URL('../public/recuerdos/', import.meta.url);

test('ninguna bola se encima con otra (35, 60 y 100 bolas)', () => {
  for (const n of [35, 60, 100]) {
    const bolas = repartirBolas(n);
    for (let i = 0; i < n; i++) for (let j = 0; j < i; j++) {
      const d = Math.hypot(...bolas[i].posicion.map((v, k) => v - bolas[j].posicion[k]));
      assert.ok(d > bolas[i].radio + bolas[j].radio, `${n} bolas: chocan ${i} y ${j} (${d.toFixed(2)})`);
    }
  }
});

test('intercalar no pierde ni repite recuerdos', () => {
  for (const [a, b] of [[27, 8], [1, 8], [0, 3], [5, 0]]) {
    const muchos = Array.from({ length: a }, (_, i) => `m${i}`);
    const pocos = Array.from({ length: b }, (_, i) => `p${i}`);
    const r = intercalar(muchos, pocos);
    assert.deepEqual(r.filter((x) => x?.startsWith('m')), muchos);
    assert.deepEqual(r.filter((x) => x?.startsWith('p')), pocos);
    assert.equal(r.length, a + b);
  }
});

test('cada recuerdo tiene sus archivos, su celda y su título', () => {
  const recuerdos = leer('../src/datos/recuerdos.json');
  const { celdas } = leer('../src/datos/atlas.json');
  for (const r of recuerdos) {
    assert.ok(existsSync(new URL(`${r.id}.webp`, carpeta)), r.id);
    if (r.tipo === 'video') assert.ok(existsSync(new URL(`${r.id}.mp4`, carpeta)), r.id);
    assert.ok(r.id in celdas && r.titulo, r.id);
  }
});

test('las cartas privadas no están publicadas', () => {
  assert.deepEqual(readdirSync(carpeta).filter((a) => /6356|6357/.test(a)), []);
});
