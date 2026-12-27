// La app llama a esta función después de cada cambio para que el widget
// muestre lo mismo que la app sin esperar los 30 minutos de Android.

import { Platform } from 'react-native';
import { requestWidgetUpdate } from 'react-native-android-widget';

import { WIDGET_NAME } from './PizarraWidget';
import { buildPizarraWidget } from './widgetTaskHandler';

export function updateWidget() {
  if (Platform.OS !== 'android') return Promise.resolve();
  // Si no hay ningún widget en la pantalla de inicio, simplemente no hace nada.
  return requestWidgetUpdate({
    widgetName: WIDGET_NAME,
    renderWidget: () => buildPizarraWidget(),
  }).catch((error) => console.warn('No se pudo actualizar el widget', error));
}
