// Valores y trozos de shader que usan todas las piezas de la escena.
import { CanvasTexture, Color, SRGBColorSpace } from 'three';

/** Un solo juego de valores: al cambiarlo aquí, cambia en todas las piezas. */
export const uniformes = {
  uTiempo: { value: 0 },
  uCrecimiento: { value: 0 }, // 0 = sin árbol, 1.1 = árbol completo
  uPixel: { value: 1 }, // convierte tamaños del mundo en pixeles
};

/** brote(): hace aparecer algo con rebote cuando el crecimiento llega a su altura. */
export const GLSL_BROTE = /* glsl */ `
  float brote(float crecimiento, float altura) {
    float x = clamp((crecimiento - altura) / 0.09, 0.0, 1.0);
    if (x <= 0.0) return 0.0;
    float y = x - 1.0;
    return 1.0 + 2.70158 * y * y * y + 1.70158 * y * y;
  }
`;

export const FIN_COLOR = /* glsl */ `
  #include <colorspace_fragment>
`;

export const color = (hex) => new Color(hex);

/** Halo redondo y suave para luces. */
export function crearTexturaHalo() {
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = 128;
  const ctx = lienzo.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  g.addColorStop(0, 'rgba(255,236,170,1)');
  g.addColorStop(0.18, 'rgba(255,205,80,.55)');
  g.addColorStop(0.5, 'rgba(255,170,40,.12)');
  g.addColorStop(1, 'rgba(255,150,20,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const textura = new CanvasTexture(lienzo);
  textura.colorSpace = SRGBColorSpace;
  return textura;
}
