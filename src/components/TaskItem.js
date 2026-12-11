// Un pendiente de la lista: casilla + texto.
//
// Props (los datos que recibe desde la pantalla):
//   task      -> { id, text, done }
//   onToggle  -> función que se llama al tocar la casilla
//   readOnly  -> true en días pasados: sin casilla y sin poder tocar nada

import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function TaskItem({ task, onToggle, readOnly = false }) {
  return (
    <View style={styles.fila}>
      {/* En días pasados NO dibujamos la casilla: solo el texto. */}
      {!readOnly && (
        // Pressable = cualquier cosa que se pueda tocar
        <Pressable
          onPress={onToggle}
          hitSlop={10} // agranda la zona táctil 10px alrededor, más fácil de tocar
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.done }}
        >
          <Text style={styles.casilla}>{task.done ? '☑' : '☐'}</Text>
        </Pressable>
      )}

      {/* Si está hecho, se le aplica también el estilo "hecho" (tachado) */}
      <Text style={[styles.texto, task.done && styles.hecho]}>{task.text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row', // casilla y texto uno al lado del otro
    alignItems: 'center',
    paddingVertical: 10,
    gap: 12,
  },
  casilla: {
    fontSize: 26,
  },
  texto: {
    flex: 1, // el texto ocupa todo el ancho que sobra
    fontSize: 18,
  },
  hecho: {
    textDecorationLine: 'line-through',
    opacity: 0.5,
  },
});
