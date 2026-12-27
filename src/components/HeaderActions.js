// Los íconos de arriba a la derecha, iguales en todas las secciones: buscar y ajustes.

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { colors } from '../theme';

function Boton({ icono, nombre, ruta }) {
  return (
    <Pressable
      onPress={() => router.push(ruta)}
      hitSlop={8}
      accessibilityRole="button"
      accessibilityLabel={nombre}
    >
      <MaterialCommunityIcons name={icono} size={30} color={colors.chalk} />
    </Pressable>
  );
}

export default function HeaderActions() {
  return (
    <View style={styles.fila}>
      <Boton icono="magnify" nombre="Buscar" ruta="/buscar" />
      <Boton icono="cog-outline" nombre="Ajustes y copia de seguridad" ruta="/ajustes" />
    </View>
  );
}

const styles = StyleSheet.create({
  fila: { flexDirection: 'row', gap: 16 },
});
