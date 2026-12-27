// Decide QUÉ avisos deben estar programados. No toca Android: solo calcula una lista,
// y por eso se puede probar en la PC. Quien los programa es reminders.js.
//
// Cada aviso: { clave, cuando (milisegundos), tipo: 'tarea' | 'cumple', titulo, cuerpo }
// La clave es "tipo.id.cuando": si cambia la hora cambia la clave, y se reprograma.

import { cumpleEnAnio, edadEn, textoFecha } from '../utils/cumple';
import { addDays, fromDateKey } from '../utils/dates';

const MAXIMO = 200; // Android admite 500 alarmas por app; el resto entra al ir pasando estas

// "2026-12-21" + "18:00" -> milisegundos de ese momento (hora local)
export function momento(dateKey, time) {
  const fecha = fromDateKey(dateKey);
  const [horas, minutos] = time.split(':').map(Number);
  fecha.setHours(horas, minutos, 0, 0);
  return fecha.getTime();
}

function avisosDeTarea({ id, text, date, reminderTimes = [], snoozeAt }) {
  const momentos = new Set(date ? reminderTimes.map((hora) => momento(date, hora)) : []);
  if (snoozeAt) momentos.add(snoozeAt);
  return [...momentos].map((cuando) => ({
    clave: `tarea.${id}.${cuando}`, cuando, tipo: 'tarea', titulo: '🔔 Recordatorios', cuerpo: text,
  }));
}

function textoCumple(persona, dias, key) {
  const { name, role, day, notes } = persona;
  const quien = role ? `${name} (${role})` : name;
  const edad = edadEn(persona, key);
  let titulo;
  if (!day) titulo = dias === 0 ? `🎂 Este mes cumple años ${quien}` : `🎂 En ${textoFecha(persona)} cumple años ${quien}`;
  else if (dias === 0) titulo = `🎂 ¡Hoy cumple años ${quien}!`;
  else if (dias === 1) titulo = `🎂 Mañana cumple años ${quien}`;
  else titulo = `🎂 En ${dias} días cumple años ${quien}`;
  const detalles = [day && textoFecha(persona), edad > 0 && `Cumple ${edad}`, notes];
  return { titulo, cuerpo: detalles.filter(Boolean).join(' · ') || 'Toca para verlo' };
}

function avisosDePersona(persona, ahora) {
  if (!persona.month) return [];
  const anio = new Date(ahora).getFullYear();
  const avisos = [];
  // Hasta dos años adelante, por si pasa mucho tiempo sin que se abra la app
  for (const key of [0, 1, 2].map((n) => cumpleEnAnio(persona, anio + n))) {
    for (const dias of persona.daysBefore) {
      const cuando = momento(addDays(key, -dias), persona.notifyTime);
      avisos.push({
        clave: `cumple.${persona.id}.${cuando}`, cuando, tipo: 'cumple', ...textoCumple(persona, dias, key),
      });
    }
  }
  return avisos;
}

// desde -> se ignora lo anterior a este momento
export function calcularAvisos({ tasks, people, desde }) {
  return [...tasks.flatMap(avisosDeTarea), ...people.flatMap((p) => avisosDePersona(p, desde))]
    .filter((aviso) => aviso.cuando > desde)
    .sort((a, b) => a.cuando - b.cuando)
    .slice(0, MAXIMO);
}
