// Base de todas las pantallas: pared, marco de madera y pizarrón.
//
// edges -> lados donde hay que respetar las barras del teléfono. En las secciones
//          con menú abajo no se incluye "bottom", porque el menú ya lo respeta.

import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors } from '../theme';
import ChalkboardFrame from './ChalkboardFrame';

export default function Screen({ children, edges = ['top', 'left', 'right'] }) {
  return (
    <SafeAreaView style={styles.pantalla} edges={edges}>
      <ChalkboardFrame>{children}</ChalkboardFrame>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    flex: 1,
    padding: 10,
    backgroundColor: colors.wall,
  },
});
