// Avisos en Android: permisos, sonido y programar las notificaciones.
//
// La idea central es sincronizarAvisos(): después de CUALQUIER cambio guardado compara lo
// que debería sonar (lo calcula plan.js a partir de la base) con lo que Android tiene
// programado, y corrige solo las diferencias. Así nunca queda un aviso "fantasma" de algo
// borrado o ya hecho, y ninguna pantalla tiene que acordarse de programar nada.

import * as Notifications from 'expo-notifications';
import { Alert } from 'react-native';

import { getPeople } from '../storage/people';
import { getTasksPorAvisar } from '../storage/tasks';
import { todayKey } from '../utils/dates';
import { calcularAvisos, momento } from './plan';

// Android no deja cambiar el sonido de un canal ya creado: para cambiarlo hay que usar
// otro id (alarma-3, alarma-4...) y pasar el anterior a CANALES_VIEJOS.
// En desarrollo usamos un canal aparte, porque esa versión puede no traer aún el sonido
// nuevo y dejaría el canal definitivo con el sonido equivocado.
const CHANNEL_ID = __DEV__ ? 'alarma-dev' : 'alarma-2';
const CANALES_VIEJOS = ['recordatorios', 'alarma-1', ...(__DEV__ ? [] : ['alarma-dev'])];
const SONIDO = 'alarma.wav'; // está en assets/sonidos y se incluye desde app.json

// Vibra medio segundo y descansa medio, durante 30 segundos (lo que dura el sonido)
const VIBRACION = [0, ...Array.from({ length: 59 }, () => 500)];

// Los cumpleaños avisan con el sonido normal de notificación: no hace falta una alarma.
const CANAL_CUMPLE = 'cumpleanos';

// Botones del aviso de un pendiente (el nombre no puede llevar ":" ni "-")
const CATEGORIA = 'pendiente';
export const ACCION_HECHO = 'hecho';
export const ACCION_POSPONER = 'posponer';
export const MINUTOS_POSPONER = 10;

// ¿Esa hora de ese día todavía no llega?
export function isInFuture(dateKey, time) {
  return momento(dateKey, time) > Date.now();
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
  // opensAppToForeground: false -> el botón hace su trabajo sin abrir la app
  Notifications.setNotificationCategoryAsync(CATEGORIA, [
    { identifier: ACCION_HECHO, buttonTitle: '✓ Hecho', options: { opensAppToForeground: false } },
    {
      identifier: ACCION_POSPONER,
      buttonTitle: `Posponer ${MINUTOS_POSPONER} min`,
      options: { opensAppToForeground: false },
    },
  ]).catch((error) => console.warn('No se pudieron crear los botones del aviso', error));
}

// Android agrupa las notificaciones en "canales", y cada canal decide cómo suena.
// El nuestro es de tipo ALARMA: usa el volumen de alarma, no el de notificaciones.
async function ensureChannels() {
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
  await Notifications.setNotificationChannelAsync(CANAL_CUMPLE, {
    name: 'Cumpleaños',
    importance: Notifications.AndroidImportance.HIGH,
  });
  for (const canal of CANALES_VIEJOS) await Notifications.deleteNotificationChannelAsync(canal);
}

let avisoAlarmasMostrado = false; // para no insistir con el aviso en cada recordatorio

// Pide los permisos necesarios. Devuelve true si se pueden mostrar notificaciones.
// Se llama desde la app (no desde el widget), porque puede mostrar mensajes.
export async function ensureReminderPermissions() {
  await ensureChannels(); // en Android 13+ el permiso no se pide hasta que exista un canal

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

// ---------- Programar ----------

const canalDe = (tipo) => (tipo === 'tarea' ? CHANNEL_ID : CANAL_CUMPLE);

// El nombre de cada notificación lleva el canal y la clave del aviso (ver plan.js):
//   "alarma-2.tarea.k3x9a.1798340940000"
const nombreDe = (aviso) => `${canalDe(aviso.tipo)}.${aviso.clave}`;

// Del nombre al pendiente: { tipo: 'tarea', id: 'k3x9a', cuando: 1798340940000 }
export function leerNombre(identifier) {
  const [, tipo, id, cuando] = identifier.split('.');
  return { tipo, id, cuando: Number(cuando) };
}

function programar(aviso) {
  const esTarea = aviso.tipo === 'tarea';
  return Notifications.scheduleNotificationAsync({
    identifier: nombreDe(aviso),
    content: {
      title: aviso.titulo,
      body: aviso.cuerpo,
      ...(esTarea && {
        sound: SONIDO,
        vibrate: VIBRACION,
        priority: Notifications.AndroidNotificationPriority.MAX,
        categoryIdentifier: CATEGORIA,
      }),
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DATE,
      date: aviso.cuando,
      channelId: canalDe(aviso.tipo),
      // Pendientes: el mecanismo de los despertadores, que Android no retrasa para ahorrar batería
      ...(esTarea && { delivery: 'alarmClock' }),
    },
  });
}

let canalesListos = null;

async function sincronizar() {
  canalesListos ??= ensureChannels();
  await canalesListos;

  const ahora = Date.now();
  // Un minuto de margen: no cancelamos algo que está sonando justo ahora.
  const desde = ahora - 60000;
  const [tasks, people, programados] = await Promise.all([
    getTasksPorAvisar(todayKey(), desde),
    getPeople(),
    Notifications.getAllScheduledNotificationsAsync(),
  ]);
  const faltan = new Map(calcularAvisos({ tasks, people, desde }).map((a) => [nombreDe(a), a]));

  for (const { identifier, content } of programados) {
    const aviso = faltan.get(identifier);
    if (aviso && content.title === aviso.titulo && content.body === aviso.cuerpo) {
      faltan.delete(identifier); // ya está bien programado
    } else {
      await Notifications.cancelScheduledNotificationAsync(identifier);
    }
  }
  for (const aviso of faltan.values()) {
    if (aviso.cuando > ahora) await programar(aviso);
  }
}

let enCurso = null;
let repetir = false;

// Si llegan varios cambios seguidos, espera a que termine la vuelta actual y hace UNA más.
export function sincronizarAvisos() {
  if (enCurso) {
    repetir = true;
    return enCurso;
  }
  enCurso = (async () => {
    do {
      repetir = false;
      try {
        await sincronizar();
      } catch (error) {
        canalesListos = null;
        console.warn('No se pudieron programar los avisos', error);
      }
    } while (repetir);
    enCurso = null;
  })();
  return enCurso;
}
