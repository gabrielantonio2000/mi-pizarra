// Libreta: notas que se quedan guardadas hasta que las borres.
//
// Una nota es: { id, title, body, updatedAt }   (updatedAt = fecha en milisegundos)

import { escribir, getDb } from './db';

const COLUMNAS = 'id, title, body, updated_at AS updatedAt';

// Todas las notas; la última que tocaste va primero.
export async function getNotes() {
  const db = await getDb();
  return db.getAllAsync(`SELECT ${COLUMNAS} FROM notes ORDER BY updated_at DESC, rowid DESC`);
}

// Una nota (o null si no existe).
export async function getNote(id) {
  const db = await getDb();
  return db.getFirstAsync(`SELECT ${COLUMNAS} FROM notes WHERE id = ?`, [id]);
}

// Guarda una nota: si el id no existe la crea, y si ya existe la actualiza.
export function saveNote({ id, title, body }) {
  const ahora = Date.now();
  return escribir((db) =>
    db.runAsync(
      `INSERT INTO notes (id, title, body, created_at, updated_at) VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         title = excluded.title, body = excluded.body, updated_at = excluded.updated_at`,
      [id, title.trim(), body, ahora, ahora]
    )
  );
}

export function deleteNote(id) {
  return escribir((db) => db.runAsync('DELETE FROM notes WHERE id = ?', [id]));
}
