import { buscar, instalarIconos } from './ui/iconos.js';
import { iniciarPortada } from './ui/portada.js';
import { prepararMusica } from './servicios/musica.js';
import { crearVisor } from './ui/visor.js';
import { prepararConstelacion } from './ui/constelacion.js';
import { TEXTOS } from './config/textos.js';
import { RECUERDOS, ATLAS } from './datos/index.js';

instalarIconos();
const musica = prepararMusica(buscar('#sonido'));
const lienzo = buscar('#escena');
const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
let escena, carga;
let disperso = false;
let enVentana = false;
function pausar() { escena?.pausar(enVentana || disperso || document.hidden); }
document.addEventListener('visibilitychange', pausar);
const visor = crearVisor(musica, abierto => { enVentana = abierto; pausar(); });
const cambiarVista = prepararConstelacion(visor.recuerdo, activo => {
  disperso = activo;
  pausar();
  buscar('#ayuda').textContent = activo ? 'Toca una foto para abrirla.' : TEXTOS.ayuda;
});

function precargar() {
  carga ??= import('./escena3d/index.js').then(({ crearEscena }) => crearEscena({
    lienzo, recuerdos:RECUERDOS, atlas:ATLAS,
    alTocar: id => id === 'estrella' ? visor.carta() : visor.recuerdo(RECUERDOS[id]),
  })).then(valor => {
    valor.pausar(true);
    return valor;
  }).catch(error => { console.error(error); return null; });
  return carga;
}

function explorar() {
  buscar('#animacion').hidden = true;
  buscar('#explorar').hidden = false;
  buscar('#inicio').disabled = false;
  buscar('#ayuda').textContent = TEXTOS.ayuda;
  if (!escena) {
    cambiarVista();
    buscar('#dispersar').hidden = true;
  }
}

async function abrir() {
  musica.comenzar();
  buscar('#abrir').disabled = true;
  buscar('#estado').textContent = 'Encendiendo las luces…';
  escena = await precargar();
  buscar('#portada').hidden = true;
  if (!escena) return explorar();
  lienzo.hidden = false;
  pausar();
  if (quieto) escena.completar();
  else {
    buscar('#animacion').hidden = false;
    buscar('#saltar').onclick = () => escena.completar();
    try {
      await escena.animar(TEXTOS.frases, frase => { buscar('#frase').textContent = frase; });
    } catch (error) {
      console.error(error);
      escena.completar();
    }
  }
  explorar();
}

buscar('#inicio').onclick = () => location.reload();
buscar('#album').onclick = visor.album;
buscar('#carta').onclick = visor.carta;
buscar('#deseos').onclick = visor.deseos;
buscar('#dispersar').onclick = cambiarVista;
iniciarPortada(abrir, precargar);
