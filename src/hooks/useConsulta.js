// Lee algo de la base y lo mantiene al día.
//
//   const notas = useConsulta(getNotes, []);
//
// Vuelve a leer cuando cambian las "deps" y también después de CUALQUIER cambio guardado
// (en esta pantalla, en otra o en el widget). Así ninguna pantalla muestra datos viejos.
//
// Un "hook" es una función que empieza con "use" y agrupa estado y efectos para
// reutilizarlos en varias pantallas.

import { useEffect, useState } from 'react';
import { Alert } from 'react-native';

import { alCambiar } from '../storage/db';

let avisoMostrado = false; // un solo aviso, aunque fallen varias lecturas

export function useConsulta(leer, deps, inicial = []) {
  const [datos, setDatos] = useState(inicial);

  useEffect(() => {
    let cancelado = false;
    let turno = 0; // si dos lecturas se cruzan, solo vale la última

    async function cargar() {
      const mio = ++turno;
      try {
        const nuevos = await leer();
        if (!cancelado && mio === turno) setDatos(nuevos);
      } catch (error) {
        // Mejor avisar que mostrar una lista vacía: parecería que se borró todo.
        console.warn('No se pudieron leer los datos', error);
        if (!cancelado && !avisoMostrado) {
          avisoMostrado = true;
          Alert.alert(
            'No se pudieron leer tus datos',
            'No desinstales la app: siguen en el teléfono. Ciérrala y vuelve a abrirla.'
          );
        }
      }
    }

    cargar();
    const dejarDeEscuchar = alCambiar(cargar);
    return () => {
      cancelado = true;
      dejarDeEscuchar();
    };
    // "leer" se define de nuevo en cada dibujo; lo que importa son sus deps.
  }, deps);

  return datos;
}
