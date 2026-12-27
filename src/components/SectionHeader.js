// Título de una sección con la lupa a la derecha.

import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts } from '../theme';
import SearchButton from './SearchButton';

export default function SectionHeader({ title }) {
  return (
    <View style={styles.fila}>
      <Text style={styles.titulo}>{title}</Text>
      <SearchButton />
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
