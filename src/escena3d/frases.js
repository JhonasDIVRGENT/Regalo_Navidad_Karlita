// Frases de luz: miles de chispas escriben cada frase y luego vuelan a formar el árbol.
import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';
import { ARBOL } from '../config/arbol.js';
import { uniformes } from './compartido.js';
import { alturaEn, crearAzar, puntoGuirnalda, radioEn } from './forma.js';

/** Dibuja la frase en un lienzo oculto y devuelve puntos [x, y] sobre sus letras (ancho total = 1). */
function puntosDeFrase(frase, cantidad, letrasPorLinea, azar) {
  const lineas = [];
  for (const palabra of frase.split(' ')) {
    const ultima = lineas.at(-1);
    if (ultima && `${ultima} ${palabra}`.length <= letrasPorLinea) lineas[lineas.length - 1] = `${ultima} ${palabra}`;
    else lineas.push(palabra);
  }
  const lienzo = document.createElement('canvas');
  const ctx = lienzo.getContext('2d', { willReadFrequently: true });
  const TAM = 110;
  const fuente = `${TAM}px "Yeseva One", Georgia, serif`;
  ctx.font = fuente;
  const ancho = Math.ceil(Math.max(...lineas.map((l) => ctx.measureText(l).width))) + 20;
  const alto = Math.ceil(lineas.length * TAM * 1.15);
  lienzo.width = ancho;
  lienzo.height = alto;
  ctx.font = fuente;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lineas.forEach((l, i) => ctx.fillText(l, ancho / 2, TAM * 1.15 * (i + 0.5)));
  const pixeles = ctx.getImageData(0, 0, ancho, alto).data;
  const llenos = [];
  for (let y = 0; y < alto; y += 2) for (let x = 0; x < ancho; x += 2) if (pixeles[(y * ancho + x) * 4 + 3] > 130) llenos.push([x, y]);
  // Recorre las letras en orden con un pequeño azar: cubre parejo, sin huecos.
  const puntos = Array.from({ length: cantidad }, (_, i) => {
    const [x, y] = llenos[Math.floor(((i + azar()) / cantidad) * llenos.length)];
    return [(x + azar() * 2 - ancho / 2) / ancho, (alto / 2 - y - azar() * 2) / ancho];
  });
  return { puntos, ancho };
}

export function crearFrases(frases, porFrase, vista) {
  const azar = crearAzar(59);
  const total = frases.length * porFrase;
  const inicio = new Float32Array(total * 3);
  const texto = new Float32Array(total * 3);
  const arbol = new Float32Array(total * 3);
  const datos = new Float32Array(total * 2); // número de frase, azar
  const vertical = vista.ancho < vista.alto * 0.8;
  const hechas = frases.map((f) => puntosDeFrase(f, porFrase, vertical ? 13 : 26, azar));
  // Mismo tamaño de letra en todas: manda la frase más ancha.
  const masAncha = Math.max(...hechas.map((h) => h.ancho));
  const anchoUtil = Math.min(vista.ancho * 0.88, 8.5);

  hechas.forEach(({ puntos, ancho }, f) => {
    const escala = anchoUtil * (ancho / masAncha);
    puntos.forEach(([x, y], j) => {
      const i = f * porFrase + j;
      const a = azar() * Math.PI * 2;
      const lejos = 3 + azar() * 4;
      inicio.set([Math.sin(a) * lejos, 0.1 + azar() * 1.2, Math.cos(a) * lejos], i * 3);
      texto.set([x * escala, vista.alturaTexto + y * escala, vista.zTexto], i * 3);
      const p = Math.min(0.96, (f + azar()) / frases.length);
      if (azar() < 0.5) arbol.set(puntoGuirnalda(p), i * 3);
      else {
        const b = azar() * Math.PI * 2;
        const r = radioEn(p);
        arbol.set([Math.sin(b) * r, alturaEn(p), Math.cos(b) * r], i * 3);
      }
      datos.set([f, azar()], i * 2);
    });
  });

  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(inicio, 3));
  geometria.setAttribute('aTexto', new BufferAttribute(texto, 3));
  geometria.setAttribute('aArbol', new BufferAttribute(arbol, 3));
  geometria.setAttribute('aDatos', new BufferAttribute(datos, 2));
  const reloj = { value: 0 };
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    toneMapped: false,
    blending: AdditiveBlending,
    uniforms: { ...uniformes, uReloj: reloj },
    vertexShader: /* glsl */ `
      uniform float uReloj, uPixel, uTiempo;
      attribute vec3 aTexto, aArbol; attribute vec2 aDatos; varying float vLuz, vCalor;
      void main() {
        float t = uReloj - aDatos.x * ${ARBOL.segundosPorFrase.toFixed(2)};
        float escribe = smoothstep(0.0, 0.85, t - aDatos.y * 0.45);
        float vuela = smoothstep(0.0, 1.15, t - ${(ARBOL.segundosPorFrase - 0.75).toFixed(2)} - aDatos.y * 0.6);
        vec3 p = mix(position, aTexto, escribe);
        // al volar gira alrededor del tronco antes de posarse
        float giro = (1.0 - vuela) * vuela * 5.0;
        vec3 destino = aArbol;
        destino.xz = mat2(cos(giro), -sin(giro), sin(giro), cos(giro)) * destino.xz * (1.0 + giro * 0.35);
        p = mix(p, destino, vuela);
        float quieta = escribe * (1.0 - vuela);
        p.xy += quieta * 0.006 * vec2(sin(uTiempo * 3.0 + aDatos.y * 90.0), cos(uTiempo * 2.6 + aDatos.y * 70.0));
        float titila = 0.8 + 0.2 * sin(uTiempo * 5.0 + aDatos.y * 80.0);
        vLuz = smoothstep(0.0, 0.25, t) * titila * (1.0 - smoothstep(0.85, 1.0, vuela)) * mix(0.55, 1.0, escribe);
        vCalor = vuela;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = step(0.004, vLuz) * max(2.0, mix(0.042, 0.1, vuela) * uPixel / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLuz, vCalor;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        gl_FragColor = vec4(mix(vec3(1.0, 0.86, 0.5), vec3(1.0, 0.7, 0.2), vCalor), (1.0 - smoothstep(0.15, 1.0, d)) * vLuz);
      }`,
  });
  const chispas = new Points(geometria, material);
  chispas.frustumCulled = false;
  chispas.renderOrder = 10;
  return {
    chispas,
    reloj,
    soltar() { geometria.dispose(); material.dispose(); chispas.removeFromParent(); },
  };
}
