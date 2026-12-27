// Una nota abierta. Se guarda sola: no hay botón "Guardar".
//
// Se guarda medio segundo después de que dejas de escribir, y también al salir
// de la nota o de la app. Una nota nueva sin texto no se guarda.

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, AppState, KeyboardAvoidingView, Pressable, StyleSheet, TextInput, View } from 'react-native';

import Screen from '../components/Screen';
import { deleteNote, getNote, saveNote } from '../storage/notes';
import { colors, fonts } from '../theme';
import { nuevoId } from '../utils/ids';

export default function NotaScreen() {
  const { id: idExistente } = useLocalSearchParams();
  const [id] = useState(idExistente ?? nuevoId());
  const [nota, setNota] = useState(idExistente ? null : { title: '', body: '' }); // null = cargando

  // Lo que falta guardar (o null si está todo guardado). Es un ref y no un estado
  // porque cambiarlo no debe redibujar la pantalla.
  const pendiente = useRef(null);
  const reloj = useRef(null);
  const yaGuardada = useRef(false); // ¿ya se guardó algo de esta nota nueva?

  useEffect(() => {
    if (!idExistente) return;
    getNote(idExistente).then(
      (guardada) => (guardada ? setNota(guardada) : router.back()),
      () => {
        Alert.alert('No se pudo abrir la nota', 'Vuelve a intentarlo.');
        router.back();
      }
    );
  }, [idExistente]);

  function guardarYa() {
    clearTimeout(reloj.current);
    const cambios = pendiente.current;
    if (!cambios) return;
    pendiente.current = null;
    saveNote({ id, ...cambios }).catch((error) => {
      console.warn('No se pudo guardar la nota', error);
      pendiente.current ??= cambios; // se reintenta con el próximo cambio o al salir
      Alert.alert('No se pudo guardar la nota', 'Copia el texto antes de salir, por si acaso.');
    });
  }

  function cambiar(cambio) {
    const nueva = { title: nota.title, body: nota.body, ...cambio };
    setNota(nueva);
    const vacia = !nueva.title.trim() && !nueva.body.trim();
    // Nota nueva y sin texto: no hay nada que guardar todavía.
    if (vacia && !idExistente && !yaGuardada.current) {
      pendiente.current = null;
      return;
    }
    yaGuardada.current = true;
    pendiente.current = nueva;
    clearTimeout(reloj.current);
    reloj.current = setTimeout(guardarYa, 500);
  }

  // Guardar al salir de la nota o al mandar la app al fondo.
  useEffect(() => {
    const suscripcion = AppState.addEventListener('change', (estado) => {
      if (estado !== 'active') guardarYa();
    });
    return () => {
      suscripcion.remove();
      guardarYa();
    };
  }, []);

  function confirmarBorrar() {
    Alert.alert('Borrar nota', '¿Seguro que quieres borrar esta nota?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          clearTimeout(reloj.current);
          pendiente.current = null; // que no se vuelva a guardar al salir
          await deleteNote(id);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.barra}>
        <Pressable onPress={() => router.back()} hitSlop={14} accessibilityLabel="Volver">
          <MaterialCommunityIcons name="arrow-left" size={30} color={colors.chalk} />
        </Pressable>
        <Pressable onPress={confirmarBorrar} hitSlop={14} accessibilityLabel="Borrar nota">
          <MaterialCommunityIcons name="trash-can-outline" size={28} color={colors.chalkRed} />
        </Pressable>
      </View>

      {nota && (
        // Encoge la nota cuando aparece el teclado, para que no la tape
        <KeyboardAvoidingView style={styles.hoja} behavior="padding">
          <TextInput
            style={styles.titulo}
            value={nota.title}
            onChangeText={(title) => cambiar({ title })}
            placeholder="Título"
            placeholderTextColor={colors.chalkDim}
            cursorColor={colors.chalk}
            selectionColor={colors.chalkDim}
          />
          <TextInput
            style={styles.cuerpo}
            value={nota.body}
            onChangeText={(body) => cambiar({ body })}
            placeholder="Escribe aquí…"
            placeholderTextColor={colors.chalkDim}
            cursorColor={colors.chalk}
            selectionColor={colors.chalkDim}
            multiline
            autoFocus={!idExistente}
          />
        </KeyboardAvoidingView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginVertical: 12,
  },
  hoja: {
    flex: 1,
  },
  titulo: {
    borderBottomWidth: 2,
    borderBottomColor: colors.chalkDim,
    fontFamily: fonts.chalk,
    fontSize: 28,
    color: colors.chalk,
  },
  cuerpo: {
    flex: 1,
    paddingTop: 12,
    textAlignVertical: 'top',
    fontFamily: fonts.chalk,
    fontSize: 22,
    color: colors.chalk,
  },
});
