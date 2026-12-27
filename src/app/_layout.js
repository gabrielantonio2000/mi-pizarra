// Raíz de la app: lo que comparten todas las pantallas.
//
// Expo Router convierte cada archivo de src/app en una pantalla. Los archivos de aquí
// son cortos a propósito: el contenido de cada pantalla está en src/screens.

import { PatrickHand_400Regular, useFonts } from '@expo-google-fonts/patrick-hand';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { AppState, View } from 'react-native';

import { setupNotifications, syncAllReminders } from '../notifications/reminders';
import { alCambiar, avisarCambio } from '../storage/db';
import { getAllTasks } from '../storage/tasks';
import { colors } from '../theme';
import { updateWidget } from '../widget/updateWidget';

// Cómo se muestran los recordatorios si llegan con la app abierta.
setupNotifications();

// Aunque se entre por un enlace, "atrás" siempre vuelve al menú de secciones.
export const unstable_settings = { anchor: '(tabs)' };

export default function RootLayout() {
  // Carga la fuente tipo tiza. "cargada" pasa a true cuando está lista.
  const [cargada] = useFonts({ PatrickHand_400Regular });

  // El widget se actualiza al abrir la app y después de cualquier cambio.
  // Al volver a la app releemos todo, por si el widget cambió algo o ya es otro día.
  useEffect(() => {
    updateWidget();
    const dejarDeEscuchar = alCambiar(updateWidget);
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado === 'active') avisarCambio();
    });
    return () => {
      dejarDeEscuchar();
      suscripcion.remove();
    };
  }, []);

  // Repasa los recordatorios una vez al abrir la app (ver syncAllReminders).
  useEffect(() => {
    getAllTasks()
      .then(syncAllReminders)
      .catch((error) => console.warn('No se pudieron repasar los recordatorios', error));
  }, []);

  // Mientras carga (es casi instantáneo) mostramos solo el fondo.
  if (!cargada) {
    return <View style={{ flex: 1, backgroundColor: colors.wall }} />;
  }

  return (
    <>
      <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.wall } }}>
        {/* dangerouslySingular: nunca abrir dos copias del menú de secciones */}
        <Stack.Screen name="(tabs)" dangerouslySingular />
        <Stack.Screen name="nota" />
        <Stack.Screen name="buscar" options={{ animation: 'fade' }} />
      </Stack>
      {/* "light" = iconos blancos en la barra de estado (hora, batería) */}
      <StatusBar style="light" />
    </>
  );
}
