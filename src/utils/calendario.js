// Armar la cuadrícula de un mes. Un mes se identifica con "AAAA-MM".

import { MESES_LARGOS, diasDelMes } from './cumple';

export const LETRAS_DIAS = ['L', 'M', 'M', 'J', 'V', 'S', 'D'];

// Semanas de lunes a domingo; null = casilla vacía antes o después del mes.
export function semanasDelMes(mesKey) {
  const [anio, mes] = mesKey.split('-').map(Number);
  const vacias = (new Date(anio, mes - 1, 1).getDay() + 6) % 7; // getDay: domingo = 0
  const casillas = Array(vacias).fill(null);
  for (let d = 1; d <= diasDelMes(anio, mes); d++) {
    casillas.push(`${mesKey}-${String(d).padStart(2, '0')}`);
  }
  while (casillas.length % 7) casillas.push(null);
  return Array.from({ length: casillas.length / 7 }, (_, i) => casillas.slice(i * 7, i * 7 + 7));
}

export function sumarMeses(mesKey, cantidad) {
  const [anio, mes] = mesKey.split('-').map(Number);
  const fecha = new Date(anio, mes - 1 + cantidad, 1);
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}`;
}

// "Diciembre 2026"
export function tituloMes(mesKey) {
  const [anio, mes] = mesKey.split('-').map(Number);
  const nombre = MESES_LARGOS[mes - 1];
  return `${nombre[0].toUpperCase()}${nombre.slice(1)} ${anio}`;
}
