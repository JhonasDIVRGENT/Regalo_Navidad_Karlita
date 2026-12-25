// Cielo, suelo nevado y copos cayendo.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CircleGeometry, Group, Mesh, PlaneGeometry,
  Points, ShaderMaterial, Vector2,
} from 'three';
import { FIN_COLOR, color, uniformes } from './compartido.js';
import { crearAzar } from './forma.js';

export function crearCielo(paisaje) {
  const material = new ShaderMaterial({
    depthTest: false, depthWrite: false, toneMapped: false,
    uniforms: {
      ...uniformes,
      uPaisaje: { value: paisaje },
      uLienzo: { value: new Vector2(1, 1) },
    },
    vertexShader: 'void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }',
    fragmentShader: /* glsl */ `
      uniform vec2 uLienzo;
      uniform sampler2D uPaisaje;
      uniform float uCrecimiento;
      void main() {
        vec2 uv = gl_FragCoord.xy / uLienzo;
        float aspecto = uLienzo.x/uLienzo.y;
        vec2 foto = uv;
        foto.x = 0.5 + (uv.x - 0.5)*min(1.0, aspecto/1.6);
        foto.y = 0.5 + (uv.y - 0.5)*min(1.0, 2.0/aspecto);
        vec3 c = texture2D(uPaisaje, foto).rgb;
        float d = length((uv - vec2(0.5, 0.48))*vec2(aspecto, 0.7));
        c += vec3(.044,.024,.009)*(1.0-smoothstep(.0,.4,d))*uCrecimiento;
        c *= mix(0.22,1.0,smoothstep(0.,0.24,uv.y));
        gl_FragColor = vec4(c, 1.0);
        ${FIN_COLOR}
      }`,
  });
  const cielo = new Mesh(new PlaneGeometry(2, 2), material);
  cielo.frustumCulled = false;
  cielo.renderOrder = -10;
  return cielo;
}

export function crearSuelo() {
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    uniforms: { ...uniformes, uNieve: { value: color('#6284b0') }, uSombra: { value: color('#050c20') } },
    vertexShader: /* glsl */ `
      varying vec2 vP;
      void main() { vP = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uCrecimiento; uniform vec3 uNieve, uSombra; varying vec2 vP;
      void main() {
        float d = length(vP);
        float arbol = smoothstep(0.0, 0.25, uCrecimiento);
        float sombra = (1.0 - smoothstep(0.4, mix(0.9, 3.7, arbol), d)) * mix(0.5, 0.9, arbol);
        vec3 c = mix(uNieve, uSombra, sombra);
        // luz cálida de la guirnalda sobre la nieve
        c += vec3(0.29, 0.13, 0.018) * arbol * smoothstep(1.6, 2.6, d) * (1.0 - smoothstep(2.6, 5.0, d));
        c *= mix(1.0, 0.5, smoothstep(3.0, 9.0, d));
        gl_FragColor = vec4(c, (1.0 - smoothstep(1.0, 4.2, d)) * arbol);
        ${FIN_COLOR}
      }`,
  });
  const suelo = new Mesh(new CircleGeometry(10, 64), material);
  suelo.rotation.x = -Math.PI / 2;
  suelo.renderOrder = -5;
  return suelo;
}

export function crearNieve(cantidad) {
  const azar = crearAzar(7);
  const posiciones = new Float32Array(cantidad * 3);
  const datos = new Float32Array(cantidad * 2);
  for (let i = 0; i < cantidad; i++) {
    posiciones.set([(azar() - 0.5) * 22, azar() * 13, (azar() - 0.5) * 18], i * 3);
    datos.set([azar(), 0.5 + azar() * 0.9], i * 2);
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute('position', new BufferAttribute(posiciones, 3));
  geometria.setAttribute('aDatos', new BufferAttribute(datos, 2));
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    toneMapped: false,
    blending: AdditiveBlending,
    uniforms: uniformes,
    vertexShader: /* glsl */ `
      uniform float uTiempo, uPixel; attribute vec2 aDatos; varying float vLuz;
      void main() {
        vec3 p = position;
        p.y = mod(p.y - uTiempo * (0.25 + 0.35 * aDatos.y), 13.0) - 0.3;
        p.x += sin(uTiempo * 0.5 + aDatos.x * 40.0) * 0.35;
        p.z += cos(uTiempo * 0.4 + aDatos.x * 60.0) * 0.3;
        vec4 mv = viewMatrix * vec4(p, 1.0);
        vLuz = 0.35 + 0.5 * aDatos.x;
        gl_PointSize = clamp(0.055 * aDatos.y * uPixel / -mv.z, 1.0, 12.0);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLuz;
      void main() {
        float d = length(gl_PointCoord - 0.5);
        gl_FragColor = vec4(vec3(0.85, 0.95, 1.0), (1.0 - smoothstep(0.1, 0.5, d)) * vLuz);
      }`,
  });
  const nieve = new Points(geometria, material);
  nieve.frustumCulled = false;
  const grupo = new Group();
  grupo.add(nieve);
  return grupo;
}
