// Ajustes: guardar una copia de todos los datos y recuperarla.
//
// La copia es un archivo que TÚ decides dónde poner (Drive, WhatsApp, Mis archivos…).
// La app no la envía a ningún sitio por su cuenta.

import Constants from 'expo-constants';
import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, Text } from 'react-native';

import BackBar from '../components/BackBar';
import Screen from '../components/Screen';
import { exportar, importar } from '../storage/respaldo';
import { colors, fonts } from '../theme';
import { todayKey } from '../utils/dates';

async function guardarCopia() {
  const archivo = new File(Paths.cache, `recordatorios-${todayKey()}.json`);
  try {
    await archivo.write(JSON.stringify(await exportar()));
    await Sharing.shareAsync(archivo.uri, {
      mimeType: 'application/json',
      dialogTitle: 'Guardar copia de Recordatorios',
    });
  } catch (error) {
    console.warn('No se pudo crear la copia', error);
    Alert.alert('No se pudo crear la copia', 'Vuelve a intentarlo.');
  }
}

async function recuperarCopia() {
  try {
    // Aceptamos cualquier tipo: algunas apps guardan los .json sin decir qué son
    const elegido = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
    if (elegido.canceled) return;
    const archivo = new File(elegido.assets[0].uri);
    let contenido;
    try {
      contenido = await archivo.text();
    } finally {
      archivo.delete(); // era una copia temporal
    }
    const { pendientes, notas, personas } = await importar(contenido);
    Alert.alert(
      'Copia recuperada',
      pendientes + notas + personas === 0
        ? 'Todo lo de esa copia ya estaba en tu teléfono.'
        : `Se agregaron: ${pendientes} pendientes, ${notas} notas y ${personas} cumpleaños.`
    );
  } catch (error) {
    Alert.alert('No se pudo recuperar', error.message);
  }
}

export default function AjustesScreen() {
  const [ocupado, setOcupado] = useState(false);

  // Evita que dos toques seguidos hagan el trabajo dos veces
  async function hacer(trabajo) {
    setOcupado(true);
    await trabajo();
    setOcupado(false);
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <BackBar title="Ajustes" />

      <Text style={styles.titulo}>Copia de seguridad</Text>
      <Text style={styles.texto}>
        Tus datos viven en este teléfono: si desinstalas la app, se borran. Guarda una copia de vez
        en cuando o antes de cambiar de teléfono.
      </Text>
      <Pressable style={styles.boton} disabled={ocupado} onPress={() => hacer(guardarCopia)}>
        <Text style={styles.botonTexto}>Guardar una copia</Text>
      </Pressable>
      <Pressable style={styles.boton} disabled={ocupado} onPress={() => hacer(recuperarCopia)}>
        <Text style={styles.botonTexto}>Recuperar una copia</Text>
      </Pressable>
      <Text style={styles.texto}>
        Recuperar solo agrega lo que falta; no borra ni cambia lo que ya tienes. El archivo no lleva
        contraseña: quien lo tenga puede leerlo.
      </Text>

      <Text style={styles.version}>Recordatorios {Constants.expoConfig?.version}</Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  titulo: { fontFamily: fonts.chalk, fontSize: 24, color: colors.chalkYellow },
  texto: { marginVertical: 10, fontFamily: fonts.chalk, fontSize: 18, color: colors.chalkSoft },
  boton: {
    alignItems: 'center',
    paddingVertical: 10,
    marginVertical: 6,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.chalk,
  },
  botonTexto: { fontFamily: fonts.chalk, fontSize: 22, color: colors.chalk },
  version: {
    marginTop: 'auto', // abajo del todo
    textAlign: 'center',
    fontFamily: fonts.chalk,
    fontSize: 16,
    color: colors.chalkSoft,
  },
});
