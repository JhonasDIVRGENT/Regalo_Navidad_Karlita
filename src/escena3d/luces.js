// Guirnalda de luces en espiral y estrella de la punta.
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, ExtrudeGeometry, Group, Mesh, MeshStandardMaterial,
  Points, ShaderMaterial, Shape, Sprite, SpriteMaterial,
} from 'three';
import { ARBOL } from '../config/arbol.js';
import { crearTexturaHalo, uniformes } from './compartido.js';
import { alturaEn, crearAzar, puntoGuirnalda } from './forma.js';

export function crearGuirnalda(esferas) {
  const n = ARBOL.lucesGuirnalda;
  const azar = crearAzar(23);
  const posiciones = new Float32Array(n * 3);
  const datos = new Float32Array(n * 2);
  for (let i = 0; i < n; i++) {
    // la raíz reparte las luces parejas: abajo las vueltas son más largas
    const p = (1 - Math.sqrt(1 - i / n)) * 0.97;
    // No proyectar luces delante de las fotos. La distancia se mide en el espacio 3D.
    const punto = puntoGuirnalda(p);
    const tapaFoto = esferas.some(({ posicion, radio }) =>
      Math.hypot(...posicion.map((valor, eje) => valor - punto[eje])) < radio + 0.095);
    if (tapaFoto) {
      datos.set([2, 0], i * 2);
      continue;
    }
    posiciones.set(punto, i * 3);
    datos.set([p, azar()], i * 2);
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
      uniform float uTiempo, uPixel, uCrecimiento; attribute vec2 aDatos; varying float vLuz;
      void main() {
        float encendida = step(aDatos.x+0.001, uCrecimiento);
        float recien = encendida * (1.0 - smoothstep(0.0, 0.05, uCrecimiento - aDatos.x));
        float titila = 0.72 + 0.28 * sin(uTiempo * (1.5 + aDatos.y * 2.5) + aDatos.y * 40.0);
        vLuz = encendida * (titila + recien);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_PointSize = encendida * (0.39 + recien * 0.5) * uPixel / -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      varying float vLuz;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float centro = 1.0 - smoothstep(0.08, 0.17, d);
        float halo = pow(max(0.0, 1.0 - d), 2.6);
        gl_FragColor = vec4(mix(vec3(1.0, 0.52, 0.08), vec3(1.0, 0.88, 0.54), centro), (centro + halo * 0.72) * vLuz);
      }`,
  });
  const luces = new Points(geometria, material);
  luces.frustumCulled = false;
  return luces;
}

export function crearEstrella() {
  const forma = new Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.17 : 0.4;
    const a = (i * Math.PI) / 5;
    forma[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  forma.closePath();
  const geometria = new ExtrudeGeometry(forma, { depth: 0.05, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.07, bevelSegments: 2 });
  geometria.center();
  const cuerpo = new Mesh(geometria, new MeshStandardMaterial({
    color: '#ffc933', emissive: '#ff9d00', emissiveIntensity: 0.55, metalness: 0.35, roughness: 0.3,
  }));
  const halo = new Sprite(new SpriteMaterial({
    map: crearTexturaHalo(), blending: AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.75, toneMapped: false,
  }));
  halo.scale.setScalar(2.6);
  const estrella = new Group();
  estrella.add(halo, cuerpo);
  estrella.position.y = alturaEn(1) + 0.3;
  estrella.scale.setScalar(0);
  estrella.userData.halo = halo;
  return estrella;
}
