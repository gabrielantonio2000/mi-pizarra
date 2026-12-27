// Crear o editar una persona. Solo el nombre es obligatorio.

import { DateTimePickerAndroid } from '@react-native-community/datetimepicker';
import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert, Keyboard, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';

import BackBar from '../components/BackBar';
import Screen from '../components/Screen';
import { ensureReminderPermissions, toTimeString } from '../notifications/reminders';
import { deletePerson, getPerson, savePerson } from '../storage/people';
import { colors, fonts } from '../theme';
import { MESES_LARGOS, errorDeFecha } from '../utils/cumple';
import { nuevoId } from '../utils/ids';

const ROLES = ['Novia', 'Novio', 'Mejor amigo', 'Mejor amiga', 'Mamá', 'Papá', 'Familia', 'Trabajo'];
const AVISOS = [0, 1, 3, 7, 10, 15, 30]; // días antes
const MAXIMO_DIAS = 365;

const NUEVA = {
  name: '', role: '', day: null, month: null, year: null,
  notes: '', notifyTime: '09:00', daysBefore: [0, 10],
};

const numeroONull = (texto) => (texto.trim() === '' ? null : Number(texto));
const nombreAviso = (dias) =>
  dias === 0 ? 'El mismo día' : dias === 1 ? '1 día antes' : `${dias} días antes`;

// Opción que se enciende y se apaga al tocarla
function Opcion({ texto, activa, onPress }) {
  return (
    <Pressable
      onPress={onPress}
      style={[styles.opcion, activa && styles.opcionActiva]}
      accessibilityRole="button"
      accessibilityState={{ selected: activa }}
    >
      <Text style={[styles.opcionTexto, activa && styles.opcionTextoActiva]}>{texto}</Text>
    </Pressable>
  );
}

function Campo(props) {
  return (
    <TextInput
      placeholderTextColor={colors.chalkDim}
      cursorColor={colors.chalk}
      selectionColor={colors.chalkDim}
      {...props}
      style={[styles.campo, props.style]}
    />
  );
}

