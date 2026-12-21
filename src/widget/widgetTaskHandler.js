// Lo que pasa cuando Android "despierta" al widget.
//
// Android ejecuta esta función en segundo plano (aunque la app esté cerrada) cuando:
//   WIDGET_ADDED    -> pones el widget en la pantalla de inicio
//   WIDGET_UPDATE   -> toca actualizar (cada 30 min, o cuando la app lo pide)
//   WIDGET_RESIZED  -> cambias su tamaño
//   WIDGET_CLICK    -> tocas algo con una clickAction propia (aquí: 'TOGGLE')
//   WIDGET_DELETED  -> lo quitas

import { syncReminder } from '../notifications/reminders';
import { getTasks, toggleTask } from '../storage/tasks';
import { formatDayLabel, todayKey } from '../utils/dates';
import { PizarraWidget } from './PizarraWidget';

// Arma el widget con los datos de HOY (se usa aquí y desde la app).
export async function buildPizarraWidget() {
  const hoy = todayKey();
  const tasks = await getTasks(hoy);
  return <PizarraWidget dateLabel={formatDayLabel(hoy)} tasks={tasks} />;
}

export async function widgetTaskHandler({ widgetAction, clickAction, clickActionData, renderWidget }) {
  if (widgetAction === 'WIDGET_DELETED') return;

  // Tocaste un pendiente en el widget: lo marcamos/desmarcamos en el almacenamiento.
  if (widgetAction === 'WIDGET_CLICK' && clickAction === 'TOGGLE' && clickActionData?.id) {
    const hoy = todayKey();
    const lista = await toggleTask(hoy, clickActionData.id);
    // Igual que en la app: hecho -> se cancela el recordatorio; desmarcado -> se reprograma.
    await syncReminder(hoy, lista.find((t) => t.id === clickActionData.id), clickActionData.id);
  }

  // En todos los casos, volvemos a dibujar el widget con los datos actuales.
  // Como siempre usa todayKey(), al cambiar de día muestra la fecha nueva.
  renderWidget(await buildPizarraWidget());
}
