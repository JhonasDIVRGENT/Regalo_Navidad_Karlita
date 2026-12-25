// Bolas de recuerdos (foto dentro del cristal), bolas vacías (corazón) y bolas de adorno.
import {
  Color, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh, MeshStandardMaterial, Object3D,
  ShaderMaterial, SphereGeometry, Vector2,
} from 'three';
import { ARBOL } from '../config/arbol.js';
import { FIN_COLOR, GLSL_BROTE, uniformes } from './compartido.js';
import { alturaEn, crearAzar, radioEn, repartirBolas } from './forma.js';

/** Bolas que se pueden tocar. Todas comparten una sola imagen (el atlas), por eso cargan rápido. */
function crearBolasRecuerdo(recuerdos, sitios, atlas, textura) {
  const n = recuerdos.length;
  const geometria = new SphereGeometry(1, 32, 20);
  const datos = new Float32Array(n * 3); // altura, celda del atlas, número de bola
  const aros = new Float32Array(n * 3);
  const material = new ShaderMaterial({
    toneMapped: false,
    uniforms: {
      ...uniformes,
      uAtlas: { value: textura },
      uCuadricula: { value: new Vector2(atlas.columnas, atlas.filas) },
      uResaltada: { value: -1 },
    },
    vertexShader: /* glsl */ `
      ${GLSL_BROTE}
      uniform float uCrecimiento, uTiempo, uResaltada;
      attribute vec3 aDatos; attribute vec3 aAro;
      varying vec3 vNormalV, vHaciaOjo, vAro; varying float vCelda, vResalte;
      void main() {
        vResalte = 1.0 - step(0.5, abs(aDatos.z - uResaltada));
        vec3 p = position * brote(uCrecimiento, aDatos.x) * (1.0 + 0.18 * vResalte);
        vec4 mv = modelViewMatrix * instanceMatrix * vec4(p, 1.0);
        vNormalV = normalMatrix * mat3(instanceMatrix) * normal;
        vHaciaOjo = -(modelViewMatrix * vec4(instanceMatrix[3].xyz, 1.0)).xyz;
        vAro = aAro; vCelda = aDatos.y;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uAtlas; uniform vec2 uCuadricula; uniform float uTiempo;
      varying vec3 vNormalV, vHaciaOjo, vAro; varying float vCelda, vResalte;

      float corazon(vec2 p) {
        p.y -= 0.08; p.x = abs(p.x);
        float a = atan(p.x, p.y) / 3.141593;
        float r = length(p);
        float h = a;
        float d = (13.0 * h - 22.0 * h * h + 10.0 * h * h * h) / (6.0 - 5.0 * h);
        return r - d * 0.62;
      }

      void main() {
        vec3 n = normalize(vNormalV);
        vec3 ojo = normalize(vHaciaOjo);
        vec3 ejeX = normalize(cross(vec3(0.0, 1.0, 0.0), ojo));
        vec3 ejeY = cross(ojo, ejeX);
        vec2 disco = vec2(dot(n, ejeX), dot(n, ejeY)); // la foto siempre mira a la cámara
        float r = length(disco);
        float borde = fwidth(r) * 1.2;

        vec3 dentro;
        if (vCelda > -0.5) {
          vec2 q = clamp(disco / 0.86 * 0.5 + 0.5, 0.03, 0.97);
          float celda = floor(vCelda + 0.5);
          vec2 casilla = vec2(mod(celda, uCuadricula.x), floor(celda / uCuadricula.x));
          vec2 uv = vec2((casilla.x + q.x) / uCuadricula.x, 1.0 - (casilla.y + 1.0 - q.y) / uCuadricula.y);
          dentro = texture2D(uAtlas, uv).rgb * (1.08 - 0.3 * r * r);
        } else {
          dentro = mix(vec3(0.10, 0.30, 0.36), vec3(0.015, 0.07, 0.10), smoothstep(-0.6, 0.8, disco.y + r * 0.4));
          float latido = 0.92 + 0.08 * sin(uTiempo * 2.4);
          float c = corazon(disco / latido);
          dentro += vec3(1.0, 0.70, 0.22) * ((1.0 - smoothstep(0.0, 0.045, abs(c))) + 0.35 * (1.0 - smoothstep(0.0, 0.22, abs(c))));
        }

        float luz = 0.55 + 0.6 * clamp(dot(n, normalize(vec3(0.4, 0.7, 0.6))), 0.0, 1.0);
        vec3 aro = mix(vAro, vec3(1.0), vResalte * 0.5) * luz;
        vec3 c = mix(dentro, aro, smoothstep(0.86 - borde, 0.86 + borde, r));
        vec3 h = normalize(normalize(vec3(-0.45, 0.75, 0.6)) + ojo);
        c += vec3(1.0, 0.97, 0.9) * pow(max(dot(n, h), 0.0), 90.0) * 0.8;
        c += vec3(1.0, 0.8, 0.4) * vResalte * 0.08;
        gl_FragColor = vec4(c, 1.0);
        ${FIN_COLOR}
      }`,
  });

  const bolas = new InstancedMesh(geometria, material, n);
  const pieza = new Object3D();
  sitios.forEach(({ p, radio, posicion }, i) => {
    pieza.position.set(...posicion);
    pieza.scale.setScalar(radio);
    pieza.updateMatrix();
    bolas.setMatrixAt(i, pieza.matrix);
    datos.set([p, recuerdos[i].celda, i], i * 3);
    new Color(ARBOL.coloresAro[i % ARBOL.coloresAro.length]).toArray(aros, i * 3);
  });
  geometria.setAttribute('aDatos', new InstancedBufferAttribute(datos, 3));
  geometria.setAttribute('aAro', new InstancedBufferAttribute(aros, 3));
  bolas.frustumCulled = false;
  return bolas;
}

