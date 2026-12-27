// Cumpleaños: personas con su fecha (completa o no) y cuándo avisar.
//
//   { id, name, role: "novia", day, month, year,   (los tres pueden ser null)
//     notes, notifyTime: "09:00", daysBefore: [0, 10] }   (0 = el mismo día)

import { escribir, getDb } from './db';

const CONSULTA = `
  SELECT id, name, role, day, month, year, notes, notify_time AS notifyTime,
    (SELECT GROUP_CONCAT(days_before) FROM people_reminders WHERE person_id = people.id) AS dias
  FROM people`;

function aPersona({ dias, ...persona }) {
  const daysBefore = dias ? String(dias).split(',').map(Number).sort((a, b) => a - b) : [];
  return { ...persona, daysBefore };
}

export async function getPeople() {
  const db = await getDb();
  return (await db.getAllAsync(`${CONSULTA} ORDER BY name`)).map(aPersona);
}

export async function getPerson(id) {
  const db = await getDb();
  const fila = await db.getFirstAsync(`${CONSULTA} WHERE id = ?`, [id]);
  return fila && aPersona(fila);
}

// Crea la persona o, si el id ya existe, la actualiza.
export function savePerson({ id, name, role, day, month, year, notes, notifyTime, daysBefore }) {
  return escribir(async (db) => {
    await db.runAsync(
      `INSERT INTO people (id, name, role, day, month, year, notes, notify_time, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (id) DO UPDATE SET
         name = excluded.name, role = excluded.role, day = excluded.day, month = excluded.month,
         year = excluded.year, notes = excluded.notes, notify_time = excluded.notify_time`,
      [id, name.trim(), role.trim(), day, month, year, notes.trim(), notifyTime, Date.now()]
    );
    await db.runAsync('DELETE FROM people_reminders WHERE person_id = ?', [id]);
    for (const dias of new Set(daysBefore)) {
      await db.runAsync('INSERT INTO people_reminders (person_id, days_before) VALUES (?, ?)', [id, dias]);
    }
  });
}

export function deletePerson(id) {
  return escribir((db) => db.runAsync('DELETE FROM people WHERE id = ?', [id]));
}
