// Campo de texto para agregar un pendiente nuevo.
//
// Props:
//   onAdd -> función que recibe el texto escrito cuando presionas "Agregar"
//   ref   -> permite a la pantalla poner el foco en el campo (abrir el teclado)

import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { colors, fonts } from '../theme';

export default function AddTaskInput({ onAdd, ref }) {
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
        ref={ref}
        style={styles.campo}
        value={texto}
        onChangeText={setTexto} // cada letra que escribes actualiza "texto"
        placeholder="Escribe un pendiente…"
        placeholderTextColor={colors.chalkDim}
        cursorColor={colors.chalk}
        selectionColor={colors.chalkDim}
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
    borderBottomWidth: 2, // solo una línea abajo, como un renglón dibujado con tiza
    borderBottomColor: colors.chalkDim,
    paddingHorizontal: 4,
    fontFamily: fonts.chalk,
    fontSize: 22,
    color: colors.chalk,
  },
  boton: {
    width: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 24,
    borderWidth: 2,
    borderColor: colors.chalk,
  },
  botonTexto: {
    fontSize: 24,
    color: colors.chalk,
  },
});
