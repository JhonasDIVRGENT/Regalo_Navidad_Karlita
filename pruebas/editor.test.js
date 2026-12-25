import test from 'node:test';
import assert from 'node:assert/strict';
import { validarEdicion } from '../herramientas/editor-local.js';
import TEXTOS from '../src/config/textos.json' with { type: 'json' };
import { readFileSync } from 'node:fs';

const recuerdos = JSON.parse(readFileSync(new URL('../src/datos/recuerdos.json',import.meta.url)));

test('los mensajes y la carta se pueden editar sin cambiar su estructura', () => {
  const copia = structuredClone(TEXTOS);
  copia.dedicatoria.parrafos[0] = 'Mi nueva carta';
  assert.ok(validarEdicion(TEXTOS,copia));
  copia.frases[0] = '  ';
  assert.equal(validarEdicion(TEXTOS,copia),false);
});

test('el editor de recuerdos solo cambia los títulos y mensajes', () => {
  const copia = structuredClone(recuerdos);
  copia[0].titulo = 'Navidad';
  copia[0].mensaje = '';
  assert.ok(validarEdicion(recuerdos,copia,true));
  copia[0].id = 'otro-archivo';
  assert.equal(validarEdicion(recuerdos,copia,true),false);
  assert.equal(validarEdicion(recuerdos,[],true),false);
});
