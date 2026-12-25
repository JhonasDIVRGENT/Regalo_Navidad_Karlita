// Tronco y ramas de pino. Cada ramita es la misma pieza dibujada miles de veces (instancias).
import {
  BufferAttribute, BufferGeometry, ConeGeometry, CylinderGeometry, DoubleSide, Group, InstancedBufferAttribute,
  InstancedMesh, Matrix4, Mesh, MeshStandardMaterial, Object3D, ShaderMaterial, Vector3,
} from 'three';
import { ARBOL } from '../config/arbol.js';
import { FIN_COLOR, GLSL_BROTE, color, uniformes } from './compartido.js';
import { alturaEn, crearAzar, radioEn } from './forma.js';

/** Una ramita que crece hacia +Y con agujas alrededor. */
function crearGeometriaRamita() {
  const azar = crearAzar(3);
  const vertices = [];
  const puntas = [];
  const AGUJAS = 20;
  for (let i = 0; i < AGUJAS; i++) {
    const t = i / (AGUJAS - 1);
    const a = i * 2.4 + azar();
    const direccion = new Vector3(Math.sin(a), 1.0 + t * 0.9, Math.cos(a)).normalize();
    const lado = new Vector3(Math.cos(a), 0, -Math.sin(a)).multiplyScalar(0.0125);
    const pie = new Vector3(0, t * 0.42, 0);
    const punta = pie.clone().addScaledVector(direccion, 0.2 + azar() * 0.08);
    for (const [v, luz] of [[pie.clone().sub(lado), t * 0.4], [pie.clone().add(lado), t * 0.4], [punta, 0.55 + t * 0.45]]) {
      vertices.push(v.x, v.y, v.z);
      puntas.push(luz);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new BufferAttribute(new Float32Array(vertices), 3));
  g.setAttribute('aPunta', new BufferAttribute(new Float32Array(puntas), 1));
  return g;
}

function crearRamas(cantidad) {
  const azar = crearAzar(11);
  const geometria = crearGeometriaRamita();
  const datos = new Float32Array(cantidad * 3);
  const material = new ShaderMaterial({
    side: DoubleSide,
    toneMapped: false,
    uniforms: {
      ...uniformes,
      uOscuro: { value: color('#04261c') },
      uVerde: { value: color('#1c7a4c') },
      uClaro: { value: color('#7fd49a') },
    },
    vertexShader: /* glsl */ `
      ${GLSL_BROTE}
      uniform float uTiempo, uCrecimiento;
      attribute float aPunta; attribute vec3 aDatos; // altura, azar, profundidad
      varying float vPunta, vLuz, vAzar;
      void main() {
        vec3 p = position * brote(uCrecimiento, aDatos.x);
        p.x += sin(uTiempo * 1.1 + aDatos.x * 9.0 + aDatos.y * 6.28) * 0.02 * p.y;
        vec4 local = instanceMatrix * vec4(p, 1.0);
        vec3 centro = instanceMatrix[3].xyz;
        vec3 n = normalize(normalMatrix * normalize(vec3(centro.x, 0.7, centro.z)));
        float luz = clamp(dot(n, normalize(vec3(0.45, 0.55, 0.75))), 0.0, 1.0);
        float falda = fract(aDatos.x * ${ARBOL.pisos.toFixed(1)});
        vLuz = (0.28 + 0.95 * luz) * mix(0.45, 1.0, aDatos.z) * mix(1.12, 0.7, falda);
        vPunta = aPunta; vAzar = aDatos.y;
        gl_Position = projectionMatrix * modelViewMatrix * local;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uOscuro, uVerde, uClaro; varying float vPunta, vLuz, vAzar;
      void main() {
        vec3 c = mix(uOscuro, uVerde, smoothstep(0.0, 0.75, vPunta));
        c = mix(c, uClaro, smoothstep(0.75, 1.0, vPunta) * 0.45);
        c = mix(c, vec3(0.78, 0.93, 0.95), step(0.86, vAzar) * smoothstep(0.55, 0.95, vPunta) * 0.65); // nieve
        gl_FragColor = vec4(c * vLuz, 1.0);
        ${FIN_COLOR}
      }`,
  });

  const ramas = new InstancedMesh(geometria, material, cantidad);
  const pieza = new Object3D();
  const arriba = new Vector3(0, 1, 0);
  const hacia = new Vector3();
  for (let i = 0; i < cantidad; i++) {
    const p = 1 - Math.sqrt(1 - azar() * 0.9995); // más ramitas abajo, donde hay más superficie
    const a = azar() * Math.PI * 2;
    const profundidad = Math.pow(azar(), 0.45);
    const r = Math.max(0, radioEn(p) * (0.5 + 0.5 * profundidad) - 0.26 * (1 - p));
    pieza.position.set(r * Math.sin(a), alturaEn(p), r * Math.cos(a));
    hacia.set(Math.sin(a) + (azar() - 0.5) * 0.7, -0.22 + p * p * 1.6 + (azar() - 0.5) * 0.6, Math.cos(a) + (azar() - 0.5) * 0.7).normalize();
    pieza.quaternion.setFromUnitVectors(arriba, hacia);
    pieza.scale.setScalar((0.75 + azar() * 0.5) * (1 - 0.45 * p));
    pieza.updateMatrix();
    ramas.setMatrixAt(i, pieza.matrix);
    datos.set([p, azar(), profundidad], i * 3);
  }
  geometria.setAttribute('aDatos', new InstancedBufferAttribute(datos, 3));
  ramas.frustumCulled = false;
  return ramas;
}

/** Cono oscuro interior: evita que se vea a través del árbol. */
function crearInterior() {
  const geometria = new ConeGeometry(ARBOL.radio * 0.74, ARBOL.alto * 0.95, 32, 1);
  geometria.applyMatrix4(new Matrix4().makeTranslation(0, ARBOL.base + ARBOL.alto * 0.475 + 0.05, 0));
  const material = new ShaderMaterial({
    side: DoubleSide,
    toneMapped: false,
    uniforms: { ...uniformes, uOscuro: { value: color('#03201a') } },
    vertexShader: /* glsl */ `
      varying float vAltura;
      void main() {
        vAltura = (position.y - ${ARBOL.base.toFixed(2)}) / ${ARBOL.alto.toFixed(2)};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uCrecimiento; uniform vec3 uOscuro; varying float vAltura;
      void main() {
        if (vAltura > uCrecimiento - 0.05) discard;
        gl_FragColor = vec4(uOscuro, 1.0);
        ${FIN_COLOR}
      }`,
  });
  return new Mesh(geometria, material);
}

function crearTronco() {
  const tronco = new Mesh(
    new CylinderGeometry(0.16, 0.24, 0.9, 12),
    new MeshStandardMaterial({ color: '#5a3420', roughness: 0.95 }),
  );
  tronco.position.y = 0.42;
  return tronco;
}

export function crearFollaje(cantidadRamitas) {
  const grupo = new Group();
  grupo.add(crearTronco(), crearInterior(), crearRamas(cantidadRamitas));
  return grupo;
}
