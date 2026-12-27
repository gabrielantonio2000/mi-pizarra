// Sección "Días": los pendientes de UN día, con navegación ◀ ▶ y "Hoy".
//
// Los días pasados son de solo lectura; en hoy y en los futuros se puede todo.
//
// Se puede llegar con datos en la ruta:
//   dia   -> qué día mostrar (desde la búsqueda)
//   nuevo -> ir a Hoy y abrir el teclado (desde el ＋ del widget)
// Ambos vienen con un número distinto cada vez, para reaccionar aunque se repitan.

import { useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';

import CalendarModal from '../components/CalendarModal';
import CumplesDelDia from '../components/CumplesDelDia';
import DayHeader from '../components/DayHeader';
import Screen from '../components/Screen';
import TaskList from '../components/TaskList';
import { addDays, formatDayLabel, getDayStatus, todayKey } from '../utils/dates';

export default function DayScreen() {
  const { dia, ir, nuevo } = useLocalSearchParams();
  const [dateKey, setDateKey] = useState(dia ?? todayKey()); // el día que estamos viendo
  const [calendario, setCalendario] = useState(false); // ¿está abierto?
  const inputRef = useRef(null); // "agarra" el campo de texto para abrir el teclado

  // Llegaste desde la búsqueda: mostrar ese día.
  useEffect(() => {
    if (dia) setDateKey(dia);
  }, [dia, ir]);

  // Llegaste desde el ＋ del widget: ir a Hoy y abrir el teclado.
  useEffect(() => {
    if (!nuevo) return;
    setDateKey(todayKey());
    // Pequeña espera para que la pantalla termine de mostrarse antes del teclado
    const t = setTimeout(() => inputRef.current?.focus(), 400);
    return () => clearTimeout(t);
  }, [nuevo]);

  const status = getDayStatus(dateKey); // 'past', 'today' o 'future'

  return (
    <Screen>
      <DayHeader
        label={formatDayLabel(dateKey)}
        isToday={status === 'today'}
        onPrev={() => setDateKey((actual) => addDays(actual, -1))}
        onNext={() => setDateKey((actual) => addDays(actual, 1))}
        onToday={() => setDateKey(todayKey())}
        onCalendar={() => setCalendario(true)}
      />
      <CumplesDelDia dateKey={dateKey} />
      <TaskList
        dateKey={dateKey}
        readOnly={status === 'past'}
        emptyText="Sin pendientes para este día"
        inputRef={inputRef}
      />
      {calendario && (
        <CalendarModal
          selected={dateKey}
          onSelect={(key) => {
            setDateKey(key);
            setCalendario(false);
          }}
          onClose={() => setCalendario(false)}
        />
      )}
    </Screen>
  );
}
