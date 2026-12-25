// Director de la escena: junta las piezas, mueve la cámara y dirige la animación.
import {
  ACESFilmicToneMapping, DirectionalLight, Group, HemisphereLight, PMREMGenerator, PerspectiveCamera, Scene,
  SRGBColorSpace, TextureLoader, Timer, Vector2, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import gsap from 'gsap';
import { ARBOL } from '../config/arbol.js';
import { crearCielo, crearNieve, crearSuelo } from './ambiente.js';
import { crearBolas } from './bolas.js';
import { uniformes } from './compartido.js';
import { crearFollaje } from './follaje.js';
import { crearFrases } from './frases.js';
import { crearEstrella, crearGuirnalda } from './luces.js';
import { detectarToques } from './toques.js';

const COMPLETO = 1.1;
const CAMPO = 32;

export async function crearEscena({ lienzo, recuerdos, atlas, alTocar, alMover }) {
  const equipo = matchMedia('(pointer: coarse)').matches || innerWidth < 760 ? 'movil' : 'escritorio';
  const pintor = new WebGLRenderer({ canvas: lienzo, antialias: true, powerPreference: 'high-performance' });
  pintor.toneMapping = ACESFilmicToneMapping;

  const escena = new Scene();
  const camara = new PerspectiveCamera(CAMPO, 1, 0.1, 80);
  const generador = new PMREMGenerator(pintor);
  escena.environment = generador.fromScene(new RoomEnvironment(), 0.04).texture;
  generador.dispose();

  const loader = new TextureLoader();
  const [textura, paisaje] = await Promise.all([loader.loadAsync(atlas.url),loader.loadAsync('/valle.webp')]);
  paisaje.colorSpace = SRGBColorSpace;
  textura.colorSpace = SRGBColorSpace;

  const cielo = crearCielo(paisaje);
  const luzPrincipal = new DirectionalLight('#fff1d6', 1.6);
  luzPrincipal.position.set(4, 7, 8);
  escena.add(cielo, crearSuelo(), crearNieve(ARBOL.copos[equipo]), luzPrincipal, new HemisphereLight('#bfeaf2', '#0b3b33', 0.7));

  const arbol = new Group();
  const estrella = crearEstrella();
  const bolas = crearBolas(recuerdos, atlas, textura);
  const follaje = crearFollaje(ARBOL.ramitas[equipo]);
  arbol.add(follaje, crearGuirnalda(bolas.sitios), bolas.grupo, estrella);
  escena.add(arbol);

  const control = new OrbitControls(camara, lienzo);
  Object.assign(control, {
    enabled: false, enablePan: false, enableDamping: true, dampingFactor: 0.06, rotateSpeed: 0.7,
    minPolarAngle: 0.95, maxPolarAngle: 1.5, autoRotateSpeed: 0.55,
  });
  control.addEventListener('start', () => alMover?.());

  // ---------- encuadre ----------
  const lienzoPx = new Vector2();
  let distancia = 14;
  function encuadrar() {
    const ancho = innerWidth;
    const alto = innerHeight;
    pintor.setPixelRatio(Math.min(devicePixelRatio, equipo === 'movil' ? 1.75 : 2));
    pintor.setSize(ancho, alto, false);
    pintor.getDrawingBufferSize(lienzoPx);
    cielo.material.uniforms.uLienzo.value.copy(lienzoPx);
    camara.aspect = ancho / alto;
    camara.updateProjectionMatrix();
    const tangente = Math.tan((CAMPO * Math.PI) / 360);
    uniformes.uPixel.value = lienzoPx.y / 2 / tangente;
    const anterior = distancia;
    distancia = Math.max((innerHeight < 550 ? 4.45 : 5.08) / tangente, 2.95 / (tangente * camara.aspect)) + 0.6;
    control.target.set(0, 3.05, 0);
    control.minDistance = distancia * 0.45;
    control.maxDistance = distancia * 1.15;
    if (control.enabled) camara.position.sub(control.target).multiplyScalar(distancia / anterior).add(control.target);
    else ponerCamaraDeFrente();
  }
  function ponerCamaraDeFrente() {
    camara.position.set(0, 3.05 + distancia * 0.13, distancia * 0.99);
    camara.lookAt(control.target);
  }
  encuadrar();
  addEventListener('resize', encuadrar);

  /** Espacio visible a la altura donde se escriben las frases. */
  function medirVista() {
    const zTexto = 2.8;
    const tangente = Math.tan((CAMPO * Math.PI) / 360);
    const alto = 2 * tangente * (distancia - zTexto);
    return { alto, ancho: alto * camara.aspect, zTexto, alturaTexto: 3.9 };
  }

  // ---------- bucle ----------
  const cronometro = new Timer();
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pausada = false;
  pintor.setAnimationLoop((hora) => {
    cronometro.update(hora);
    if (pausada) return;
    const paso = Math.min(cronometro.getDelta(), 0.05);
    if (!quieto) uniformes.uTiempo.value += paso;
    follaje.visible = uniformes.uCrecimiento.value > 0;
    if (control.enabled) control.update(paso);
    estrella.rotation.y = Math.sin(uniformes.uTiempo.value * 0.6) * 0.35 + Math.atan2(camara.position.x,camara.position.z);
    estrella.userData.halo.material.opacity = 0.6 + 0.15 * Math.sin(uniformes.uTiempo.value * 2);
    pintor.render(escena, camara);
  });

  // ---------- interacción ----------
  detectarToques({
    lienzo, camara, arbol, sitios: bolas.sitios, estrella,
    alTocar: (id) => control.enabled && alTocar(id),
    alPasar: (id) => {
      const activo = control.enabled && id !== null;
      lienzo.style.cursor = activo ? 'pointer' : '';
      bolas.resaltar(activo && typeof id === 'number' ? id : -1);
    },
  });

  // ---------- animación ----------
  let guion = null;
  let frasesActivas = null;

  function terminar() {
    guion?.kill();
    guion = null;
    frasesActivas?.soltar();
    frasesActivas = null;
    gsap.killTweensOf([uniformes.uCrecimiento, estrella.scale]);
    uniformes.uCrecimiento.value = COMPLETO;
    estrella.scale.setScalar(1);
    control.enabled = true;
    control.autoRotate = !quieto;
  }

  return {
    /** Cuenta la historia completa. La promesa termina cuando el árbol está listo (o si se salta). */
    async animar(frases, alMostrarFrase) {
      control.enabled = false;
      control.autoRotate = false;
      ponerCamaraDeFrente();
      uniformes.uCrecimiento.value = 0;
      estrella.scale.setScalar(0);
      await document.fonts.load('110px "Yeseva One"', frases.join(' '));
      if (control.enabled) return;
      frasesActivas = crearFrases(frases, ARBOL.luzPorFrase[equipo], medirVista());
      escena.add(frasesActivas.chispas);

      const S = ARBOL.segundosPorFrase;
      const fin = frases.length * S + 1.3;
      await new Promise((listo) => {
        guion = gsap.timeline({ onComplete: listo });
        guion.eventCallback('onInterrupt', listo);
        guion.to(frasesActivas.reloj, { value: fin, duration: fin, ease: 'none' }, 0);
        frases.forEach((frase, i) => {
          guion.call(() => alMostrarFrase?.(frase), null, i * S);
          guion.to(uniformes.uCrecimiento, {
            value: (COMPLETO * (i + 1)) / frases.length, duration: 1.7, ease: 'power1.inOut',
          }, (i + 1) * S - 0.4);
        });
        guion.to(estrella.scale, { x: 1, y: 1, z: 1, duration: 1.4, ease: 'elastic.out(1, 0.45)' }, fin - 0.1);
      });
      terminar();
    },
    /** Muestra el árbol terminado, sin animación. También sirve para saltarla. */
    completar: terminar,
    pausar(valor) { pausada = valor; },
  };
}
