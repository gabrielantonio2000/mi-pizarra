// Copia de seguridad: pasa todos los datos a un objeto (que se guarda como JSON) y al revés.
//
// Importar SOLO AGREGA lo que falta: nunca borra ni cambia lo que ya está en el teléfono.
// Así se puede importar la misma copia dos veces sin duplicar nada.

import { errorDeFecha } from '../utils/cumple';
import { escribir, getDb } from './db';

const FORMATO = 1; // súbelo si cambia la forma del archivo

// Tabla -> sus columnas, y qué valores se aceptan al importar.
const texto = (v) => typeof v === 'string';
const entero = (v) => Number.isInteger(v);
const oNull = (revisa) => (v) => v === null || revisa(v);
const fecha = (v) => texto(v) && /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(v);
const hora = (v) => texto(v) && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

const TABLAS = {
  tasks: {
    id: texto, date: oNull(fecha), text: texto, done: (v) => v === 0 || v === 1,
    position: entero, created_at: entero,
  },
  notes: { id: texto, title: texto, body: texto, created_at: entero, updated_at: entero },
  people: {
    id: texto, name: texto, role: texto, day: oNull(entero),
    month: oNull((v) => entero(v) && v >= 1 && v <= 12), year: oNull(entero),
    notes: texto, notify_time: hora, created_at: entero,
  },
};
// Tablas que dependen de otra: [tabla, columna que apunta al dueño, dueño, columnas]
const HIJAS = [
  ['reminders', 'task_id', 'tasks', { task_id: texto, time: hora }],
  ['people_reminders', 'person_id', 'people', {
    person_id: texto, days_before: (v) => entero(v) && v >= 0 && v <= 365,
  }],
];

export async function exportar() {
  const db = await getDb();
  const copia = { app: 'recordatorios', formato: FORMATO, creada: new Date().toISOString() };
  for (const [tabla, columnas] of [...Object.entries(TABLAS), ...HIJAS.map((h) => [h[0], h[3]])]) {
    copia[tabla] = await db.getAllAsync(`SELECT ${Object.keys(columnas).join(', ')} FROM ${tabla}`);
  }
  return copia;
}

function valida(fila, columnas) {
  return !!fila && Object.entries(columnas).every(([nombre, revisa]) => revisa(fila[nombre]));
}

function insertar(db, tabla, columnas, fila) {
  const nombres = Object.keys(columnas);
  return db.runAsync(
    `INSERT OR IGNORE INTO ${tabla} (${nombres.join(', ')}) VALUES (${nombres.map(() => '?').join(', ')})`,
    nombres.map((n) => fila[n])
  );
}

// Recibe el texto del archivo. Devuelve cuántos elementos agregó de cada tipo.
export async function importar(contenido) {
  let copia;
  try {
    copia = JSON.parse(contenido);
  } catch {
    throw new Error('Ese archivo no es una copia de Recordatorios.');
  }
  const listas = [...Object.keys(TABLAS), ...HIJAS.map((h) => h[0])];
  if (copia?.app !== 'recordatorios' || !listas.every((t) => Array.isArray(copia[t]))) {
    throw new Error('Ese archivo no es una copia de Recordatorios.');
  }
  if (copia.formato > FORMATO) {
    throw new Error('Esa copia es de una versión más nueva. Actualiza la app y vuelve a intentarlo.');
  }

  return escribir(async (db) => {
    const agregados = {};
    for (const [tabla, columnas] of Object.entries(TABLAS)) {
      agregados[tabla] = new Set();
      for (const fila of copia[tabla]) {
        if (!valida(fila, columnas)) continue;
        if (tabla === 'people' && errorDeFecha(fila)) continue;
        const { changes } = await insertar(db, tabla, columnas, fila);
        if (changes) agregados[tabla].add(fila.id);
      }
    }
    // Los avisos solo se agregan a lo que acabamos de crear: si algo ya estaba en el
    // teléfono, se respetan los avisos que tiene ahora.
    for (const [tabla, columna, dueno, columnas] of HIJAS) {
      for (const fila of copia[tabla]) {
        if (valida(fila, columnas) && agregados[dueno].has(fila[columna])) {
          await insertar(db, tabla, columnas, fila);
        }
      }
    }
    return {
      pendientes: agregados.tasks.size,
      notas: agregados.notes.size,
      personas: agregados.people.size,
    };
  });
}
