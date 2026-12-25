import { buscar, icono } from './iconos.js';
import { RECUERDOS } from '../datos/index.js';

export function prepararConstelacion(abrir, alCambiar) {
  const caja = buscar('#constelacion');
  const boton = buscar('#dispersar');
  const fotos = RECUERDOS.filter(r => r.tipo !== 'vacia');
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const tarjetas = fotos.map((r,i) => {
    const tarjeta = document.createElement('button');
    const foto = new Image();
    foto.alt = r.titulo;
    foto.loading = 'lazy';
    foto.src = r.imagen;
    tarjeta.append(foto);
    tarjeta.onclick = () => abrir(r);
    tarjeta.style.rotate = (Math.sin(i*47)*10)+'deg';
    caja.append(tarjeta);
    return tarjeta;
  });

  function distribuir(animar) {
    const ancho = caja.clientWidth;
    const alto = caja.clientHeight;
    const horizontal = alto<550 && ancho>alto;
    const util = Math.max(130,alto - (horizontal ? 86 : 210));
    const espacio = ancho - (horizontal ? 92 : 0);
    const columnas = Math.max(1,Math.ceil(Math.sqrt(tarjetas.length*espacio/util)));
    const filas = Math.ceil(tarjetas.length/columnas);
    const dx = espacio*.94 / columnas;
    const dy = util / filas;
    const lado = Math.min(dx,dy)*.82;
    tarjetas.forEach((t,i) => {
      const fila = Math.floor(i/columnas);
      const n = Math.min(columnas,tarjetas.length-fila*columnas);
      const x = dx*(i%columnas - (n-1)/2 + Math.cos(i*5)*.065);
      const y = dy*(fila - (filas-1)/2 + Math.sin(i*8)*.06);
      t.style.width = lado+'px';
      t.style.left = (espacio/2+x-lado/2)+'px';
      t.style.top = (78+util/2+y-lado/2-4)+'px';
      if (quieto || !animar) return;
      t.animate([
        {transform:'translate('+(-x)+'px,'+(-y)+'px) scale(.05)', opacity:0},
        {transform:'translate(0,0) scale(1)',opacity:1},
      ], {duration:720,delay:i*14,fill:'backwards',easing:'cubic-bezier(.16,.82,.25,1)'});
      t.animate([{translate:'0 -3px'},{translate:'0 4px'}],
        {duration:1800+i*43,iterations:Infinity,direction:'alternate',easing:'ease-in-out'});
    });
  }
  addEventListener('resize', () => { if (!caja.hidden) distribuir(false); });
  return async function cambiar() {
    const activar = caja.hidden;
    boton.disabled = true;
    if (activar) {
      caja.hidden = false;
      distribuir(true);
    } else {
      if (!quieto) await caja.animate([{opacity:1,transform:'scale(1)'},{opacity:0,transform:'scale(.15)'}],450).finished;
      caja.hidden = true;
      caja.getAnimations({subtree:true}).forEach(a => a.cancel());
    }
    boton.querySelector('svg').replaceWith(icono(activar?'tree':'orbit'));
    boton.querySelector('span').textContent = activar?'Árbol':'Dispersar';
    boton.disabled = false;
    alCambiar(activar);
  };
}