/** Hace que un material normal de Three.js también aparezca con rebote según la altura. */
function agregarBrote(material) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uCrecimiento = uniformes.uCrecimiento;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', `#include <common>\n${GLSL_BROTE}\nuniform float uCrecimiento; attribute float aAltura;`)
      .replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed *= brote(uCrecimiento, aAltura);');
  };
  return material;
}

function crearAdornos(sitiosRecuerdo) {
  const azar = crearAzar(41);
  const sitios = [];
  for (let intento = 0; sitios.length < ARBOL.bolasAdorno && intento < 4000; intento++) {
    const p = 0.02 + (1 - Math.sqrt(1 - azar() * 0.97)) * 0.95;
    const a = azar() * Math.PI * 2;
    const r = radioEn(p) + 0.11;
    const radio = 0.075 + azar() * 0.05;
    const posicion = [r * Math.sin(a), alturaEn(p), r * Math.cos(a)];
    const libre = [...sitiosRecuerdo, ...sitios].every(
      (s) => Math.hypot(...s.posicion.map((v, k) => v - posicion[k])) > s.radio + radio + 0.05,
    );
    if (libre) sitios.push({ p, radio, posicion });
  }
  const geometria = new SphereGeometry(1, 20, 14);
  const material = agregarBrote(new MeshStandardMaterial({ metalness: 0.55, roughness: 0.22 }));
  const bolas = new InstancedMesh(geometria, material, sitios.length);
  const pieza = new Object3D();
  sitios.forEach((s, i) => {
    pieza.position.set(...s.posicion);
    pieza.scale.setScalar(s.radio);
    pieza.updateMatrix();
    bolas.setMatrixAt(i, pieza.matrix);
    bolas.setColorAt(i, new Color(ARBOL.coloresAdorno[i % ARBOL.coloresAdorno.length]));
  });
  geometria.setAttribute('aAltura', new InstancedBufferAttribute(Float32Array.from(sitios, (s) => s.p), 1));
  bolas.frustumCulled = false;
  return { bolas, sitios };
}

/** Casquillo dorado sobre cada bola. */
function crearCasquillos(sitios) {
  const geometria = new CylinderGeometry(0.2, 0.24, 0.26, 12);
  const material = agregarBrote(new MeshStandardMaterial({ color: '#e0b040', metalness: 0.8, roughness: 0.3 }));
  const casquillos = new InstancedMesh(geometria, material, sitios.length);
  const pieza = new Object3D();
  sitios.forEach((s, i) => {
    pieza.position.set(s.posicion[0], s.posicion[1] + s.radio * 1.06, s.posicion[2]);
    pieza.scale.setScalar(s.radio);
    pieza.updateMatrix();
    casquillos.setMatrixAt(i, pieza.matrix);
  });
  geometria.setAttribute('aAltura', new InstancedBufferAttribute(Float32Array.from(sitios, (s) => s.p), 1));
  casquillos.frustumCulled = false;
  return casquillos;
}

export function crearBolas(recuerdos, atlas, textura) {
  const sitios = repartirBolas(recuerdos.length);
  const tocables = crearBolasRecuerdo(recuerdos, sitios, atlas, textura);
  const adornos = crearAdornos(sitios);
  const grupo = new Group();
  grupo.add(tocables, adornos.bolas, crearCasquillos([...sitios, ...adornos.sitios]));
  return {
    grupo,
    sitios,
    resaltar: (i) => { tocables.material.uniforms.uResaltada.value = i; },
  };
}
