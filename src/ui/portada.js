import { buscar } from './iconos.js';
import { TEXTOS } from '../config/textos.js';
import { AJUSTES } from '../config/ajustes.js';
import { iniciarReloj } from '../servicios/tiempo.js';
import { momentoDeApertura } from '../servicios/modo.js';

function nevar() {
  const canvas = buscar('#cielo');
  const ctx = canvas.getContext('2d');
  const copos = Array.from({length:100}, () => ({
    x:Math.random(), y:Math.random(), r:.4+Math.random()*1.5,
  }));
  let fuegos = [];
  let inicio = 0;
  function dibujar(t) {
    if (canvas.parentElement.hidden) return;
    if (canvas.width !== innerWidth || canvas.height !== innerHeight) {
      canvas.width = innerWidth;
      canvas.height = innerHeight;
    }
    const {width:w,height:h} = canvas;
    ctx.clearRect(0,0,w,h);
    ctx.fillStyle = '#fff8';
    for (const {x,y,r} of copos) {
      ctx.beginPath();
      ctx.arc(x*w+8*Math.sin(t*.0007+y*80),(y*h+t*.017*r)%h,r,0,Math.PI*2);
      ctx.fill();
    }
    for (const f of fuegos) {
      const s = (t-inicio-f.delay)/1000;
      if (s<0 || s>1.7) continue;
      ctx.fillStyle = 'rgba(255,216,137,'+(1-s/1.7)+')';
      const d = f.v*(1-Math.exp(-2*s));
      ctx.beginPath();
      ctx.arc(f.x*w+d*Math.cos(f.a), f.y*h+d*Math.sin(f.a)+40*s*s, 1.5,0,Math.PI*2);
      ctx.fill();
    }
    requestAnimationFrame(dibujar);
  }
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!quieto) requestAnimationFrame(dibujar);
  return () => {
    if (quieto) return;
    inicio = performance.now();
    fuegos = [[.2,.22],[.75,.25],[.5,.18]].flatMap(([x,y],i) =>
      Array.from({length:95}, () => ({x,y,delay:500*i,a:Math.random()*Math.PI*2,v:40+Math.random()*125})));
    setTimeout(() => { fuegos = []; }, 3000);
  };
}

export function iniciarPortada(abrir, precargar) {
  const celebrar = nevar();
  const boton = buscar('#abrir');
  const meta = momentoDeApertura(location.search, AJUSTES, Date.now());
  document.title = 'Para '+TEXTOS.nombre+' · '+TEXTOS.temporada;
  buscar('#inicio span').textContent = TEXTOS.temporada;
  buscar('#nombre').textContent = TEXTOS.nombre;
  buscar('#espera').textContent = TEXTOS.cuenta.espera;
  buscar('#abrir span').textContent = TEXTOS.bienvenida.boton;
  boton.onclick = abrir;
  function saludo(textos) {
    buscar('#encabezado').textContent = textos.titulo;
    buscar('#introduccion').textContent = textos.mensaje;
  }
  saludo(TEXTOS.cuenta);
  let esperando = false;
  const unidades = ['dias','horas','minutos','segundos'];
  const reloj = buscar('#reloj');
  for (const unidad of unidades) {
    if (reloj.children.length) reloj.insertAdjacentHTML('beforeend','<b aria-hidden="true">:</b>');
    reloj.insertAdjacentHTML('beforeend','<div class="unidad"><strong></strong><small>'+ (unidad==='dias'?'días':unidad) +'</small></div>');
  }
  const cifras = reloj.querySelectorAll('strong');
  function avanzar(restante) {
    if (restante.terminado) return;
    esperando = true;
    buscar('#cuenta').hidden = false;
    reloj.children[0].hidden = reloj.children[1].hidden = !restante.dias;
    unidades.forEach((u,i) => { cifras[i].textContent = String(restante[u]).padStart(2,'0'); });
  }
  function mostrar() {
    buscar('#cuenta').hidden = true;
    saludo(TEXTOS.bienvenida);
    boton.hidden = false;
    if (esperando) celebrar();
    precargar();
  }
  // Al reactivar el teléfono, comprobar la hora aunque se hayan suspendido los temporizadores.
  const parar = iniciarReloj(meta, avanzar, mostrar);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && boton.hidden && Date.now() >= meta) { parar(); mostrar(); }
  });
}
