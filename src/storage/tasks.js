// Almacenamiento de pendientes de Mi Pizarra.
//
// Todo se guarda en el teléfono con AsyncStorage, bajo UNA sola clave.
// El valor es un objeto con una lista de pendientes por día:
//
//   {
//     "2026-12-10": [ { id: "k3x9a", text: "Comprar pan", done: false } ],
//     "2026-12-11": [ { id: "p2m7q", text: "Darle de comer al perro", done: false,
//                       reminderTime: "18:00" } ]   <- recordatorio opcional (hora del día)
//   }
//
// La app y el widget usan estas mismas funciones, así siempre ven los mismos datos.

import AsyncStorage from '@react-native-async-storage/async-storage';
import { getDayStatus } from '../utils/dates';

const STORAGE_KEY = 'mi-pizarra:tasks';

// ---------- Lectura y escritura "en bruto" ----------

// Lee TODOS los días. Si no hay nada guardado aún, devuelve {}.
async function loadAll() {
  const texto = await AsyncStorage.getItem(STORAGE_KEY);
  return texto ? JSON.parse(texto) : {};
}

// Guarda TODOS los días.
async function saveAll(todo) {
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(todo));
}

// Crea un id corto y único, por ejemplo "lq2k3x9a"
function nuevoId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
}

// Los días pasados son de solo lectura: si alguien intenta cambiarlos, avisamos.
function asegurarEditable(dateKey) {
  if (getDayStatus(dateKey) === 'past') {
    throw new Error(`El día ${dateKey} ya pasó y es de solo lectura.`);
  }
}

// Aplica un cambio a la lista de un día y la guarda.
// "cambiar" recibe la lista actual y devuelve la nueva.
async function modificarDia(dateKey, cambiar) {
  asegurarEditable(dateKey);
  const todo = await loadAll();
  const nuevaLista = cambiar(todo[dateKey] ?? []);
  if (nuevaLista.length > 0) {
    todo[dateKey] = nuevaLista;
  } else {
    delete todo[dateKey]; // no guardamos días vacíos
  }
  await saveAll(todo);
  return nuevaLista;
}

// ---------- Funciones que usará la app ----------

// Lista de pendientes de un día (puede estar vacía).
export async function getTasks(dateKey) {
  const todo = await loadAll();
  return todo[dateKey] ?? [];
}

// Agrega un pendiente al final de la lista del día.
export function addTask(dateKey, text) {
  const limpio = text.trim();
  if (!limpio) return getTasks(dateKey); // ignoramos textos vacíos
  return modificarDia(dateKey, (lista) => [...lista, { id: nuevoId(), text: limpio, done: false }]);
}

// Cambia el texto de un pendiente.
export function updateTaskText(dateKey, id, text) {
  const limpio = text.trim();
  if (!limpio) return getTasks(dateKey);
  return modificarDia(dateKey, (lista) =>
    lista.map((t) => (t.id === id ? { ...t, text: limpio } : t))
  );
}

// Cambia varias cosas de un pendiente a la vez, por ejemplo { text, reminderTime }.
// reminderTime: "HH:MM" para poner recordatorio, o null para quitarlo.
export function updateTask(dateKey, id, cambios) {
  const limpios = { ...cambios };
  if ('text' in limpios) {
    limpios.text = limpios.text.trim();
    if (!limpios.text) delete limpios.text; // nunca dejamos un texto vacío
  }
  return modificarDia(dateKey, (lista) =>
    lista.map((t) => {
      if (t.id !== id) return t;
      const nuevo = { ...t, ...limpios };
      if (!nuevo.reminderTime) delete nuevo.reminderTime; // sin recordatorio = sin campo
      return nuevo;
    })
  );
}

// Mueve un pendiente de un día a otro (se agrega al final de la lista del día nuevo).
// Devuelve el pendiente movido, o null si no se encontró.
export async function moveTask(fromKey, id, toKey) {
  if (fromKey === toKey) return null;
  asegurarEditable(fromKey);
  asegurarEditable(toKey);
  const todo = await loadAll();
  const origen = todo[fromKey] ?? [];
  const task = origen.find((t) => t.id === id);
  if (!task) return null;

  const restantes = origen.filter((t) => t.id !== id);
  if (restantes.length > 0) todo[fromKey] = restantes;
  else delete todo[fromKey];
  todo[toKey] = [...(todo[toKey] ?? []), task];

  await saveAll(todo); // un solo guardado: nunca queda "en los dos días" ni "en ninguno"
  return task;
}

// Busca un pendiente en un día (o null).
export async function findTask(dateKey, id) {
  const lista = await getTasks(dateKey);
  return lista.find((t) => t.id === id) ?? null;
}

// Marca o desmarca un pendiente como hecho.
export function toggleTask(dateKey, id) {
  return modificarDia(dateKey, (lista) =>
    lista.map((t) => (t.id === id ? { ...t, done: !t.done } : t))
  );
}

// Borra un pendiente.
export function deleteTask(dateKey, id) {
  return modificarDia(dateKey, (lista) => lista.filter((t) => t.id !== id));
}
