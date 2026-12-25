// Matemática pura de la forma del árbol. `p` es la altura: 0 = base, 1 = punta.
import { ARBOL } from '../config/arbol.js';

const ANGULO_DORADO = Math.PI * (3 - Math.sqrt(5));

export const alturaEn = (p) => ARBOL.base + ARBOL.alto * p;

/** Radio del cono liso, sin faldas. */
export const radioLiso = (p) => ARBOL.radio * Math.pow(1 - p, 0.92) + 0.05;

/** Radio con faldas: cada piso es más ancho abajo que arriba. */
export function radioEn(p) {
  const tramo = (p * ARBOL.pisos) % 1;
  return radioLiso(p) * (1.1 - 0.24 * tramo);
}

/** Punto [x, y, z] de la guirnalda en espiral. */
export function puntoGuirnalda(p) {
  const a = 2 * Math.PI * ARBOL.vueltasGuirnalda * p;
  const r = radioLiso(p) + 0.23 - p * 0.12;
  return [r * Math.sin(a), alturaEn(p), r * Math.cos(a)];
}

/** Reparte `n` bolas por la superficie sin que se toquen. Si hay muchas, las achica. */
export function repartirBolas(n) {
  const ajuste = Math.min(1, Math.sqrt(40 / n));
  const tope = 1 - (1 - 0.86) ** 2;
  return Array.from({ length: n }, (_, i) => {
    const p = 0.045 + (1 - Math.sqrt(1 - ((i + 0.5) / n) * tope)) * 0.95;
    const a = i * ANGULO_DORADO;
    const r = radioEn(p) + 0.19;
    return {
      p,
      radio: (0.29 - 0.09 * p) * ajuste,
      posicion: [r * Math.sin(a), alturaEn(p), r * Math.cos(a)],
    };
  });
}

/** Azar repetible: el árbol sale igual en cada visita. */
export function crearAzar(semilla) {
  let s = semilla;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
