import recuerdos from './recuerdos.json';
import atlas from './atlas.json';
import { AJUSTES } from '../config/ajustes.js';
import { TEXTOS } from '../config/textos.js';
import { intercalar } from './intercalar.js';

const conArchivos = recuerdos
  .filter((r) => r.id in atlas.celdas)
  .map((r) => ({
    ...r,
    celda: atlas.celdas[r.id],
    imagen: `/recuerdos/${r.id}.webp`,
    video: r.tipo === 'video' ? `/recuerdos/${r.id}.mp4` : null,
  }));

const vacias = Array.from({ length: AJUSTES.bolasVacias }, (_, i) => ({
  id: `vacia-${i + 1}`,
  tipo: 'vacia',
  celda: -1,
  ...TEXTOS.bolaVacia,
  mensaje: TEXTOS.futuro[i % TEXTOS.futuro.length] || TEXTOS.bolaVacia.mensaje,
}));

/** Todas las bolas del árbol, de abajo hacia arriba: recuerdos con vacías repartidas. */
export const RECUERDOS = intercalar(conArchivos, vacias);
export const ATLAS = { ...atlas, url: '/recuerdos/atlas.webp' };

