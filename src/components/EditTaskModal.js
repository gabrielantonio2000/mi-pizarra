// Ventana (modal) para editar un pendiente: texto, recordatorio, mover de día o borrarlo.
//
// Solo se dibuja mientras hay un pendiente en edición, así que cada vez que se
// abre empieza de cero con los datos de ESE pendiente.
//
// Todo lo que cambies aquí es un "borrador": no se aplica hasta tocar "Guardar".
//
// Props:
//   task      -> el pendiente que se edita: { id, text, done, reminderTime? }
//   dateKey   -> el día en que está el pendiente ahora (null = sin fecha)
//   onSave    -> recibe { text, reminderTime, toKey } cuando tocas "Guardar"
//   onDelete  -> se llama cuando confirmas "Borrar"
//   onClose   -> cerrar sin cambios ("Cancelar", tocar fuera o botón atrás de Android)

import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Alert, Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ensureReminderPermissions, isInFuture, reminderDate, toTimeString } from '../notifications/reminders';
import { colors, fonts } from '../theme';
import { formatDayLabel, fromDateKey, toDateKey, todayKey } from '../utils/dates';

export default function EditTaskModal({ task, dateKey, onSave, onDelete, onClose }) {
  // Borrador local: nada de esto toca la lista hasta "Guardar".
  const [texto, setTexto] = useState(task.text);
  const [reminderTime, setReminderTime] = useState(task.reminderTime ?? null); // "18:00" o null
  const [destino, setDestino] = useState(dateKey); // día al que irá (null = sin fecha)

  const sePuedeGuardar = texto.trim().length > 0;
  const seMueve = destino !== dateKey;

  // ---- Recordatorio ----
  function elegirHora() {
    Keyboard.dismiss(); // cerramos el teclado antes de abrir el reloj
    // Hora inicial del reloj: la que ya tenía, o la próxima hora en punto.
    let inicial = new Date();
    if (reminderTime) {
      inicial = reminderDate(destino, reminderTime);
    } else {
      inicial.setHours(inicial.getHours() + 1, 0, 0, 0);
    }

    DateTimePickerAndroid.open({
      value: inicial,
      mode: 'time',
      is24Hour: true,
      onValueChange: async (_evento, fecha) => {
        const hora = toTimeString(fecha);
        if (!isInFuture(destino, hora)) {
          Alert.alert('Esa hora ya pasó', `Elige una hora posterior para ${formatDayLabel(destino)}.`);
          return;
        }
        setReminderTime(hora);
        await ensureReminderPermissions(); // la primera vez, Android pide permiso
      },
    });
  }

  // ---- Mover a otro día ----
  function elegirDia() {
    Keyboard.dismiss();
    DateTimePickerAndroid.open({
      value: fromDateKey(destino ?? todayKey()),
      mode: 'date',
      minimumDate: fromDateKey(todayKey()), // no se puede mover al pasado
      onValueChange: (_evento, fecha) => setDestino(toDateKey(fecha)),
    });
  }

  // Pasa a la lista "Sin fecha". Sin día no puede haber recordatorio.
  function quitarFecha() {
    setDestino(null);
    setReminderTime(null);
  }

  function guardar() {
    if (!sePuedeGuardar) return;
    // Si lo mueves a hoy y la hora del recordatorio ya pasó, avisamos en vez de perderlo.
    if (reminderTime && !isInFuture(destino, reminderTime)) {
      Alert.alert(
        'El recordatorio ya pasó',
        `Las ${reminderTime} de ${formatDayLabel(destino)} ya pasaron. Cambia la hora o quita el recordatorio.`
      );
      return;
    }
    onSave({ text: texto, reminderTime, toKey: destino });
  }

  // Borrar no se puede deshacer, así que preguntamos antes.
  function confirmarBorrar() {
    Alert.alert('Borrar pendiente', `¿Seguro que quieres borrar "${task.text}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Borrar', style: 'destructive', onPress: onDelete },
    ]);
  }

  return (
    <Modal
      transparent // deja ver la pantalla de atrás, oscurecida
      animationType="fade"
      visible
      onRequestClose={onClose} // botón/gesto "atrás" de Android
    >
      {/* Fondo oscuro: tocarlo cierra la ventana */}
      <Pressable style={styles.fondo} onPress={onClose}>
        {/* La tarjeta. Este Pressable vacío evita que tocar DENTRO cierre la ventana. */}
        <Pressable style={styles.tarjeta} onPress={() => {}}>
          <Text style={styles.titulo}>Editar pendiente</Text>

          <TextInput
            style={styles.campo}
            value={texto}
            onChangeText={setTexto}
            autoFocus // abre el teclado al aparecer
            multiline
            selectTextOnFocus
            cursorColor={colors.chalk}
            selectionColor={colors.chalkDim}
          />

          {/* Fila del recordatorio (solo si tiene día) */}
          {destino !== null && (
            <View style={styles.fila}>
              <Text style={styles.etiqueta}>🔔 {reminderTime ?? 'Sin recordatorio'}</Text>
              <View style={styles.derecha}>
                <Pressable onPress={elegirHora} style={styles.botonChico}>
                  <Text style={styles.botonChicoTexto}>{reminderTime ? 'Cambiar' : 'Recordarme'}</Text>
                </Pressable>
                {reminderTime && (
                  <Pressable onPress={() => setReminderTime(null)} style={styles.botonChico}>
                    <Text style={styles.botonChicoTexto}>Quitar</Text>
                  </Pressable>
                )}
              </View>
            </View>
          )}

          {/* Fila del día */}
          <View style={styles.fila}>
            <Text style={[styles.etiqueta, seMueve && styles.resaltado]}>
              📅 {destino === null ? 'Sin fecha' : formatDayLabel(destino)}
            </Text>
            <View style={styles.derecha}>
              <Pressable onPress={elegirDia} style={styles.botonChico}>
                <Text style={styles.botonChicoTexto}>
                  {destino === null ? 'Poner fecha' : 'Mover'}
                </Text>
              </Pressable>
              {destino !== null && (
                <Pressable onPress={quitarFecha} style={styles.botonChico}>
                  <Text style={styles.botonChicoTexto}>Quitar</Text>
                </Pressable>
              )}
            </View>
          </View>
          {seMueve && <Text style={styles.nota}>Se moverá al guardar</Text>}

          <View style={styles.botones}>
            <Pressable onPress={confirmarBorrar} style={[styles.boton, styles.borrar]}>
              <Text style={[styles.botonTexto, styles.borrarTexto]}>Borrar</Text>
            </Pressable>

            <View style={styles.derecha}>
              <Pressable onPress={onClose} style={styles.boton}>
                <Text style={styles.botonTexto}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={guardar}
                disabled={!sePuedeGuardar}
                style={[styles.boton, styles.guardar, !sePuedeGuardar && styles.apagado]}
              >
                <Text style={[styles.botonTexto, styles.guardarTexto]}>Guardar</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    backgroundColor: colors.overlay,
    justifyContent: 'flex-start', // la tarjeta arriba, para que el teclado no la tape
    paddingTop: 100,
    paddingHorizontal: 20,
  },
  tarjeta: {
    backgroundColor: colors.boardDark,
    borderWidth: 8, // marco de madera
    borderColor: colors.wood,
    borderRadius: 10,
    padding: 20,
    gap: 14,
  },
  titulo: {
    fontFamily: fonts.chalk,
    fontSize: 26,
    color: colors.chalk,
  },
  campo: {
    borderWidth: 2,
    borderColor: colors.chalkDim,
    borderRadius: 8,
    padding: 12,
    fontFamily: fonts.chalk,
    fontSize: 22,
    color: colors.chalk,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  fila: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  etiqueta: {
    flex: 1,
    fontFamily: fonts.chalk,
    fontSize: 20,
    color: colors.chalk,
  },
  resaltado: {
    color: colors.chalkYellow,
  },
  nota: {
    marginTop: -8,
    fontFamily: fonts.chalk,
    fontSize: 16,
    color: colors.chalkYellow,
  },
  botonChico: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.chalkDim,
  },
  botonChicoTexto: {
    fontFamily: fonts.chalk,
    fontSize: 17,
    color: colors.chalk,
  },
  botones: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 4,
  },
  derecha: {
    flexDirection: 'row',
    gap: 8,
  },
  boton: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 8,
  },
  botonTexto: {
    fontFamily: fonts.chalk,
    fontSize: 20,
    color: colors.chalk,
  },
  borrar: {
    borderWidth: 2,
    borderColor: colors.chalkRed,
  },
  borrarTexto: {
    color: colors.chalkRed,
  },
  guardar: {
    backgroundColor: colors.chalk,
  },
  guardarTexto: {
    color: colors.boardDark, // texto verde sobre botón de tiza
  },
  apagado: {
    opacity: 0.4,
  },
});
