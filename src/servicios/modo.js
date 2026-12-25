/** Decide a qué hora se abre el regalo según el enlace de vista previa. */
export function momentoDeApertura(busqueda, ajustes, ahora) {
  const ver = new URLSearchParams(busqueda).get('ver');
  if (ver === ajustes.claveSecreta) return ahora;
  if (ver === `${ajustes.claveSecreta}-medianoche`) return ahora + 10_000;
  return new Date(ajustes.fechaNavidad).getTime();
}
