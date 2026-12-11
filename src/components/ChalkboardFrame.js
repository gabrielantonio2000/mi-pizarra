// Marco de madera con el pizarrón verde adentro y una repisa con tiza abajo.
//
// Uso:
//   <ChalkboardFrame>
//     ...lo que quieras dentro del pizarrón...
//   </ChalkboardFrame>
//
// "children" es lo que va entre las etiquetas de apertura y cierre.

import { StyleSheet, View } from 'react-native';

import { colors } from '../theme';

export default function ChalkboardFrame({ children }) {
  return (
    <View style={styles.madera}>
      <View style={styles.pizarron}>{children}</View>

      {/* Repisa de madera con un trozo de tiza */}
      <View style={styles.repisa}>
        <View style={styles.tiza} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  madera: {
    flex: 1,
    backgroundColor: colors.wood,
    borderWidth: 3,
    borderColor: colors.woodDark,
    borderRadius: 10,
    padding: 12,
    paddingBottom: 0,
    // sombra (elevation es la sombra en Android)
    elevation: 8,
  },
  pizarron: {
    flex: 1,
    backgroundColor: colors.board,
    borderWidth: 4,
    borderColor: colors.woodDark, // filo oscuro entre madera y pizarrón
    borderRadius: 4,
    paddingHorizontal: 16,
  },
  repisa: {
    height: 22,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingRight: 40,
    borderTopWidth: 2,
    borderTopColor: colors.woodLight, // brillo en el borde de la repisa
    marginTop: 8,
  },
  tiza: {
    width: 36,
    height: 8,
    borderRadius: 3,
    backgroundColor: colors.chalk,
  },
});
