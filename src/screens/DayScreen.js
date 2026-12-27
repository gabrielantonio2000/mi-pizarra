// Pantalla principal: los pendientes de UN día, con navegación ◀ ▶ y "Hoy".
//
// Reglas según el día que estés viendo:
//   - Pasado: solo lectura. Sin campo para escribir, sin casillas.
//   - Hoy y futuro: se puede agregar, marcar, editar y borrar.
//
// Props:
//   newTaskSignal -> número que aumenta cada vez que llegas desde el ＋ del widget.
//                    Al cambiar, la pantalla va a Hoy y abre el teclado.

import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, FlatList, StyleSheet, Text, ToastAndroid } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AddTaskInput from '../components/AddTaskInput';
import ChalkboardFrame from '../components/ChalkboardFrame';
import DayHeader from '../components/DayHeader';
import EditTaskModal from '../components/EditTaskModal';
import TaskItem from '../components/TaskItem';
import { syncReminder } from '../notifications/reminders';
import { addTask, deleteTask, findTask, getTasks, moveTask, toggleTask, updateTask } from '../storage/tasks';
import { colors, fonts } from '../theme';
import { addDays, formatDayLabel, getDayStatus, todayKey } from '../utils/dates';
import { updateWidget } from '../widget/updateWidget';

export default function DayScreen({ newTaskSignal = 0 }) {
  const [dateKey, setDateKey] = useState(todayKey()); // el día que estamos viendo
  const [tasks, setTasks] = useState([]); // sus pendientes
  const [editando, setEditando] = useState(null); // pendiente abierto en el modal (o null)
  const [recargas, setRecargas] = useState(0); // aumentarlo obliga a releer del almacenamiento
  const inputRef = useRef(null); // "agarra" el campo de texto para abrir el teclado

  // Al volver a la app (por ejemplo, después de marcar algo en el widget),
  // releemos la lista y refrescamos el widget (por si cambió el día).
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') {
        setRecargas((n) => n + 1);
        updateWidget();
      }
    });
    updateWidget(); // también al abrir la app
    return () => suscripcion.remove();
  }, []);

  // Llegaste desde el ＋ del widget: ir a Hoy y abrir el teclado.
  useEffect(() => {
    if (newTaskSignal === 0) return;
    setDateKey(todayKey());
    // Pequeña espera para que la pantalla termine de mostrarse antes del teclado
    const t = setTimeout(() => inputRef.current?.focus(), 400);
    return () => clearTimeout(t);
  }, [newTaskSignal]);

  // Se recalcula en cada dibujo: 'past', 'today' o 'future'
  const status = getDayStatus(dateKey);
  const esPasado = status === 'past';

  // Cada vez que cambia dateKey, leemos los pendientes de ese día.
  useEffect(() => {
    // Si cambias de día antes de que termine la lectura, esta bandera
    // evita que una respuesta vieja pise la lista del día nuevo.
    let cancelado = false;
    getTasks(dateKey)
      .then((lista) => {
        if (!cancelado) setTasks(lista);
      })
      .catch((error) => {
        // Mejor avisar que mostrar una lista vacía: parecería que se borró todo.
        console.warn('No se pudieron leer los pendientes', error);
        if (!cancelado) {
          Alert.alert(
            'No se pudieron leer tus pendientes',
            'No desinstales la app: tus datos siguen en el teléfono. Ciérrala y vuelve a abrirla.'
          );
        }
      });
    // Esta función de "limpieza" se ejecuta justo antes del próximo cambio de día.
    return () => {
      cancelado = true;
    };
  }, [dateKey, recargas]);

  // ---- Navegación ----
  function irAnterior() {
    setDateKey((actual) => addDays(actual, -1));
  }
  function irSiguiente() {
    setDateKey((actual) => addDays(actual, 1));
  }
  function irHoy() {
    setDateKey(todayKey());
  }

  // ---- Acciones sobre pendientes ----
  // Después de cada cambio: mostramos la lista nueva y avisamos al widget.
  function mostrar(lista) {
    setTasks(lista);
    updateWidget();
  }
  async function handleAdd(text) {
    mostrar(await addTask(dateKey, text));
  }
  async function handleToggle(id) {
    const lista = await toggleTask(dateKey, id);
    mostrar(lista);
    // Hecho -> se cancela el recordatorio. Desmarcado -> se vuelve a programar.
    await syncReminder(dateKey, lista.find((t) => t.id === id));
  }
  async function handleSaveEdit({ text, reminderTime, toKey }) {
    const id = editando.id;
    let lista = await updateTask(dateKey, id, { text, reminderTime });
    let diaFinal = dateKey;

    if (toKey !== dateKey) {
      await moveTask(dateKey, id, toKey);
      lista = await getTasks(dateKey); // ya no está en este día
      diaFinal = toKey;
      ToastAndroid.show(`Movido a ${formatDayLabel(toKey)}`, ToastAndroid.SHORT);
    }

    mostrar(lista);
    setEditando(null); // cerramos el modal
    // Programa (o cancela) la notificación con los datos finales y en su día final.
    await syncReminder(diaFinal, await findTask(diaFinal, id));
  }
  async function handleDelete() {
    const id = editando.id;
    mostrar(await deleteTask(dateKey, id));
    setEditando(null);
    await syncReminder(dateKey, null, id); // borrado -> sin notificación
  }

  return (
    <SafeAreaView style={styles.pantalla}>
      <ChalkboardFrame>
        <DayHeader
          label={formatDayLabel(dateKey)}
          isToday={status === 'today'}
          onPrev={irAnterior}
          onNext={irSiguiente}
          onToday={irHoy}
        />

        {/* En días pasados no se puede agregar: mostramos un aviso en su lugar */}
        {esPasado ? (
          <Text style={styles.aviso}>Día pasado · solo lectura</Text>
        ) : (
          <AddTaskInput ref={inputRef} onAdd={handleAdd} />
        )}

        {/* FlatList dibuja listas largas de forma eficiente */}
        <FlatList
          data={tasks}
          keyExtractor={(task) => task.id}
          renderItem={({ item }) => (
            <TaskItem
              task={item}
              readOnly={esPasado}
              onToggle={() => handleToggle(item.id)}
              onEdit={() => setEditando(item)}
            />
          )}
          ListEmptyComponent={<Text style={styles.vacio}>Sin pendientes para este día</Text>}
          keyboardShouldPersistTaps="handled" // permite tocar casillas con el teclado abierto
        />
      </ChalkboardFrame>

      {/* El modal solo existe mientras hay un pendiente en edición */}
      {editando && (
        <EditTaskModal
          task={editando}
          dateKey={dateKey}
          onSave={handleSaveEdit}
          onDelete={handleDelete}
          onClose={() => setEditando(null)}
        />
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    padding: 10,
    backgroundColor: colors.wall,
  },
  aviso: {
    textAlign: 'center',
    fontFamily: fonts.chalk,
    fontSize: 18,
    color: colors.chalkYellow,
    paddingVertical: 12,
  },
  vacio: {
    textAlign: 'center',
    marginTop: 40,
    fontFamily: fonts.chalk,
    fontSize: 20,
    color: colors.chalkDim,
  },
});
