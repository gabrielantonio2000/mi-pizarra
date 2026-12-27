// La app: Expo Router arma las pantallas a partir de los archivos de src/app.
import 'expo-router/entry';

import { registerWidgetTaskHandler } from 'react-native-android-widget';

import './src/notifications/acciones';
import { widgetTaskHandler } from './src/widget/widgetTaskHandler';

// El widget: Android llama a este manejador en segundo plano, aunque la app esté cerrada.
registerWidgetTaskHandler(widgetTaskHandler);
