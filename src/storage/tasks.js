// Pendientes: leer, agregar, cambiar, mover y borrar.
//
// Los datos están en la base SQLite (ver db.js), en las tablas "tasks" y "reminders".
// Hacia afuera, un pendiente es un objeto sencillo:
//
//   { id: "k3x9a", text: "Darle de comer al perro", done: false, reminderTime: "18:00" }
//
// (reminderTime solo aparece si tiene recordatorio.)
//
// dateKey es el día ("2026-12-10"), o null para la lista "Sin fecha".
// Por eso las consultas usan "date IS ?": en SQL, "= NULL" nunca es verdadero.
//
// La app y el widget usan estas mismas funciones, así siempre ven los mismos datos.
//
// Los "?" de las consultas se rellenan con los valores de la lista. Nunca pegamos el
// texto del usuario dentro del SQL: así un apóstrofo no rompe nada.

import { getDayStatus } from '../utils/dates';
import { nuevoId } from '../utils/ids';
import { escribir, getDb } from './db';

// Los días pasados son de solo lectura: si alguien intenta cambiarlos, avisamos.
function asegurarEditable(dateKey) {
  if (dateKey !== null && getDayStatus(dateKey) === 'past') {
    throw new Error(`El día ${dateKey} ya pasó y es de solo lectura.`);
  }
}

// ---------- Consultas internas ----------

const COLUMNAS = `id, text, done,
  (SELECT MIN(time) FROM reminders WHERE task_id = tasks.id) AS reminder_time`;

// Fila de la base -> pendiente como lo usa la app
function aPendiente({ id, text, done, reminder_time: reminderTime }) {
  const task = { id, text, done: done === 1 };
  if (reminderTime) task.reminderTime = reminderTime;
  return task;
}

async function leerDia(db, dateKey) {
  const filas = await db.getAllAsync(
    `SELECT ${COLUMNAS}
     FROM tasks
     WHERE date IS ?
     ORDER BY position`,
    [dateKey]
  );
  return filas.map(aPendiente);
}

// Posición para agregar algo al final de la lista de un día
async function siguientePosicion(db, dateKey) {
  const { siguiente } = await db.getFirstAsync(
    'SELECT COALESCE(MAX(position), 0) + 1 AS siguiente FROM tasks WHERE date IS ?',
    [dateKey]
  );
  return siguiente;
}

// Hace un cambio en un día editable y devuelve la lista actualizada de ese día.
async function modificarDia(dateKey, cambio) {
  asegurarEditable(dateKey);
  return escribir(async (db) => {
    await cambio(db);
    return leerDia(db, dateKey);
  });
}

// ---------- Funciones que usa la app ----------

// Lista de pendientes de un día (puede estar vacía).
export async function getTasks(dateKey) {
  return leerDia(await getDb(), dateKey);
}

// TODOS los pendientes, con su día en "date". Los usan la búsqueda y los recordatorios.
// Primero los que no tienen fecha y luego del día más nuevo al más viejo.
export async function getAllTasks() {
  const db = await getDb();
  const filas = await db.getAllAsync(
    `SELECT ${COLUMNAS}, date FROM tasks ORDER BY date IS NOT NULL, date DESC, position`
  );
  return filas.map((fila) => ({ ...aPendiente(fila), date: fila.date }));
}

// Busca un pendiente en un día (o null).
export async function findTask(dateKey, id) {
  const lista = await getTasks(dateKey);
  return lista.find((t) => t.id === id) ?? null;
}

// Agrega un pendiente al final de la lista del día.
export async function addTask(dateKey, text) {
  const limpio = text.trim();
  if (!limpio) return getTasks(dateKey); // ignoramos textos vacíos
  return modificarDia(dateKey, async (db) => {
    await db.runAsync(
      'INSERT INTO tasks (id, date, text, position, created_at) VALUES (?, ?, ?, ?, ?)',
      [nuevoId(), dateKey, limpio, await siguientePosicion(db, dateKey), Date.now()]
    );
  });
}

// Cambia varias cosas de un pendiente a la vez, por ejemplo { text, reminderTime }.
// reminderTime: "HH:MM" para poner recordatorio, o null para quitarlo.
export async function updateTask(dateKey, id, cambios) {
  return modificarDia(dateKey, async (db) => {
    const existe = await db.getFirstAsync('SELECT id FROM tasks WHERE id = ? AND date IS ?', [
      id,
      dateKey,
    ]);
    if (!existe) return;

    const limpio = cambios.text?.trim();
    if (limpio) {
      await db.runAsync('UPDATE tasks SET text = ? WHERE id = ?', [limpio, id]);
    }
    if ('reminderTime' in cambios) {
      await db.runAsync('DELETE FROM reminders WHERE task_id = ?', [id]);
      if (cambios.reminderTime) {
        await db.runAsync('INSERT INTO reminders (task_id, time) VALUES (?, ?)', [
          id,
          cambios.reminderTime,
        ]);
      }
    }
  });
}

// Mueve un pendiente de un día a otro (queda al final de la lista del día nuevo).
// Sus avisos lo siguen solos, porque están unidos al pendiente y no al día.
// Si pasa a "Sin fecha" (toKey null) los pierde: sin día no se sabe cuándo avisar.
export async function moveTask(fromKey, id, toKey) {
  if (fromKey === toKey) return;
  asegurarEditable(fromKey);
  asegurarEditable(toKey);
  await escribir(async (db) => {
    await db.runAsync('UPDATE tasks SET date = ?, position = ? WHERE id = ? AND date IS ?', [
      toKey,
      await siguientePosicion(db, toKey),
      id,
      fromKey,
    ]);
    if (toKey === null) await db.runAsync('DELETE FROM reminders WHERE task_id = ?', [id]);
  });
}

// Marca o desmarca un pendiente como hecho.
export async function toggleTask(dateKey, id) {
  return modificarDia(dateKey, (db) =>
    db.runAsync('UPDATE tasks SET done = 1 - done WHERE id = ? AND date IS ?', [id, dateKey])
  );
}

// Borra un pendiente (y sus avisos, por el CASCADE).
export async function deleteTask(dateKey, id) {
  return modificarDia(dateKey, (db) =>
    db.runAsync('DELETE FROM tasks WHERE id = ? AND date IS ?', [id, dateKey])
  );
}
