// Barra de arriba de las pantallas que se abren encima: volver, título y (opcional) borrar.

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';

export default function BackBar({ title, onDelete }) {
  return (
    <View style={styles.barra}>
      <Pressable onPress={() => router.back()} hitSlop={14} accessibilityLabel="Volver">
        <MaterialCommunityIcons name="arrow-left" size={30} color={colors.chalk} />
      </Pressable>
      <Text style={styles.titulo}>{title}</Text>
      {onDelete && (
        <Pressable onPress={onDelete} hitSlop={14} accessibilityLabel="Borrar">
          <MaterialCommunityIcons name="trash-can-outline" size={28} color={colors.chalkRed} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', gap: 14, marginVertical: 12 },
  titulo: { flex: 1, fontFamily: fonts.chalk, fontSize: 28, color: colors.chalk },
});
