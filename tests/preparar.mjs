// Permite probar src/storage en la PC, sin teléfono:
//   - expo-sqlite se reemplaza por el SQLite que trae Node (es el mismo motor),
//   - AsyncStorage se reemplaza por un Map en memoria.

import { registerHooks } from 'node:module';
import { DatabaseSync } from 'node:sqlite';

const falsos = {
  'expo-sqlite':
    'export const openDatabaseAsync = (...a) => globalThis.__prueba.abrir(...a);',
  '@react-native-async-storage/async-storage':
    'export default { getItem: async (k) => globalThis.__prueba.antiguo.get(k) ?? null };',
};

registerHooks({
  resolve(nombre, contexto, siguiente) {
    if (falsos[nombre]) return { url: `falso:${nombre}`, shortCircuit: true };
    // Metro acepta importar sin ".js"; Node no.
    if (nombre.startsWith('.') && !/\.m?js$/.test(nombre)) nombre += '.js';
    const resultado = siguiente(nombre, contexto);
    // "?n=1" en el import: cada prueba recibe módulos nuevos, como al reabrir la app
    const sufijo = new URL(contexto.parentURL ?? 'file:///').search;
    if (sufijo && resultado.url.includes('/src/') && !resultado.url.includes('?')) {
      return { ...resultado, url: resultado.url + sufijo };
    }
    return resultado;
  },
  load(url, contexto, siguiente) {
    if (url.startsWith('falso:')) {
      return { format: 'module', source: falsos[url.slice(6)], shortCircuit: true };
    }
    return siguiente(url, contexto);
  },
});

// Misma forma que la base de expo-sqlite, solo con lo que usa la app.
function envolver(real) {
  const pausa = () => new Promise((listo) => setImmediate(listo)); // simula la espera real
  const db = {
    execAsync: async (sql) => (await pausa(), real.exec(sql)),
    runAsync: async (sql, valores = []) => (await pausa(), real.prepare(sql).run(...valores)),
    getAllAsync: async (sql, valores = []) => (await pausa(), real.prepare(sql).all(...valores)),
    getFirstAsync: async (sql, valores = []) =>
      (await pausa(), real.prepare(sql).get(...valores) ?? null),
    async withTransactionAsync(tarea) {
      await db.execAsync('BEGIN');
      try {
        await tarea();
        await db.execAsync('COMMIT');
      } catch (error) {
        await db.execAsync('ROLLBACK');
        throw error;
      }
    },
  };
  return db;
}

let n = 0;

// Teléfono nuevo: base vacía y, si se pasan, datos de la versión 1.x.
export function telefonoNuevo(datosAntiguos) {
  const real = new DatabaseSync(':memory:');
  const antiguo = new Map();
  if (datosAntiguos !== undefined) {
    const texto = typeof datosAntiguos === 'string' ? datosAntiguos : JSON.stringify(datosAntiguos);
    antiguo.set('mi-pizarra:tasks', texto);
  }
  globalThis.__prueba = { real, antiguo, abrir: async () => envolver(real) };
  return globalThis.__prueba;
}

// Abre la app: carga los módulos desde cero sobre el teléfono actual.
export async function abrirTodo() {
  const v = `?n=${++n}`;
  const [tasks, notes, db, people, respaldo] = await Promise.all(
    ['tasks', 'notes', 'db', 'people', 'respaldo'].map((nombre) => import(`../src/storage/${nombre}.js${v}`))
  );
  return { tasks, notes, db, people, respaldo };
}

export async function abrirApp() {
  return (await abrirTodo()).tasks;
}
