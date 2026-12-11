import { PatrickHand_400Regular, useFonts } from '@expo-google-fonts/patrick-hand';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import DayScreen from './src/screens/DayScreen';
import { colors } from './src/theme';

export default function App() {
  // Carga la fuente tipo tiza. "cargada" pasa a true cuando está lista.
  const [cargada] = useFonts({ PatrickHand_400Regular });

  // Mientras carga (es casi instantáneo) mostramos solo el fondo.
  if (!cargada) {
    return <View style={{ flex: 1, backgroundColor: colors.wall }} />;
  }

  return (
    <SafeAreaProvider>
      <DayScreen />
      {/* "light" = iconos blancos en la barra de estado (hora, batería) */}
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
