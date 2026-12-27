// Traspaso de los pendientes de las versiones 1.0 y 1.1 a la base de datos.
//
// Antes todo se guardaba en AsyncStorage, bajo una sola clave:
//   { "2026-12-10": [ { id, text, done, reminderTime? } ], ... }
//
// Se ejecuta UNA vez, al crear la base. Los datos antiguos NO se borran:
// quedan como respaldo.

import AsyncStorage from '@react-native-async-storage/async-storage';

const CLAVE_ANTIGUA = 'mi-pizarra:tasks';

export async function importarPendientesAntiguos(db) {
  const texto = await AsyncStorage.getItem(CLAVE_ANTIGUA);
  if (!texto) return; // instalación nueva: no hay nada que traspasar

  let dias;
  try {
    dias = JSON.parse(texto);
  } catch (error) {
    console.warn('Los pendientes antiguos no se pudieron leer', error);
    return;
  }

  const idsUsados = new Set();
  const ahora = Date.now();

  for (const [dateKey, lista] of Object.entries(dias)) {
    for (const [indice, task] of lista.entries()) {
      // Conservamos el id: las notificaciones ya programadas lo usan.
      const id = idsUsados.has(task.id) ? `${task.id}-${dateKey}-${indice}` : task.id;
      idsUsados.add(id);

      await db.runAsync(
        'INSERT INTO tasks (id, date, text, done, position, created_at) VALUES (?, ?, ?, ?, ?, ?)',
        [id, dateKey, task.text, task.done ? 1 : 0, indice + 1, ahora]
      );
      if (task.reminderTime) {
        await db.runAsync('INSERT INTO reminders (task_id, time) VALUES (?, ?)', [
          id,
          task.reminderTime,
        ]);
      }
    }
  }
}
