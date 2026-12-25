/** Cuánto falta entre dos momentos (en milisegundos). */
export function calcularRestante(ahora, meta) {
  const total = Math.max(0, Math.ceil((meta - ahora) / 1000));
  return {
    dias: Math.floor(total / 86400),
    horas: Math.floor(total / 3600) % 24,
    minutos: Math.floor(total / 60) % 60,
    segundos: total % 60,
    terminado: total === 0,
  };
}

/** Avisa cada segundo cuánto falta y, una sola vez, cuando llega la hora. */
export function iniciarReloj(meta, alCambiar, alTerminar) {
  let espera;
  const avanzar = () => {
    const ahora = Date.now();
    const restante = calcularRestante(ahora, meta);
    alCambiar(restante);
    if (restante.terminado) return alTerminar();
    espera = setTimeout(avanzar, (meta - ahora) % 1000 || 1000);
  };
  avanzar();
  return () => clearTimeout(espera);
}
