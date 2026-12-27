// Sección "Cumpleaños": las personas, empezando por quien cumple antes.

import { router } from 'expo-router';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import Screen from '../components/Screen';
import SectionHeader from '../components/SectionHeader';
import { useConsulta } from '../hooks/useConsulta';
import { getPeople } from '../storage/people';
import { colors, fonts } from '../theme';
import { edadEn, proximoCumple, textoFalta, textoFecha } from '../utils/cumple';

function detalle(persona, proximo) {
  const edad = proximo && edadEn(persona, proximo);
  return [persona.role, textoFecha(persona), edad > 0 && `cumple ${edad}`].filter(Boolean).join(' · ');
}

export default function CumplesScreen() {
  const personas = useConsulta(getPeople, []);
  const lista = personas
    .map((persona) => ({ persona, proximo: proximoCumple(persona) }))
    // Los que no tienen fecha van al final ("9" es mayor que cualquier año)
    .sort((a, b) => ((a.proximo ?? '9') < (b.proximo ?? '9') ? -1 : 1));

  return (
    <Screen>
      <SectionHeader title="Cumpleaños" />
      <Pressable style={styles.nueva} onPress={() => router.push('/persona')}>
        <Text style={styles.nuevaTexto}>＋ Nueva persona</Text>
      </Pressable>

      <FlatList
        data={lista}
        keyExtractor={({ persona }) => persona.id}
        renderItem={({ item: { persona, proximo } }) => (
          <Pressable
            style={styles.tarjeta}
            onPress={() => router.push({ pathname: '/persona', params: { id: persona.id } })}
          >
            <View style={styles.textos}>
              <Text style={styles.nombre}>{persona.name}</Text>
              <Text style={styles.detalle}>{detalle(persona, proximo)}</Text>
            </View>
            <Text style={styles.falta}>{textoFalta(persona)}</Text>
          </Pressable>
        )}
        ListEmptyComponent={
          <Text style={styles.vacio}>
            Agrega a las personas que quieres recordar. No hace falta saber la fecha exacta.
          </Text>
        }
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
  nuevaTexto: { fontFamily: fonts.chalk, fontSize: 22, color: colors.chalk },
  tarjeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    marginBottom: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.chalkFaint,
    backgroundColor: colors.boardDark,
  },
  textos: { flex: 1 },
  nombre: { fontFamily: fonts.chalk, fontSize: 22, color: colors.chalk },
  detalle: { fontFamily: fonts.chalk, fontSize: 17, color: colors.chalkSoft },
  falta: { fontFamily: fonts.chalk, fontSize: 17, color: colors.chalkYellow },
  vacio: {
    textAlign: 'center',
    marginTop: 40,
    fontFamily: fonts.chalk,
    fontSize: 20,
    color: colors.chalkSoft,
  },
});
