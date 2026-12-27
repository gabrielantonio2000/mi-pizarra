// Base de datos de la app (SQLite): un archivo dentro del teléfono.
//
// Este archivo se encarga de tres cosas:
//   1. abrir la base (una sola vez, compartida por la app y el widget),
//   2. crear o actualizar las tablas con "migraciones" numeradas,
//   3. hacer las escrituras de una en una, para que nunca se mezclen.
//
// Las consultas de cada sección van en su propio archivo (por ejemplo, tasks.js).

import * as SQLite from 'expo-sqlite';

import { importarPendientesAntiguos } from './importarAntiguos';

const DATABASE_NAME = 'recordatorios.db';

// ---------- Migraciones ----------
//
// Cada función lleva la base de una versión a la siguiente. El teléfono recuerda en
// qué versión está (PRAGMA user_version) y aplica solo las que le faltan.
//
// Regla de oro: NUNCA cambies una migración ya publicada; agrega otra al final.
const MIGRACIONES = [
  // Versión 1: pendientes y sus avisos + traspaso desde AsyncStorage
  async (db) => {
    await db.execAsync(`
      CREATE TABLE tasks (
        id         TEXT PRIMARY KEY NOT NULL,
        date       TEXT,                        -- "AAAA-MM-DD", o NULL = sin fecha
        text       TEXT NOT NULL,
        done       INTEGER NOT NULL DEFAULT 0,  -- SQLite no tiene true/false: 0 = no, 1 = sí
        position   INTEGER NOT NULL,            -- orden dentro de su lista
        created_at INTEGER NOT NULL
      );
      CREATE INDEX tasks_por_fecha ON tasks (date, position);

      -- Un pendiente puede tener varios avisos. Si se borra, sus avisos también (CASCADE).
      CREATE TABLE reminders (
        id      INTEGER PRIMARY KEY,
        task_id TEXT NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
        time    TEXT NOT NULL,                  -- "HH:MM"
        UNIQUE (task_id, time)
      );
    `);
    await importarPendientesAntiguos(db);
  },

  // Versión 2: libreta
  async (db) => {
    await db.execAsync(`
      CREATE TABLE notes (
        id         TEXT PRIMARY KEY NOT NULL,
        title      TEXT NOT NULL,
        body       TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
  },

  // Versión 3: avisos pospuestos y cumpleaños
  async (db) => {
    await db.execAsync(`
      -- "Posponer": un aviso extra para un momento exacto (en milisegundos)
      CREATE TABLE snoozes (
        task_id TEXT PRIMARY KEY NOT NULL REFERENCES tasks (id) ON DELETE CASCADE,
        at      INTEGER NOT NULL
      );

      -- Día, mes y año son opcionales: a veces solo se recuerda el mes
      CREATE TABLE people (
        id          TEXT PRIMARY KEY NOT NULL,
        name        TEXT NOT NULL,
        role        TEXT NOT NULL DEFAULT '',
        day         INTEGER,
        month       INTEGER,
        year        INTEGER,
        notes       TEXT NOT NULL DEFAULT '',
        notify_time TEXT NOT NULL DEFAULT '09:00',
        created_at  INTEGER NOT NULL
      );
      CREATE TABLE people_reminders (
        person_id   TEXT NOT NULL REFERENCES people (id) ON DELETE CASCADE,
        days_before INTEGER NOT NULL,           -- 0 = el mismo día
        PRIMARY KEY (person_id, days_before)
      );
    `);
  },
];

async function migrar(db) {
  const { user_version: version } = await db.getFirstAsync('PRAGMA user_version');
  for (let v = version; v < MIGRACIONES.length; v++) {
    // Todo o nada: si algo falla a la mitad, la base queda como estaba
    // y se vuelve a intentar la próxima vez que se abra la app.
    await db.withTransactionAsync(async () => {
      await MIGRACIONES[v](db);
      await db.execAsync(`PRAGMA user_version = ${v + 1}`);
    });
  }
}

// ---------- Abrir ----------

async function abrir() {
  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL'); // más rápido
  await db.execAsync('PRAGMA foreign_keys = ON'); // necesario para el CASCADE
  await migrar(db);
  return db;
}

let promesaDb = null;

// Devuelve la base lista para usar. Guardamos la promesa para abrirla una sola vez.
export function getDb() {
  if (!promesaDb) {
    promesaDb = abrir().catch((error) => {
      promesaDb = null; // si falló, la próxima llamada lo intenta de nuevo
      throw error;
    });
  }
  return promesaDb;
}

// ---------- Avisar cambios ----------

const oyentes = new Set();

// Registra una función que se llama después de cada cambio guardado.
// Devuelve otra función para dejar de escuchar.
export function alCambiar(oyente) {
  oyentes.add(oyente);
  return () => oyentes.delete(oyente);
}

export function avisarCambio() {
  oyentes.forEach((oyente) => oyente());
}

// ---------- Escribir ----------

let cola = Promise.resolve();

// Ejecuta un cambio dentro de una transacción (todo o nada), esperando su turno.
// La fila es necesaria porque la app y el widget podrían escribir al mismo tiempo.
export function escribir(cambio) {
  const turno = cola.then(async () => {
    const db = await getDb();
    let resultado;
    await db.withTransactionAsync(async () => {
      resultado = await cambio(db);
    });
    avisarCambio();
    return resultado;
  });
  cola = turno.catch(() => {}); // un error no detiene a los que siguen en la fila
  return turno;
}
