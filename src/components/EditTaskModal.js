// Ventana (modal) para editar un pendiente: texto, avisos, mover de día o borrarlo.
//
// Solo se dibuja mientras hay un pendiente en edición, así que cada vez que se
// abre empieza de cero con los datos de ESE pendiente.
//
// Todo lo que cambies aquí es un "borrador": no se aplica hasta tocar "Guardar".
//
// Props:
//   task      -> el pendiente que se edita: { id, text, done, reminderTimes? }
//   dateKey   -> el día en que está el pendiente ahora (null = sin fecha)
//   onSave    -> recibe { text, reminderTimes, toKey } cuando tocas "Guardar"
//   onDelete  -> se llama cuando confirmas "Borrar"
//   onClose   -> cerrar sin cambios ("Cancelar", tocar fuera o botón atrás de Android)

import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { useState } from 'react';
import { Alert, Keyboard, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { ensureReminderPermissions, isInFuture, toTimeString } from '../notifications/reminders';
import { colors, fonts } from '../theme';
import { formatDayLabel, todayKey } from '../utils/dates';
import CalendarModal from './CalendarModal';

export default function EditTaskModal({ task, dateKey, onSave, onDelete, onClose }) {
  // Borrador local: nada de esto toca la lista hasta "Guardar".
  const [texto, setTexto] = useState(task.text);
  const [horas, setHoras] = useState(task.reminderTimes ?? []); // ["16:30", "16:40"]
  const [destino, setDestino] = useState(dateKey); // día al que irá (null = sin fecha)
  const [eligiendoDia, setEligiendoDia] = useState(false); // ¿calendario abierto?

  const sePuedeGuardar = texto.trim().length > 0;
  const seMueve = destino !== dateKey;

  // ---- Avisos ----
  function agregarHora() {
    Keyboard.dismiss(); // cerramos el teclado antes de abrir el reloj
    // El reloj empieza 10 minutos después del último aviso, o en la próxima hora en punto.
    const inicial = new Date();
    if (horas.length > 0) {
      const [h, m] = horas.at(-1).split(':').map(Number);
      inicial.setHours(h, m + 10, 0, 0);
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
        // Set quita las repetidas; sort las deja en orden
        setHoras((actuales) => [...new Set([...actuales, hora])].sort());
        await ensureReminderPermissions(); // la primera vez, Android pide permiso
      },
    });
  }

  // ---- Mover a otro día ----
  function elegirDia() {
    Keyboard.dismiss();
    setEligiendoDia(true);
  }

  // Pasa a la lista "Sin fecha". Sin día no puede haber avisos.
  function quitarFecha() {
    setDestino(null);
    setHoras([]);
  }

  function guardar() {
    if (!sePuedeGuardar) return;
    // Si lo mueves a hoy y algún aviso ya pasó, lo decimos en vez de perderlo sin más.
    const pasada = seMueve && horas.find((hora) => !isInFuture(destino, hora));
    if (pasada) {
      Alert.alert(
        'Ese aviso ya pasó',
        `Las ${pasada} de ${formatDayLabel(destino)} ya pasaron. Quita ese aviso o elige otra hora.`
      );
      return;
    }
    onSave({ text: texto, reminderTimes: horas, toKey: destino });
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

          {/* Avisos: uno por cada hora (solo si tiene día) */}
          {destino !== null && (
            <View style={styles.avisos}>
              <Text style={styles.etiquetaAvisos}>🔔 {horas.length === 0 && 'Sin avisos'}</Text>
              {horas.map((hora) => (
                <Pressable
                  key={hora}
                  onPress={() => setHoras(horas.filter((h) => h !== hora))}
                  style={styles.botonChico}
                  accessibilityLabel={`Quitar el aviso de las ${hora}`}
                >
                  <Text style={[styles.botonChicoTexto, styles.resaltado]}>{hora} ✕</Text>
                </Pressable>
              ))}
              <Pressable onPress={agregarHora} style={styles.botonChico}>
                <Text style={styles.botonChicoTexto}>{horas.length ? '＋ Otro' : 'Recordarme'}</Text>
              </Pressable>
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

      {eligiendoDia && (
        <CalendarModal
          selected={destino ?? todayKey()}
          minKey={todayKey()} // no se puede mover al pasado
          onSelect={(key) => {
            setDestino(key);
            setEligiendoDia(false);
          }}
          onClose={() => setEligiendoDia(false)}
        />
      )}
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
  avisos: {
    flexDirection: 'row',
    flexWrap: 'wrap', // si no caben, siguen en otra línea
    alignItems: 'center',
    gap: 8,
  },
  etiquetaAvisos: {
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
