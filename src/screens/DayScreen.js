// Pantalla principal: los pendientes de UN día, con navegación ◀ ▶ y "Hoy".
//
// Reglas según el día que estés viendo:
//   - Pasado: solo lectura. Sin campo para escribir, sin casillas.
//   - Hoy y futuro: se puede agregar, marcar, editar y borrar.

import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AddTaskInput from '../components/AddTaskInput';
import ChalkboardFrame from '../components/ChalkboardFrame';
import DayHeader from '../components/DayHeader';
import EditTaskModal from '../components/EditTaskModal';
import TaskItem from '../components/TaskItem';
import { addTask, deleteTask, getTasks, toggleTask, updateTaskText } from '../storage/tasks';
import { colors, fonts } from '../theme';
import { addDays, formatDayLabel, getDayStatus, todayKey } from '../utils/dates';

export default function DayScreen() {
  const [dateKey, setDateKey] = useState(todayKey()); // el día que estamos viendo
  const [tasks, setTasks] = useState([]); // sus pendientes
  const [editando, setEditando] = useState(null); // pendiente abierto en el modal (o null)

  // Se recalcula en cada dibujo: 'past', 'today' o 'future'
  const status = getDayStatus(dateKey);
  const esPasado = status === 'past';

  // Cada vez que cambia dateKey, leemos los pendientes de ese día.
  useEffect(() => {
    // Si cambias de día antes de que termine la lectura, esta bandera
    // evita que una respuesta vieja pise la lista del día nuevo.
    let cancelado = false;
    getTasks(dateKey).then((lista) => {
      if (!cancelado) setTasks(lista);
    });
    // Esta función de "limpieza" se ejecuta justo antes del próximo cambio de día.
    return () => {
      cancelado = true;
    };
  }, [dateKey]);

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
  async function handleAdd(text) {
    setTasks(await addTask(dateKey, text));
  }
  async function handleToggle(id) {
    setTasks(await toggleTask(dateKey, id));
  }
  async function handleSaveEdit(text) {
    setTasks(await updateTaskText(dateKey, editando.id, text));
    setEditando(null); // cerramos el modal
  }
  async function handleDelete() {
    setTasks(await deleteTask(dateKey, editando.id));
    setEditando(null);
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
          <AddTaskInput onAdd={handleAdd} />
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
