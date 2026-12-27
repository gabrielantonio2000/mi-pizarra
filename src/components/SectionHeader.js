// Título de una sección con la lupa y los ajustes a la derecha.

import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import HeaderActions from './HeaderActions';

export default function SectionHeader({ title }) {
  return (
    <View style={styles.fila}>
      <Text style={styles.titulo}>{title}</Text>
      <HeaderActions />
    </View>
  );
}

const styles = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginVertical: 12,
  },
  titulo: {
    fontFamily: fonts.chalk,
    fontSize: 34,
    color: colors.chalk,
  },
});
