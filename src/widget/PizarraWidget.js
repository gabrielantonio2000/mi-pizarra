// Cómo se ve el widget de la pantalla de inicio.
//
// OJO: aquí NO se usan View/Text de React Native. Android dibuja los widgets con
// piezas propias, y react-native-android-widget nos da componentes equivalentes:
//   FlexWidget  ~ View      TextWidget ~ Text      ListWidget ~ lista con scroll
//
// Los toques se describen con "clickAction":
//   'OPEN_APP'  -> abre la app
//   'OPEN_URI'  -> abre un enlace (lo usamos para abrir la app lista para escribir)
//   'TOGGLE'    -> acción nuestra: la recibe widgetTaskHandler.js y marca el pendiente

import { FlexWidget, ListWidget, TextWidget } from 'react-native-android-widget';

import { colors, fonts } from '../theme';

export const WIDGET_NAME = 'Pizarra';
export const NEW_TASK_URI = 'mipizarra://nuevo';

// El próximo aviso y cuántos hay después: "🔔 16:30 +1"
function textoAvisos(horas) {
  const ahora = new Date().toTimeString().slice(0, 5); // "16:05"
  const proximas = horas.filter((hora) => hora > ahora);
  if (proximas.length === 0) return `🔔 ${horas.at(-1)}`;
  return `🔔 ${proximas[0]}${proximas.length > 1 ? ` +${proximas.length - 1}` : ''}`;
}

export function PizarraWidget({ dateLabel, tasks }) {
  return (
    // Marco de madera
    <FlexWidget
      style={{
        height: 'match_parent',
        width: 'match_parent',
        backgroundColor: colors.wood,
        borderRadius: 18,
        padding: 8,
      }}
    >
      {/* Pizarrón */}
      <FlexWidget
        style={{
          height: 'match_parent',
          width: 'match_parent',
          backgroundColor: colors.board,
          borderRadius: 10,
          borderWidth: 3,
          borderColor: colors.woodDark,
          paddingHorizontal: 14,
          paddingVertical: 8,
          flexDirection: 'column',
        }}
      >
        {/* Encabezado: fecha (abre la app) + botón ＋ (abre la app para escribir) */}
        <FlexWidget
          style={{ width: 'match_parent', flexDirection: 'row', alignItems: 'center' }}
        >
          <TextWidget
            text={dateLabel}
            clickAction="OPEN_APP"
            accessibilityLabel="Abrir Recordatorios"
            style={{ flex: 1, fontFamily: fonts.chalk, fontSize: 24, color: colors.chalk }}
          />
          <TextWidget
            text="＋"
            clickAction="OPEN_URI"
            clickActionData={{ uri: NEW_TASK_URI }}
            accessibilityLabel="Agregar pendiente"
            style={{
              fontSize: 22,
              color: colors.chalk,
              paddingHorizontal: 12,
              paddingVertical: 2,
              borderWidth: 2,
              borderColor: colors.chalk,
              borderRadius: 16,
            }}
          />
        </FlexWidget>

        {/* Lista de pendientes de hoy */}
        {tasks.length === 0 ? (
          <TextWidget
            text="Sin pendientes hoy"
            clickAction="OPEN_URI"
            clickActionData={{ uri: NEW_TASK_URI }}
            style={{ marginTop: 12, fontFamily: fonts.chalk, fontSize: 18, color: colors.chalkDim }}
          />
        ) : (
          <ListWidget style={{ height: 'match_parent', width: 'match_parent', marginTop: 6 }}>
            {tasks.map((task) => (
              <FlexWidget
                key={task.id}
                clickAction="TOGGLE"
                clickActionData={{ id: task.id }}
                accessibilityLabel={`${task.done ? 'Desmarcar' : 'Marcar'} ${task.text}`}
                style={{
                  width: 'match_parent',
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 4,
                  flexGap: 10,
                }}
              >
                <TextWidget
                  text={task.done ? '☑' : '☐'}
                  style={{ fontSize: 20, color: task.done ? colors.chalkDim : colors.chalk }}
                />
                <TextWidget
                  text={task.text}
                  maxLines={2}
                  truncate="END"
                  style={{
                    flex: 1,
                    fontFamily: fonts.chalk,
                    fontSize: 19,
                    // El widget no permite texto tachado: los hechos van en tiza tenue
                    color: task.done ? colors.chalkDim : colors.chalk,
                  }}
                />
                {task.reminderTimes && !task.done && (
                  <TextWidget
                    text={textoAvisos(task.reminderTimes)}
                    style={{ fontFamily: fonts.chalk, fontSize: 16, color: colors.chalkYellow }}
                  />
                )}
              </FlexWidget>
            ))}
          </ListWidget>
        )}
      </FlexWidget>
    </FlexWidget>
  );
}
