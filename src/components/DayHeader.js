// Encabezado con la fecha y la navegación entre días:   ◀  Jueves 10 dic  ▶
//                                              (calendario)  [ Hoy ]   (lupa y ajustes)
// Props:
//   label     -> texto de la fecha, ej. "Jueves 10 dic"
//   isToday   -> true si estamos viendo hoy (entonces el botón "Hoy" se apaga)
//   onPrev    -> tocar ◀
//   onNext    -> tocar ▶
//   onToday   -> tocar "Hoy"
//   onCalendar -> tocar la fecha o el ícono de calendario

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import HeaderActions from './HeaderActions';

export default function DayHeader({ label, isToday, onPrev, onNext, onToday, onCalendar }) {
  return (
    <View style={styles.contenedor}>
      <View style={styles.fila}>
        <Pressable onPress={onPrev} hitSlop={16} accessibilityLabel="Día anterior">
          <Text style={styles.flecha}>◀</Text>
        </Pressable>

        <Pressable onPress={onCalendar}>
          <Text style={styles.fecha}>{label}</Text>
        </Pressable>

        <Pressable onPress={onNext} hitSlop={16} accessibilityLabel="Día siguiente">
          <Text style={styles.flecha}>▶</Text>
        </Pressable>
      </View>

      <View style={styles.filaHoy}>
        <Pressable
          onPress={onCalendar}
          style={styles.calendario}
          hitSlop={14}
          accessibilityRole="button"
          accessibilityLabel="Abrir calendario"
        >
          <MaterialCommunityIcons name="calendar-month" size={30} color={colors.chalkYellow} />
        </Pressable>
        {/* disabled: si ya estamos en hoy, el botón no hace nada y se ve apagado */}
        <Pressable
          onPress={onToday}
          disabled={isToday}
          style={[styles.botonHoy, isToday && styles.apagado]}
        >
          <Text style={styles.botonHoyTexto}>Hoy</Text>
        </Pressable>
        <View style={styles.lupa}>
          <HeaderActions />
        </View>
      </View>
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
  filaHoy: {
    alignSelf: 'stretch',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calendario: {
    position: 'absolute',
    left: 4,
  },
  lupa: {
    position: 'absolute', // a la derecha, sin descentrar el botón "Hoy"
    right: 4,
  },
  flecha: {
    fontSize: 26,
    paddingHorizontal: 8,
    color: colors.chalk,
  },
  fecha: {
    fontFamily: fonts.chalk,
    fontSize: 34,
    color: colors.chalk,
  },
  botonHoy: {
    paddingHorizontal: 18,
    paddingVertical: 2,
    borderRadius: 14,
    borderWidth: 2,
    borderColor: colors.chalkYellow,
  },
  apagado: {
    opacity: 0.25,
  },
  botonHoyTexto: {
    fontFamily: fonts.chalk,
    fontSize: 20,
    color: colors.chalkYellow,
  },
});
