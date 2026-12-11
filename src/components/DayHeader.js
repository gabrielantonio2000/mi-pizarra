// Encabezado con la fecha y la navegación entre días:   ◀  Jueves 10 dic  ▶
//                                                            [ Hoy ]
// Props:
//   label     -> texto de la fecha, ej. "Jueves 10 dic"
//   isToday   -> true si estamos viendo hoy (entonces el botón "Hoy" se apaga)
//   onPrev    -> tocar ◀
//   onNext    -> tocar ▶
//   onToday   -> tocar "Hoy"

import { Pressable, StyleSheet, Text, View } from 'react-native';

export default function DayHeader({ label, isToday, onPrev, onNext, onToday }) {
  return (
    <View style={styles.contenedor}>
      <View style={styles.fila}>
        <Pressable onPress={onPrev} hitSlop={16} accessibilityLabel="Día anterior">
          <Text style={styles.flecha}>◀</Text>
        </Pressable>

        <Text style={styles.fecha}>{label}</Text>

        <Pressable onPress={onNext} hitSlop={16} accessibilityLabel="Día siguiente">
          <Text style={styles.flecha}>▶</Text>
        </Pressable>
      </View>

      {/* disabled: si ya estamos en hoy, el botón no hace nada y se ve apagado */}
      <Pressable
        onPress={onToday}
        disabled={isToday}
        style={[styles.botonHoy, isToday && styles.apagado]}
      >
        <Text style={styles.botonHoyTexto}>Hoy</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    marginVertical: 12,
    gap: 8,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between', // flechas a los lados, fecha al centro
    alignSelf: 'stretch',
  },
  flecha: {
    fontSize: 28,
    paddingHorizontal: 8,
  },
  fecha: {
    fontSize: 26,
    fontWeight: 'bold',
  },
  botonHoy: {
    paddingHorizontal: 16,
    paddingVertical: 4,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#999',
  },
  apagado: {
    opacity: 0.3,
  },
  botonHoyTexto: {
    fontSize: 16,
  },
});
