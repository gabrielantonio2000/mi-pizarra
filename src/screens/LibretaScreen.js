// Sección "Libreta": la lista de notas. Tocar una la abre; ＋ crea otra.

import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text } from 'react-native';

import Screen from '../components/Screen';
import SectionHeader from '../components/SectionHeader';
import { useConsulta } from '../hooks/useConsulta';
import { getNotes } from '../storage/notes';
import { colors, fonts } from '../theme';
import { formatDayLabel, toDateKey } from '../utils/dates';

export default function LibretaScreen() {
  const notas = useConsulta(getNotes, []);

  return (
    <Screen>
      <SectionHeader title="Libreta" />
      <Pressable style={styles.nueva} onPress={() => router.push('/nota')}>
        <Text style={styles.nuevaTexto}>＋ Nueva nota</Text>
      </Pressable>

      <FlatList
        data={notas}
        keyExtractor={(nota) => nota.id}
        renderItem={({ item }) => (
          <Pressable
            style={styles.nota}
            onPress={() => router.push({ pathname: '/nota', params: { id: item.id } })}
          >
            <Text style={styles.titulo} numberOfLines={1}>
              {item.title || item.body.trim() || 'Nota vacía'}
            </Text>
            {/* Si no tiene título, el texto ya se muestra arriba */}
            {!!item.title && !!item.body.trim() && (
              <Text style={styles.cuerpo} numberOfLines={2}>
                {item.body.trim()}
              </Text>
            )}
            <Text style={styles.fecha}>{formatDayLabel(toDateKey(new Date(item.updatedAt)))}</Text>
          </Pressable>
        )}
        ListEmptyComponent={<Text style={styles.vacio}>Todavía no hay notas</Text>}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  nueva: {
    alignItems: 'center',
    paddingVertical: 8,
    marginBottom: 12,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: colors.chalk,
  },
  nuevaTexto: {
    fontFamily: fonts.chalk,
    fontSize: 22,
    color: colors.chalk,
  },
  nota: {
    padding: 12,
    marginBottom: 10,
    borderRadius: 8,
    backgroundColor: colors.boardDark,
    borderWidth: 1,
    borderColor: colors.chalkFaint,
  },
  titulo: {
    fontFamily: fonts.chalk,
    fontSize: 22,
    color: colors.chalk,
  },
  cuerpo: {
    fontFamily: fonts.chalk,
    fontSize: 18,
    color: colors.chalkSoft,
  },
  fecha: {
    marginTop: 4,
    fontFamily: fonts.chalk,
    fontSize: 15,
    color: colors.chalkDim,
  },
  vacio: {
    textAlign: 'center',
    marginTop: 40,
    fontFamily: fonts.chalk,
    fontSize: 20,
    color: colors.chalkDim,
  },
});
