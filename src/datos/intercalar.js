/** Reparte `pocos` de forma pareja dentro de `muchos`, sin cambiar el orden de ninguno. */
export function intercalar(muchos, pocos) {
  const total = muchos.length + pocos.length;
  const resultado = [];
  let usados = 0;
  for (let i = 0; i < total; i++) {
    const tocan = Math.floor(((i + 0.5) * pocos.length) / total + 0.5);
    const faltanMuchos = i - usados >= muchos.length;
    if (usados < pocos.length && (usados < tocan || faltanMuchos)) resultado.push(pocos[usados++]);
    else resultado.push(muchos[i - usados]);
  }
  return resultado;
}
