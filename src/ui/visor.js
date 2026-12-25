import { RECUERDOS } from '../datos/index.js';
import { TEXTOS } from '../config/textos.js';
import { crearPropositos } from '../servicios/propositos.js';
import { buscar, icono } from './iconos.js';

function elemento(tipo, texto = '', clase = '') {
  const nodo = document.createElement(tipo);
  nodo.textContent = texto;
  nodo.className = clase;
  return nodo;
}
function boton(nombre, simbolo, accion, clase = 'circulo') {
  const b = elemento('button','',clase);
  b.append(icono(simbolo));
  b.setAttribute('aria-label',nombre);
  b.onclick = accion;
  return b;
}

export function crearVisor(musica, alCambiar) {
  const dialogo = buscar('dialog');
  const contenido = buscar('#contenido');
  const fotos = RECUERDOS.filter(r => r.tipo !== 'vacia');
  const vistos = new Set();
  const deseosGuardados = crearPropositos({
    getItem: k => localStorage.getItem(k),
    setItem: (k,v) => localStorage.setItem(k,v),
  });
  let posicion = -1;
  let desdeAlbum = false;
  let video = null;

  function limpiar() {
    if (video) {
      video.onpause = video.onplay = null;
      video.pause();
      video.removeAttribute('src');
      video.load();
      video = null;
      musica.video(false);
    }
    contenido.replaceChildren();
    posicion = -1;
  }
  function cerrar() {
    if (desdeAlbum) album();
    else dialogo.close();
  }
  dialogo.oncancel = e => { e.preventDefault(); cerrar(); };
  buscar('#cerrar').onclick = cerrar;
  dialogo.onclick = e => {
    if (e.target !== dialogo) return;
    const r = dialogo.getBoundingClientRect();
    if (e.clientX<r.left || e.clientY<r.top || e.clientX>r.right || e.clientY>r.bottom) cerrar();
  };
  dialogo.onclose = () => { limpiar(); alCambiar(false); };

  function mostrar(clase,titulo) {
    limpiar();
    dialogo.className = clase;
    const h = elemento('h2',titulo);
    h.id = 'titulo';
    contenido.append(h);
    if (!dialogo.open) {
      dialogo.showModal();
      alCambiar(true);
    }
    dialogo.scrollTop = 0;
    buscar('#cerrar').focus({preventScroll:true});
    return h;
  }

  function carta() {
    const { titulo, parrafos, firma } = TEXTOS.dedicatoria;
    mostrar('carta',titulo);
    contenido.prepend(icono('mail'));
    for (const p of parrafos) contenido.append(elemento('p',p));
    contenido.append(elemento('div',firma,'firma'));
  }
  function secreto() {
    mostrar('carta',TEXTOS.secreto.titulo);
    contenido.prepend(icono('sparks'));
    contenido.append(elemento('p',TEXTOS.secreto.mensaje));
  }
  function verSecreto() {
    const b = boton('Ver sorpresa','sparks',secreto,'vidrio');
    b.append('Una sorpresa más');
    contenido.append(b);
  }
  function navegar(paso) { recuerdo(fotos[(posicion+paso+fotos.length)%fotos.length]); }
  dialogo.onkeydown = e => {
    if (posicion<0 || e.target.tagName === 'VIDEO') return;
    if (e.key === 'ArrowLeft') navegar(-1);
    if (e.key === 'ArrowRight') navegar(1);
  };
  let inicio;
  dialogo.addEventListener('touchstart', e => { inicio = e.touches.length===1 ? e.touches[0] : null; });
  dialogo.addEventListener('touchend', e => {
    if (!inicio || posicion<0 || e.target.tagName === 'VIDEO') return;
    const dx = e.changedTouches[0].clientX-inicio.clientX;
    const dy = e.changedTouches[0].clientY-inicio.clientY;
    if (Math.abs(dx)>55 && Math.abs(dx)>Math.abs(dy)*1.5) navegar(dx<0?1:-1);
    inicio = null;
  });

  function recuerdo(r) {
    if (r.tipo==='vacia') {
      mostrar('carta',r.titulo);
      contenido.prepend(icono('heart'));
      contenido.append(elemento('p',r.mensaje));
      const b = boton('Escribir un deseo','plus',deseos,'vidrio');
      b.append('Escribir un deseo');
      contenido.append(b);
      return;
    }
    const titulo = mostrar(r.lectura ? 'recuerdo lectura' : 'recuerdo',r.titulo);
    posicion = fotos.indexOf(r);
    vistos.add(r.id);
    const marco = elemento('div','','marco');
    if (r.video) {
      video = elemento('video');
      video.controls = video.playsInline = true;
      video.poster = r.imagen;
      video.preload = 'metadata';
      video.src = r.video;
      video.onplay = () => musica.video(true);
      video.onpause = () => musica.video(false);
      marco.append(video);
    } else {
      const foto = new Image();
      foto.alt = r.titulo;
      foto.src = r.imagen;
      marco.append(foto);
    }
    titulo.before(marco);
    contenido.append(elemento('p',r.mensaje));
    const pie = elemento('div','','pasos');
    pie.append(boton('Anterior','left',()=>navegar(-1)),elemento('span',(posicion+1)+' / '+fotos.length),boton('Siguiente','right',()=>navegar(1)));
    contenido.append(pie);
    if (vistos.size===fotos.length) verSecreto();
  }

  function album() {
    desdeAlbum = false;
    mostrar('album',TEXTOS.album.titulo);
    const lista = elemento('div','','miniaturas');
    for (const r of fotos) {
      const b = elemento('button');
      b.onclick = () => { desdeAlbum = true; recuerdo(r); };
      const img = new Image();
      img.alt = r.titulo;
      img.loading = 'lazy';
      img.src = r.imagen;
      b.append(img);
      if (r.video) b.append(icono('play'));
      lista.append(b);
    }
    contenido.append(elemento('p',vistos.size+' de '+fotos.length+' recuerdos abiertos'),lista);
    if (vistos.size===fotos.length) verSecreto();
  }

  function deseos() {
    const t = TEXTOS.propositos;
    mostrar('deseos',t.titulo);
    contenido.prepend(icono('heart'));
    const form = elemento('form');
    const entrada = elemento('input');
    entrada.setAttribute('aria-label', t.etiqueta);
    entrada.placeholder = t.ejemplo;
    entrada.maxLength = 180;
    entrada.required = true;
    form.append(entrada,boton(t.boton,'plus',null,'circulo'));
    const lista = elemento('ul');
    const nota = elemento('small');
    contenido.append(form,lista,nota);
    function pintar() {
      lista.replaceChildren();
      const actuales = deseosGuardados.todos();
      if (!actuales.length) lista.append(elemento('li',t.vacio));
      for (const d of actuales) {
        const fila = elemento('li');
        const check = elemento('input');
        check.type = 'checkbox';
        check.checked = d.cumplido;
        check.setAttribute('aria-label','Cumplido');
        check.onchange = () => { deseosGuardados.alternar(d.id); pintar(); };
        fila.append(check,elemento('span',d.texto),boton('Borrar deseo','trash',()=>{
          deseosGuardados.borrar(d.id);
          pintar();
        }));
        lista.append(fila);
      }
      nota.textContent = deseosGuardados.seGuarda()?t.nota:t.sinEspacio;
    }
    form.onsubmit = e => {
      e.preventDefault();
      if (deseosGuardados.agregar(entrada.value)) {
        entrada.value = '';
        pintar();
      }
    };
    pintar();
  }
  return {recuerdo,carta,album,deseos};
}
