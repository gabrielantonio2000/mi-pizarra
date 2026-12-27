// Búsqueda en toda la app: pendientes (con y sin fecha), notas y cumpleaños.
// No importan las mayúsculas ni las tildes, y tocar un resultado lleva a donde está.

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import Screen from '../components/Screen';
import { useConsulta } from '../hooks/useConsulta';
import { buscar } from '../storage/search';
import { getNotes } from '../storage/notes';
import { getPeople } from '../storage/people';
import { getAllTasks } from '../storage/tasks';
import { colors, fonts } from '../theme';
import { formatDayLabel, todayKey } from '../utils/dates';

// "Jueves 10 dic", y con el año si no es el actual
function etiquetaFecha(date) {
  const anio = date.slice(0, 4);
  return formatDayLabel(date) + (anio === todayKey().slice(0, 4) ? '' : ` ${anio}`);
}

function iconoDe({ tipo, done }) {
  if (tipo === 'nota') return 'notebook-outline';
  if (tipo === 'persona') return 'cake-variant-outline';
  return done ? 'checkbox-marked-outline' : 'checkbox-blank-outline';
}

function lugarDe({ tipo, lugar, date }) {
  if (tipo === 'nota') return 'Libreta';
  if (tipo === 'persona') return lugar;
  return date ? etiquetaFecha(date) : 'Sin fecha';
}

function abrir({ tipo, id, date }) {
  if (tipo === 'nota') {
    router.push({ pathname: '/nota', params: { id } });
  } else if (tipo === 'persona') {
    router.push({ pathname: '/persona', params: { id } });
  } else if (date === null) {
    router.dismissTo('/sin-fecha');
  } else {
    router.dismissTo({ pathname: '/', params: { dia: date, ir: Date.now() } });
  }
}

export default function BuscarScreen() {
  const [texto, setTexto] = useState('');
  // Se leen una vez al abrir; después cada letra solo filtra en memoria.
  const tasks = useConsulta(getAllTasks, []);
  const notes = useConsulta(getNotes, []);
  const people = useConsulta(getPeople, []);
  const resultados = buscar(texto, { tasks, notes, people });

  return (
    <Screen edges={['top', 'bottom', 'left', 'right']}>
      <View style={styles.barra}>
        <Pressable onPress={() => router.back()} hitSlop={14} accessibilityLabel="Volver">
          <MaterialCommunityIcons name="arrow-left" size={30} color={colors.chalk} />
        </Pressable>
        <TextInput
          style={styles.campo}
          value={texto}
          onChangeText={setTexto}
          placeholder="Buscar en toda la app…"
          placeholderTextColor={colors.chalkDim}
          cursorColor={colors.chalk}
          selectionColor={colors.chalkDim}
          returnKeyType="search"
          autoFocus
        />
        {texto !== '' && (
          <Pressable onPress={() => setTexto('')} hitSlop={14} accessibilityLabel="Limpiar búsqueda">
            <MaterialCommunityIcons name="close" size={26} color={colors.chalk} />
          </Pressable>
        )}
      </View>

      <FlatList
        data={resultados}
        keyExtractor={(r) => `${r.tipo}-${r.id}`}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => (
          <Pressable style={styles.fila} onPress={() => abrir(item)}>
            <MaterialCommunityIcons
              name={iconoDe(item)}
              size={24}
              color={colors.chalkSoft}
            />
            <View style={styles.textos}>
              <Text style={[styles.titulo, item.done && styles.hecho]} numberOfLines={2}>
                {item.titulo}
              </Text>
              <Text style={styles.lugar}>
                {lugarDe(item)}
              </Text>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          texto.trim() ? <Text style={styles.vacio}>No encontré nada con “{texto.trim()}”</Text> : null
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 12,
  },
  campo: {
    flex: 1,
    borderBottomWidth: 2,
    borderBottomColor: colors.chalkDim,
    fontFamily: fonts.chalk,
    fontSize: 22,
    color: colors.chalk,
  },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 10,
  },
  textos: {
    flex: 1,
  },
  titulo: {
    fontFamily: fonts.chalk,
    fontSize: 22,
    color: colors.chalk,
  },
  hecho: {
    textDecorationLine: 'line-through',
    color: colors.chalkDim,
  },
  lugar: {
    fontFamily: fonts.chalk,
    fontSize: 16,
    color: colors.chalkYellow,
  },
  vacio: {
    textAlign: 'center',
    marginTop: 40,
    fontFamily: fonts.chalk,
    fontSize: 20,
    color: colors.chalkDim,
  },
});
