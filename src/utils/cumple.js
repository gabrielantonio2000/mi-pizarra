// Cálculos de cumpleaños. Una persona puede tener la fecha incompleta:
//   { day: 14, month: 3, year: 2001 }   -> todo
//   { day: 14, month: 3, year: null }   -> sin edad
//   { day: null, month: 3, year: null } -> solo el mes: contamos desde el día 1
//   { day: null, month: null, ... }     -> sin fecha: no hay nada que calcular

import { fromDateKey, toDateKey, todayKey } from './dates';

export const MESES_LARGOS = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];

export function diasDelMes(anio, mes) {
  return new Date(anio, mes, 0).getDate(); // el día 0 del mes siguiente = último de este
}

// Su cumpleaños en un año concreto. El 29 de febrero pasa al 28 si el año no es bisiesto.
export function cumpleEnAnio({ day, month }, anio) {
  if (!month) return null;
  return toDateKey(new Date(anio, month - 1, Math.min(day ?? 1, diasDelMes(anio, month))));
}

// El próximo cumpleaños, contando hoy. Si solo se sabe el mes, vale durante todo ese mes.
export function proximoCumple(persona, hoy = todayKey()) {
  if (!persona.month) return null;
  const anio = Number(hoy.slice(0, 4));
  const este = cumpleEnAnio(persona, anio);
  const limite = persona.day ? hoy : `${hoy.slice(0, 7)}-01`;
  return este >= limite ? este : cumpleEnAnio(persona, anio + 1);
}

export function edadEn(persona, key) {
  return persona.year ? Number(key.slice(0, 4)) - persona.year : null;
}

// Días entre dos claves (Math.round corrige los cambios de horario de verano)
export function diasEntre(desde, hasta) {
  return Math.round((fromDateKey(hasta) - fromDateKey(desde)) / 86400000);
}

// "14 de marzo", "marzo" o "Sin fecha"
export function textoFecha({ day, month }) {
  if (!month) return 'Sin fecha';
  const mes = MESES_LARGOS[month - 1];
  return day ? `${day} de ${mes}` : mes;
}

// "Hoy", "Mañana", "Faltan 10 días", "Este mes"
export function textoFalta(persona, hoy = todayKey()) {
  const proximo = proximoCumple(persona, hoy);
  if (!proximo) return '';
  const dias = diasEntre(hoy, proximo);
  if (!persona.day && dias <= 0) return 'Este mes';
  if (dias === 0) return '¡Hoy!';
  if (dias === 1) return persona.day ? 'Mañana' : 'Empieza mañana';
  return `Faltan ${dias} días`;
}

// ¿Está bien la fecha? Devuelve un mensaje, o null si no hay problema.
export function errorDeFecha({ day, month, year }, anioActual = new Date().getFullYear()) {
  if (day !== null && month === null) return 'Elige también el mes, o deja el día vacío.';
  // Sin año aceptamos el 29 de febrero
  if (day !== null && !(day >= 1 && day <= diasDelMes(year ?? 2000, month))) {
    return `${MESES_LARGOS[month - 1]} no tiene día ${day}${year ? ` en ${year}` : ''}.`;
  }
  if (year !== null && !(year >= 1900 && year <= anioActual)) {
    return `El año debe estar entre 1900 y ${anioActual}.`;
  }
  return null;
}
