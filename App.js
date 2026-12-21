import { PatrickHand_400Regular, useFonts } from '@expo-google-fonts/patrick-hand';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { setupNotifications } from './src/notifications/reminders';
import DayScreen from './src/screens/DayScreen';
import { colors } from './src/theme';
import { NEW_TASK_URI } from './src/widget/PizarraWidget';

// Cómo se muestran los recordatorios si llegan con la app abierta.
setupNotifications();

export default function App() {
  // Carga la fuente tipo tiza. "cargada" pasa a true cuando está lista.
  const [cargada] = useFonts({ PatrickHand_400Regular });

  // Cada vez que llega el enlace del ＋ del widget, sumamos 1.
  // DayScreen ve el cambio y abre el teclado en Hoy.
  const [newTaskSignal, setNewTaskSignal] = useState(0);

  useEffect(() => {
    function revisarEnlace(url) {
      if (url?.startsWith(NEW_TASK_URI)) setNewTaskSignal((n) => n + 1);
    }
    // La app estaba cerrada y se abrió desde el ＋
    Linking.getInitialURL().then(revisarEnlace);
    // La app ya estaba abierta (en segundo plano) y tocaste el ＋
    const suscripcion = Linking.addEventListener('url', (evento) => revisarEnlace(evento.url));
    return () => suscripcion.remove();
  }, []);

  // Mientras carga (es casi instantáneo) mostramos solo el fondo.
  if (!cargada) {
    return <View style={{ flex: 1, backgroundColor: colors.wall }} />;
  }

  return (
    <SafeAreaProvider>
      <DayScreen newTaskSignal={newTaskSignal} />
      {/* "light" = iconos blancos en la barra de estado (hora, batería) */}
      <StatusBar style="light" />
    </SafeAreaProvider>
  );
}
