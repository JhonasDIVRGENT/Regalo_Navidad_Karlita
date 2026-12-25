// Averigua qué bola (o estrella) tocó la persona. Busca la más cercana al dedo: así es fácil acertar en el celular.
import { Vector3 } from 'three';

export const ESTRELLA = 'estrella';

export function detectarToques({ lienzo, camara, arbol, sitios, estrella, alTocar, alPasar }) {
  const punto = new Vector3();
  const afuera = new Vector3();
  const haciaCamara = new Vector3();

  function enPantalla(vector, caja) {
    vector.project(camara);
    return [((vector.x + 1) / 2) * caja.width + caja.left, ((1 - vector.y) / 2) * caja.height + caja.top];
  }

  function buscar(x, y, margen) {
    const caja = lienzo.getBoundingClientRect();
    const pixelesPorUnidad = (distancia) => caja.height / 2 / Math.tan((camara.fov * Math.PI) / 360) / distancia;
    let mejor = null;
    let mejorDistancia = Infinity;
    const probar = (id, radio) => {
      const alcance = Math.max(radio * pixelesPorUnidad(camara.position.distanceTo(punto)) * 1.1, margen);
      const [px, py] = enPantalla(punto, caja);
      const d = Math.hypot(px - x, py - y);
      if (d < alcance && d < mejorDistancia) [mejor, mejorDistancia] = [id, d];
    };
    sitios.forEach(({ posicion, radio }, i) => {
      punto.set(...posicion).applyMatrix4(arbol.matrixWorld);
      afuera.set(punto.x, 0, punto.z).normalize();
      haciaCamara.copy(camara.position).sub(punto).setY(0).normalize();
      if (afuera.dot(haciaCamara) > 0) probar(i, radio); // las de atrás no cuentan
    });
    estrella.getWorldPosition(punto);
    probar(ESTRELLA, 0.45);
    return mejor;
  }

  let abajo = null;
  lienzo.addEventListener('pointerdown', (e) => {
    abajo = e.isPrimary ? { x: e.clientX, y: e.clientY, hora: e.timeStamp } : null;
  });
  lienzo.addEventListener('pointerup', (e) => {
    if (!abajo) return;
    const quieto = Math.hypot(e.clientX - abajo.x, e.clientY - abajo.y) < 9 && e.timeStamp - abajo.hora < 600;
    abajo = null;
    if (!quieto) return;
    const id = buscar(e.clientX, e.clientY, e.pointerType === 'mouse' ? 12 : 24);
    if (id !== null) alTocar(id);
  });
  lienzo.addEventListener('pointercancel', () => { abajo = null; });
  lienzo.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || abajo) return;
    alPasar(buscar(e.clientX, e.clientY, 10));
  });
  lienzo.addEventListener('pointerleave', () => alPasar(null));
}
