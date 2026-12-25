import { icono } from '../ui/iconos.js';

export function prepararMusica(boton) {
  const pista = new Audio();
  pista.preload = 'none';
  pista.src = '/navidad.mp3';
  pista.loop = true;
  let preferencia = null;
  let enVideo = false;

  function actualizar() {
    const suena = !pista.paused;
    boton.replaceChildren(icono(suena ? 'on' : 'off'));
    boton.title = suena ? 'Silenciar música' : 'Activar música';
    boton.setAttribute('aria-label', boton.title);
  }
  function aplicar() {
    if (preferencia && !enVideo) pista.play().catch(actualizar);
    else pista.pause();
  }
  pista.onplay = pista.onpause = actualizar;
  boton.onclick = () => {
    preferencia = pista.paused;
    aplicar();
  };
  actualizar();
  return {
    comenzar() { preferencia ??= true; aplicar(); },
    video(activo) { enVideo = activo; aplicar(); },
  };
}
