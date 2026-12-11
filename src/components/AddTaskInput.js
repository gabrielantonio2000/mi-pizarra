// Campo de texto para agregar un pendiente nuevo.
//
// Props:
//   onAdd -> función que recibe el texto escrito cuando presionas "Agregar"

import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

export default function AddTaskInput({ onAdd }) {
  // "texto" es lo que hay escrito; "setTexto" lo cambia y redibuja el componente.
  const [texto, setTexto] = useState('');

  function agregar() {
    if (!texto.trim()) return; // no agregamos pendientes vacíos
    onAdd(texto);
    setTexto(''); // limpiamos el campo para escribir el siguiente
  }

  return (
    <View style={styles.contenedor}>
      <TextInput
        style={styles.campo}
        value={texto}
        onChangeText={setTexto} // cada letra que escribes actualiza "texto"
        placeholder="Escribe un pendiente…"
        returnKeyType="done"
        onSubmitEditing={agregar} // la tecla "Listo" del teclado también agrega
        submitBehavior="submit" // el teclado no se cierra: puedes escribir varios seguidos
      />
      <Pressable style={styles.boton} onPress={agregar}>
        <Text style={styles.botonTexto}>＋</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 8,
  },
  campo: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#999',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontSize: 18,
  },
  boton: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    backgroundColor: '#ddd',
  },
  botonTexto: {
    fontSize: 24,
  },
});
