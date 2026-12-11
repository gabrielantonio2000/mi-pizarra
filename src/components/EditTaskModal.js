// Ventana (modal) para editar el texto de un pendiente o borrarlo.
//
// Solo se dibuja mientras hay un pendiente en edición, así que cada vez que se
// abre empieza de cero con el texto de ESE pendiente.
//
// Props:
//   task      -> el pendiente que se edita: { id, text, done }
//   onSave    -> recibe el texto nuevo cuando tocas "Guardar"
//   onDelete  -> se llama cuando confirmas "Borrar"
//   onClose   -> cerrar sin cambios ("Cancelar", tocar fuera o botón atrás de Android)

import { useState } from 'react';
import { Alert, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export default function EditTaskModal({ task, onSave, onDelete, onClose }) {
  // Copia local del texto: lo que escribes aquí no toca la lista hasta "Guardar".
  const [texto, setTexto] = useState(task.text);
  const sePuedeGuardar = texto.trim().length > 0;

  function guardar() {
    if (sePuedeGuardar) onSave(texto);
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
          />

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
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-start', // la tarjeta arriba, para que el teclado no la tape
    paddingTop: 120,
    paddingHorizontal: 20,
  },
  tarjeta: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    gap: 16,
  },
  titulo: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  campo: {
    borderWidth: 1,
    borderColor: '#999',
    borderRadius: 8,
    padding: 12,
    fontSize: 18,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  botones: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
    fontSize: 16,
  },
  borrar: {
    borderWidth: 1,
    borderColor: '#c0392b',
  },
  borrarTexto: {
    color: '#c0392b',
  },
  guardar: {
    backgroundColor: '#333',
  },
  guardarTexto: {
    color: '#fff',
  },
  apagado: {
    opacity: 0.4,
  },
});
