// Una lista de pendientes completa: leer, agregar, marcar, editar, mover y borrar.
// La usan "Días" (un día) y "Sin fecha" (dateKey = null), así se comportan igual.
//
// Props:
//   dateKey    -> el día que se muestra, o null para "Sin fecha"
//   readOnly   -> true en días pasados
//   emptyText  -> qué decir si no hay nada
//   inputRef   -> para abrir el teclado desde la pantalla

import { useState } from 'react';
import { FlatList, StyleSheet, Text, ToastAndroid } from 'react-native';

import { useConsulta } from '../hooks/useConsulta';
import { syncReminder } from '../notifications/reminders';
import { addTask, deleteTask, findTask, getTasks, moveTask, toggleTask, updateTask } from '../storage/tasks';
import { colors, fonts } from '../theme';
import { formatDayLabel } from '../utils/dates';
import AddTaskInput from './AddTaskInput';
import EditTaskModal from './EditTaskModal';
import TaskItem from './TaskItem';

export default function TaskList({ dateKey, readOnly = false, emptyText, inputRef }) {
  const tasks = useConsulta(() => getTasks(dateKey), [dateKey]);
  const [editando, setEditando] = useState(null); // pendiente abierto en el modal (o null)

  // Después de cada cambio la lista y el widget se actualizan solos (ver useConsulta).
  async function handleToggle(id) {
    const lista = await toggleTask(dateKey, id);
    // Hecho -> se cancela el recordatorio. Desmarcado -> se vuelve a programar.
    await syncReminder(dateKey, lista.find((t) => t.id === id), id);
  }
  async function handleSaveEdit({ text, reminderTime, toKey }) {
    const id = editando.id;
    setEditando(null); // cerramos el modal
    await updateTask(dateKey, id, { text, reminderTime });
    if (toKey !== dateKey) {
      await moveTask(dateKey, id, toKey);
      ToastAndroid.show(
        toKey === null ? 'Movido a Sin fecha' : `Movido a ${formatDayLabel(toKey)}`,
        ToastAndroid.SHORT
      );
    }
    // Programa (o cancela) la notificación con los datos finales y en su día final.
    await syncReminder(toKey, await findTask(toKey, id), id);
  }
  async function handleDelete() {
    const id = editando.id;
    setEditando(null);
    await deleteTask(dateKey, id);
    await syncReminder(dateKey, null, id); // borrado -> sin notificación
  }

  return (
    <>
      {/* En días pasados no se puede agregar: mostramos un aviso en su lugar */}
      {readOnly ? (
        <Text style={styles.aviso}>Día pasado · solo lectura</Text>
      ) : (
        <AddTaskInput ref={inputRef} onAdd={(text) => addTask(dateKey, text)} />
      )}

      {/* FlatList dibuja listas largas de forma eficiente */}
      <FlatList
        data={tasks}
        keyExtractor={(task) => task.id}
        renderItem={({ item }) => (
          <TaskItem
            task={item}
            readOnly={readOnly}
            onToggle={() => handleToggle(item.id)}
            onEdit={() => setEditando(item)}
          />
        )}
        ListEmptyComponent={<Text style={styles.vacio}>{emptyText}</Text>}
        keyboardShouldPersistTaps="handled" // permite tocar casillas con el teclado abierto
      />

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
    </>
  );
}

const styles = StyleSheet.create({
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