export default function PersonaScreen() {
  const { id: idExistente } = useLocalSearchParams();
  const [id] = useState(idExistente ?? nuevoId());
  const [persona, setPersona] = useState(idExistente ? null : NUEVA); // null = cargando
  // Día y año se escriben como texto y se convierten a número al guardar
  const [dia, setDia] = useState('');
  const [anio, setAnio] = useState('');
  const [otroAviso, setOtroAviso] = useState('');
  const [guardando, setGuardando] = useState(false);

  useEffect(() => {
    if (!idExistente) return;
    getPerson(idExistente).then(
      (guardada) => {
        if (!guardada) return router.back();
        setPersona(guardada);
        setDia(guardada.day ? String(guardada.day) : '');
        setAnio(guardada.year ? String(guardada.year) : '');
      },
      () => {
        Alert.alert('No se pudo abrir', 'Vuelve a intentarlo.');
        router.back();
      }
    );
  }, [idExistente]);

  if (!persona) return <Screen>{null}</Screen>;

  const cambiar = (cambio) => setPersona((actual) => ({ ...actual, ...cambio }));
  const avisos = [...new Set([...AVISOS, ...persona.daysBefore])].sort((a, b) => a - b);

  function alternarAviso(dias) {
    const { daysBefore } = persona;
    cambiar({
      daysBefore: daysBefore.includes(dias) ? daysBefore.filter((d) => d !== dias) : [...daysBefore, dias],
    });
  }

  function agregarAviso() {
    const dias = numeroONull(otroAviso);
    if (dias === null) return;
    if (!Number.isInteger(dias) || dias < 0 || dias > MAXIMO_DIAS) {
      Alert.alert('Revisa los días', `Escribe un número entre 0 y ${MAXIMO_DIAS}.`);
      return;
    }
    if (!persona.daysBefore.includes(dias)) alternarAviso(dias);
    setOtroAviso('');
  }

  function elegirHora() {
    Keyboard.dismiss();
    const [h, m] = persona.notifyTime.split(':').map(Number);
    const inicial = new Date();
    inicial.setHours(h, m, 0, 0);
    DateTimePickerAndroid.open({
      value: inicial,
      mode: 'time',
      is24Hour: true,
      onValueChange: (_evento, fecha) => cambiar({ notifyTime: toTimeString(fecha) }),
    });
  }

  async function guardar() {
    if (!persona.name.trim()) {
      Alert.alert('Falta el nombre', 'Escribe el nombre de la persona.');
      return;
    }
    const fecha = { day: numeroONull(dia), month: persona.month, year: numeroONull(anio) };
    const problema = errorDeFecha(fecha);
    if (problema) {
      Alert.alert('Revisa la fecha', problema);
      return;
    }
    setGuardando(true);
    try {
      if (fecha.month && persona.daysBefore.length > 0) await ensureReminderPermissions();
      await savePerson({ ...persona, ...fecha, id });
      router.back();
    } catch (error) {
      console.warn('No se pudo guardar la persona', error);
      Alert.alert('No se pudo guardar', 'Vuelve a intentarlo.');
      setGuardando(false);
    }
  }

  function confirmarBorrar() {
    Alert.alert('Borrar persona', `¿Seguro que quieres borrar a "${persona.name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Borrar',
        style: 'destructive',
        onPress: async () => {
          await deletePerson(id);
          router.back();
        },
      },
    ]);
  }

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <BackBar
        title={idExistente ? 'Editar persona' : 'Nueva persona'}
        onDelete={idExistente ? confirmarBorrar : undefined}
      />
      <KeyboardAvoidingView style={styles.lleno} behavior="padding">
        <ScrollView contentContainerStyle={styles.contenido} keyboardShouldPersistTaps="handled">
          <Campo
            value={persona.name}
            onChangeText={(name) => cambiar({ name })}
            placeholder="Nombre"
            style={styles.nombre}
          />

          <Text style={styles.titulo}>¿Quién es? (opcional)</Text>
          <Campo
            value={persona.role}
            onChangeText={(role) => cambiar({ role })}
            placeholder="Escribe lo que quieras o elige"
          />
          <View style={styles.opciones}>
            {ROLES.map((rol) => (
              <Opcion
                key={rol}
                texto={rol}
                activa={persona.role === rol}
                onPress={() => cambiar({ role: persona.role === rol ? '' : rol })}
              />
            ))}
          </View>

          <Text style={styles.titulo}>Fecha de nacimiento (pon lo que sepas)</Text>
          <View style={styles.opciones}>
            {MESES_LARGOS.map((mes, i) => (
              <Opcion
                key={mes}
                texto={mes}
                activa={persona.month === i + 1}
                onPress={() => cambiar({ month: persona.month === i + 1 ? null : i + 1 })}
              />
            ))}
          </View>
          <View style={styles.fila}>
            <Campo
              value={dia}
              onChangeText={(t) => setDia(t.replace(/\D/g, ''))}
              placeholder="Día"
              keyboardType="number-pad"
              maxLength={2}
              style={styles.mitad}
            />
            <Campo
              value={anio}
              onChangeText={(t) => setAnio(t.replace(/\D/g, ''))}
              placeholder="Año"
              keyboardType="number-pad"
              maxLength={4}
              style={styles.mitad}
            />
          </View>

          {persona.month !== null && (
            <>
              <Text style={styles.titulo}>¿Cuándo te aviso?</Text>
              {dia === '' && (
                <Text style={styles.ayuda}>Como no hay día, cuento desde el 1 del mes.</Text>
              )}
              <View style={styles.opciones}>
                {avisos.map((dias) => (
                  <Opcion
                    key={dias}
                    texto={nombreAviso(dias)}
                    activa={persona.daysBefore.includes(dias)}
                    onPress={() => alternarAviso(dias)}
                  />
                ))}
              </View>
              <View style={styles.fila}>
                <Campo
                  value={otroAviso}
                  onChangeText={(t) => setOtroAviso(t.replace(/\D/g, ''))}
                  onSubmitEditing={agregarAviso}
                  placeholder="Otros días antes"
                  keyboardType="number-pad"
                  maxLength={3}
                  style={styles.mitad}
                />
                <Opcion texto="＋ Agregar" activa={false} onPress={agregarAviso} />
              </View>
              <Pressable onPress={elegirHora} style={styles.hora}>
                <Text style={styles.horaTexto}>🔔 A las {persona.notifyTime} · Cambiar</Text>
              </Pressable>
            </>
          )}

          <Text style={styles.titulo}>Notas (opcional)</Text>
          <Campo
            value={persona.notes}
            onChangeText={(notes) => cambiar({ notes })}
            placeholder="Ideas de regalo, gustos…"
            multiline
          />

          <Pressable
            onPress={guardar}
            disabled={guardando}
            style={[styles.guardar, guardando && styles.apagado]}
          >
            <Text style={styles.guardarTexto}>Guardar</Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lleno: { flex: 1 },
  contenido: { gap: 10, paddingBottom: 24 },
  campo: {
    borderBottomWidth: 2,
    borderBottomColor: colors.chalkDim,
    fontFamily: fonts.chalk,
    fontSize: 21,
    color: colors.chalk,
  },
  nombre: { fontSize: 28 },
  titulo: { marginTop: 10, fontFamily: fonts.chalk, fontSize: 20, color: colors.chalkYellow },
  ayuda: { fontFamily: fonts.chalk, fontSize: 17, color: colors.chalkSoft },
  opciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  opcion: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.chalkDim,
  },
  opcionActiva: { backgroundColor: colors.chalk, borderColor: colors.chalk },
  opcionTexto: { fontFamily: fonts.chalk, fontSize: 18, color: colors.chalk },
  opcionTextoActiva: { color: colors.boardDark },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  mitad: { flex: 1 },
  hora: { alignSelf: 'flex-start', paddingVertical: 6 },
  horaTexto: { fontFamily: fonts.chalk, fontSize: 20, color: colors.chalk },
  guardar: {
    alignItems: 'center',
    marginTop: 16,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: colors.chalk,
  },
  guardarTexto: { fontFamily: fonts.chalk, fontSize: 22, color: colors.boardDark },
  apagado: { opacity: 0.4 },
});
