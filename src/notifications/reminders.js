// Recordatorios: notificaciones locales a la hora que elijas.
//
// La idea central es syncReminder(): después de CUALQUIER cambio en un pendiente
// (marcar, editar, mover, borrar...) se llama, y deja la notificación como debe estar:
//   1. cancela la notificación anterior de ese pendiente (si había),
//   2. programa una nueva SOLO si el pendiente tiene hora, no está hecho y la hora no pasó.
// Así nunca queda un aviso "fantasma" de algo borrado o ya hecho.

import * as Notifications from 'expo-notifications';
import { Alert } from 'react-native';

import { fromDateKey, todayKey } from '../utils/dates';

// Android no deja cambiar el sonido de un canal ya creado: para cambiarlo hay que usar
// otro id (alarma-3, alarma-4...) y pasar el anterior a CANALES_VIEJOS.
// En desarrollo usamos un canal aparte, porque esa versión puede no traer aún el sonido
// nuevo y dejaría el canal definitivo con el sonido equivocado.
const CHANNEL_ID = __DEV__ ? 'alarma-dev' : 'alarma-2';
const CANALES_VIEJOS = ['recordatorios', 'alarma-1', ...(__DEV__ ? [] : ['alarma-dev'])];
const SONIDO = 'alarma.wav'; // está en assets/sonidos y se incluye desde app.json

// Vibra medio segundo y descansa medio, durante 30 segundos (lo que dura el sonido)
const VIBRACION = [0, ...Array.from({ length: 59 }, () => 500)];

// Cada pendiente tiene como máximo una notificación, con un nombre fijo para poder cancelarla.
function notificationId(taskId) {
  return `recordatorio-${taskId}`;
}

// "2026-12-21" + "18:00" -> Date del 21 de diciembre a las 18:00 (hora local)
export function reminderDate(dateKey, time) {
  const fecha = fromDateKey(dateKey);
  const [horas, minutos] = time.split(':').map(Number);
  fecha.setHours(horas, minutos, 0, 0);
  return fecha;
}

// ¿Esa hora de ese día todavía no llega?
export function isInFuture(dateKey, time) {
  return reminderDate(dateKey, time).getTime() > Date.now();
}

// Date -> "18:05"
export function toTimeString(date) {
  return `${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
}

// Se llama una vez al iniciar la app: cómo mostrar avisos si la app está abierta.
export function setupNotifications() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      // En Android, sin sonido el aviso no aparece arriba de la pantalla
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

// Android agrupa las notificaciones en "canales", y cada canal decide cómo suena.
// El nuestro es de tipo ALARMA: usa el volumen de alarma, no el de notificaciones.
async function ensureChannel() {
  await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
    name: 'Recordatorios con alarma',
    importance: Notifications.AndroidImportance.MAX,
    sound: SONIDO,
    vibrationPattern: VIBRACION,
    audioAttributes: {
      usage: Notifications.AndroidAudioUsage.ALARM,
      contentType: Notifications.AndroidAudioContentType.SONIFICATION,
    },
    lockscreenVisibility: Notifications.AndroidNotificationVisibility.PUBLIC,
  });
}

let avisoAlarmasMostrado = false; // para no insistir con el aviso en cada recordatorio

// Pide los permisos necesarios. Devuelve true si se pueden mostrar notificaciones.
// Se llama desde la app (no desde el widget), porque puede mostrar mensajes.
export async function ensureReminderPermissions() {
  await ensureChannel(); // en Android 13+ el permiso no se pide hasta que exista un canal

  let { status } = await Notifications.getPermissionsAsync();
  if (status !== 'granted') {
    ({ status } = await Notifications.requestPermissionsAsync());
  }
  if (status !== 'granted') {
    Alert.alert(
      'Notificaciones desactivadas',
      'Para recibir recordatorios, activa las notificaciones de Recordatorios en Ajustes > Aplicaciones > Recordatorios > Notificaciones.'
    );
    return false;
  }

  // Alarmas exactas: sin este permiso Android puede retrasar el aviso unos minutos.
  try {
    const exactas = await Notifications.getExactAlarmPermissionsAsync();
    if (!exactas.granted && !avisoAlarmasMostrado) {
      avisoAlarmasMostrado = true;
      Alert.alert(
        'Avisos a la hora exacta',
        'Para que el recordatorio llegue justo a la hora, permite "Alarmas y recordatorios" para Recordatorios. Sin ese permiso puede llegar con unos minutos de retraso.',
        [
          { text: 'Ahora no', style: 'cancel' },
          {
            text: 'Abrir ajustes',
            // No esperamos el resultado: abre los ajustes de Android y seguimos.
            onPress: () => Notifications.requestExactAlarmPermissionsAsync().catch(() => {}),
          },
        ]
      );
    }
  } catch {
    // Versiones de Android sin este permiso: no hace falta nada.
  }
  return true;
}

// Deja la notificación de un pendiente como debe estar (ver explicación arriba).
//   dateKey -> día en que está el pendiente
//   task    -> el pendiente actualizado, o null si se borró
//   taskId  -> id del pendiente (necesario cuando task es null)
export async function syncReminder(dateKey, task, taskId = task?.id) {
  const id = notificationId(taskId);
  try {
    await Notifications.cancelScheduledNotificationAsync(id);

    if (!task || task.done || !task.reminderTime) return;
    if (!isInFuture(dateKey, task.reminderTime)) return;

    await ensureChannel();
    await Notifications.scheduleNotificationAsync({
      identifier: id,
      content: {
        title: '🔔 Recordatorios',
        body: task.text,
        sound: SONIDO,
        vibrate: VIBRACION,
        priority: Notifications.AndroidNotificationPriority.MAX,
        data: { dateKey, taskId },
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: reminderDate(dateKey, task.reminderTime),
        channelId: CHANNEL_ID,
        // El mecanismo de los despertadores: Android no lo retrasa para ahorrar batería
        delivery: 'alarmClock',
      },
    });
  } catch (error) {
    console.warn('No se pudo programar el recordatorio', error);
  }
}

// Vuelve a programar todos los recordatorios que faltan. Se llama al abrir la app: así los
// que se crearon con una versión anterior también suenan como alarma.
//   tasks -> pendientes con su día en "date" (ver getAllTasks)
export async function syncAllReminders(tasks) {
  const hoy = todayKey();
  for (const task of tasks) {
    if (task.reminderTime && !task.done && task.date >= hoy) await syncReminder(task.date, task);
  }
  for (const canal of CANALES_VIEJOS) {
    await Notifications.deleteNotificationChannelAsync(canal);
  }
}
