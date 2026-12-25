// ASPECTO DEL ÁRBOL: medidas, colores y ritmo de la animación.
export const ARBOL = {
  alto: 6,
  base: 0.45, // altura donde empiezan las ramas
  radio: 2.1,
  pisos: 6, // "faldas" de ramas

  vueltasGuirnalda: 6.5,
  lucesGuirnalda: 400,

  bolasAdorno: 95,
  coloresAdorno: ['#c8102e', '#f2b632', '#e9f3f5', '#a3193d'],
  coloresAro: ['#ffd45e', '#ff5a6e', '#dff4fa'],

  // Más ramitas = más frondoso, pero más pesado para el celular.
  ramitas: { escritorio: 4200, movil: 2700 },
  copos: { escritorio: 900, movil: 480 },
  luzPorFrase: { escritorio: 5100, movil: 3250 },

  segundosPorFrase: 2.95,
};
