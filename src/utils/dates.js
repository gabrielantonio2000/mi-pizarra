// Utilidades de fechas para Mi Pizarra.
//
// Cada día se identifica con una "clave" de texto con formato "AAAA-MM-DD",
// por ejemplo "2026-12-10". Usamos texto (y no objetos Date) porque:
//   - se puede guardar directo en la base de datos,
//   - se compara fácil ("2026-12-09" < "2026-12-10" funciona como texto),
//   - no tiene horas ni zonas horarias que confundan.

const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

// Rellena con un cero a la izquierda: 5 -> "05"
function dosDigitos(n) {
  return String(n).padStart(2, '0');
}

// Date -> "AAAA-MM-DD" usando la hora LOCAL del teléfono.
// (No usamos toISOString() porque esa devuelve la fecha en UTC.)
export function toDateKey(date) {
  return `${date.getFullYear()}-${dosDigitos(date.getMonth() + 1)}-${dosDigitos(date.getDate())}`;
}

// "AAAA-MM-DD" -> Date (a las 00:00 hora local)
export function fromDateKey(key) {
  const [anio, mes, dia] = key.split('-').map(Number);
  return new Date(anio, mes - 1, dia); // en JavaScript los meses van de 0 a 11
}

// Clave del día de hoy
export function todayKey() {
  return toDateKey(new Date());
}

// Suma (o resta, si es negativo) días a una clave: addDays("2026-12-31", 1) -> "2027-01-01"
export function addDays(key, cantidad) {
  const fecha = fromDateKey(key);
  fecha.setDate(fecha.getDate() + cantidad); // Date se encarga de cambiar de mes y año
  return toDateKey(fecha);
}

// ¿El día es pasado, hoy o futuro? Devuelve 'past', 'today' o 'future'.
export function getDayStatus(key, hoy = todayKey()) {
  if (key < hoy) return 'past';
  if (key > hoy) return 'future';
  return 'today';
}

// Texto bonito para mostrar: "Jueves 10 dic"
export function formatDayLabel(key) {
  const fecha = fromDateKey(key);
  return `${DIAS[fecha.getDay()]} ${fecha.getDate()} ${MESES[fecha.getMonth()]}`;
}
