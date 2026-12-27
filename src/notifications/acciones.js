// Los botones "Hecho" y "Posponer" de los avisos.
//
// Funcionan aunque la app esté cerrada: Android arranca este código en segundo plano, sin
// pantallas. Por eso se define aquí, al cargar el archivo, y se importa desde index.js.
//
// Con la app abierta llega por el "listener"; con la app cerrada, por la "tarea". A veces
// llega por los dos, así que recordamos la última respuesta para no hacerla dos veces.

import * as Notifications from 'expo-notifications';
import * as TaskManager from 'expo-task-manager';

import { completeTask, snoozeTask } from '../storage/tasks';
import { updateWidget } from '../widget/updateWidget';
import {
  ACCION_HECHO, ACCION_POSPONER, MINUTOS_POSPONER, leerNombre, sincronizarAvisos,
} from './reminders';

const TAREA = 'botones-de-avisos';

let ultima = null;

async function responder(respuesta) {
  const accion = respuesta?.actionIdentifier;
  if (accion !== ACCION_HECHO && accion !== ACCION_POSPONER) return;

  const nombre = respuesta.notification.request.identifier;
  if (ultima === `${nombre} ${accion}`) return;
  ultima = `${nombre} ${accion}`;

  try {
    // Android no quita el aviso (ni calla el sonido) al tocar un botón: lo hacemos nosotros.
    await Notifications.dismissNotificationAsync(nombre);
    const { tipo, id } = leerNombre(nombre);
    if (tipo !== 'tarea') return;
    if (accion === ACCION_HECHO) await completeTask(id);
    else await snoozeTask(id, Date.now() + MINUTOS_POSPONER * 60000);
    await sincronizarAvisos();
    await updateWidget();
  } catch (error) {
    ultima = null; // que se pueda volver a intentar
    console.warn('No se pudo completar la acción del aviso', error);
  }
}

TaskManager.defineTask(TAREA, ({ data }) => responder(data));
Notifications.registerTaskAsync(TAREA).catch((error) =>
  console.warn('No se pudieron activar los botones de los avisos', error)
);
Notifications.addNotificationResponseReceivedListener(responder);
