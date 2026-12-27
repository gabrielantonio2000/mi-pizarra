// Un pendiente de la lista: casilla + texto.
//
// Props (los datos que recibe desde la pantalla):
//   task      -> { id, text, done, reminderTimes? }
//   onToggle  -> función que se llama al tocar la casilla
//   onEdit    -> función que se llama al tocar el texto (abre la ventana de edición)
//   readOnly  -> true en días pasados: sin casilla y sin poder tocar nada

import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';

export default function TaskItem({ task, onToggle, onEdit, readOnly = false }) {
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

      {/* Tocar el texto abre la edición (en días pasados queda desactivado).
          Si está hecho, se le aplica también el estilo "hecho" (tachado). */}
      <Pressable style={styles.zonaTexto} onPress={onEdit} disabled={readOnly}>
        <Text style={[styles.texto, task.done && styles.hecho]}>{task.text}</Text>
      </Pressable>

      {/* Horas de los avisos, si tiene (tenue si ya está hecho) */}
      {task.reminderTimes && (
        <Text style={[styles.recordatorio, task.done && styles.recordatorioHecho]}>
          🔔 {task.reminderTimes.join('\n')}
        </Text>
      )}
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
    color: colors.chalk,
  },
  zonaTexto: {
    flex: 1, // la zona tocable ocupa todo el ancho que sobra
  },
  texto: {
    fontFamily: fonts.chalk,
    fontSize: 22,
    color: colors.chalk,
  },
  hecho: {
    textDecorationLine: 'line-through',
    color: colors.chalkDim,
  },
  recordatorio: {
    fontFamily: fonts.chalk,
    fontSize: 17,
    textAlign: 'right',
    color: colors.chalkYellow,
  },
  recordatorioHecho: {
    opacity: 0.4,
  },
});
