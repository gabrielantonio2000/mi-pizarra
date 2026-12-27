// Traduce los enlaces que llegan desde fuera de la app a una de nuestras pantallas.
//
// El ＋ del widget abre "mipizarra://nuevo": lo llevamos a Días con el teclado abierto.
// El número (la hora actual) hace que cada toque cuente como nuevo.

import { NEW_TASK_URI } from '../widget/PizarraWidget';

export function redirectSystemPath({ path }) {
  return path.startsWith(NEW_TASK_URI) ? `/?nuevo=${Date.now()}` : path;
}
