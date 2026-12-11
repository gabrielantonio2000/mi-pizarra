// Pantalla principal: los pendientes de UN día.
//
// Por ahora siempre muestra HOY. En el paso 5 agregaremos ◀ ▶ y "Hoy".

import { useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import AddTaskInput from '../components/AddTaskInput';
import TaskItem from '../components/TaskItem';
import { addTask, getTasks, toggleTask } from '../storage/tasks';
import { formatDayLabel, todayKey } from '../utils/dates';

export default function DayScreen() {
  const [dateKey] = useState(todayKey()); // el día que estamos viendo
  const [tasks, setTasks] = useState([]); // sus pendientes

  // useEffect = "haz esto cuando la pantalla aparece (o cuando cambie dateKey)".
  // Aquí: leer del almacenamiento los pendientes del día.
  useEffect(() => {
    getTasks(dateKey).then(setTasks);
  }, [dateKey]);

  // Cada función del almacenamiento devuelve la lista nueva: la ponemos en pantalla.
  async function handleAdd(text) {
    setTasks(await addTask(dateKey, text));
  }

  async function handleToggle(id) {
    setTasks(await toggleTask(dateKey, id));
  }

  return (
    <SafeAreaView style={styles.pantalla}>
      <Text style={styles.titulo}>{formatDayLabel(dateKey)}</Text>

      <AddTaskInput onAdd={handleAdd} />

      {/* FlatList dibuja listas largas de forma eficiente */}
      <FlatList
        data={tasks}
        keyExtractor={(task) => task.id}
        renderItem={({ item }) => <TaskItem task={item} onToggle={() => handleToggle(item.id)} />}
        ListEmptyComponent={<Text style={styles.vacio}>Sin pendientes para este día</Text>}
        keyboardShouldPersistTaps="handled" // permite tocar casillas con el teclado abierto
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
  },
  titulo: {
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 16,
  },
  vacio: {
    textAlign: 'center',
    marginTop: 40,
    opacity: 0.5,
    fontSize: 16,
  },
});
