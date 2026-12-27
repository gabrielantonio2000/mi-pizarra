// Tema visual de Mi Pizarra: todos los colores y la fuente en un solo lugar.
// Si quieres cambiar el look de la app, empieza por aquí.

export const colors = {
  wall: '#2b231d', // pared detrás del pizarrón (bordes de la pantalla)

  // Pizarrón
  board: '#2f4d3b', // verde pizarrón
  boardDark: '#243d2e', // verde más oscuro (fondo de la ventana de edición)

  // Marco de madera
  wood: '#7a4a24',
  woodDark: '#4f2d14',
  woodLight: '#a8703f',

  // Tiza
  chalk: '#f2efe4', // blanco tiza
  chalkSoft: 'rgba(242, 239, 228, 0.75)', // tiza suave (textos de apoyo que hay que leer)
  chalkDim: 'rgba(242, 239, 228, 0.5)', // tiza tenue (textos secundarios, bordes)
  chalkFaint: 'rgba(242, 239, 228, 0.15)', // casi borrada (fondos de botones)
  chalkYellow: '#f3df8a', // tiza amarilla (resaltar)
  chalkRed: '#f0a39b', // tiza roja (borrar)

  overlay: 'rgba(0, 0, 0, 0.6)', // fondo oscuro detrás de la ventana
};

export const fonts = {
  // Nombre con el que se registra la fuente en src/app/_layout.js
  chalk: 'PatrickHand_400Regular',
};
