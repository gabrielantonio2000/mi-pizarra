// El menú de abajo. Cada <Tabs.Screen> es un archivo de esta carpeta.
// Para agregar una sección: crea su archivo aquí y añade su línea a la lista.

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { Tabs } from 'expo-router';

import { colors, fonts } from '../../theme';

const icono = (name) =>
  function Icono({ color, size }) {
    return <MaterialCommunityIcons name={name} color={color} size={size} />;
  };

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false, // cada pantalla dibuja su propio título
        tabBarHideOnKeyboard: true,
        tabBarActiveTintColor: colors.chalkYellow,
        tabBarInactiveTintColor: colors.chalkSoft,
        tabBarStyle: { backgroundColor: colors.woodDark, borderTopColor: colors.wood },
        tabBarLabelStyle: { fontFamily: fonts.chalk, fontSize: 15 },
        sceneStyle: { backgroundColor: colors.wall },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Días', tabBarIcon: icono('calendar-today') }} />
      <Tabs.Screen
        name="sin-fecha"
        options={{ title: 'Sin fecha', tabBarIcon: icono('format-list-checks') }}
      />
      <Tabs.Screen
        name="libreta"
        options={{ title: 'Libreta', tabBarIcon: icono('notebook-outline') }}
      />
      <Tabs.Screen
        name="cumples"
        options={{ title: 'Cumpleaños', tabBarIcon: icono('cake-variant-outline') }}
      />
    </Tabs>
  );
}
