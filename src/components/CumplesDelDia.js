// Aviso arriba de la lista cuando alguien cumple años ese día. Tocarlo abre a la persona.

import { router } from 'expo-router';
import { Pressable, StyleSheet, Text } from 'react-native';

import { useConsulta } from '../hooks/useConsulta';
import { getPeople } from '../storage/people';
import { colors, fonts } from '../theme';
import { cumpleEnAnio, edadEn } from '../utils/cumple';

export default function CumplesDelDia({ dateKey }) {
  const personas = useConsulta(getPeople, []);
  return personas
    .filter((p) => p.day && cumpleEnAnio(p, Number(dateKey.slice(0, 4))) === dateKey)
    .map((p) => {
      const edad = edadEn(p, dateKey);
      return (
        <Pressable
          key={p.id}
          style={styles.aviso}
          onPress={() => router.push({ pathname: '/persona', params: { id: p.id } })}
        >
          <Text style={styles.texto}>
            🎂 Cumpleaños de {p.name}
            {edad > 0 ? ` · ${edad} años` : ''}
          </Text>
        </Pressable>
      );
    });
}

const styles = StyleSheet.create({
  aviso: {
    padding: 8,
    marginBottom: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.chalkYellow,
  },
  texto: { fontFamily: fonts.chalk, fontSize: 20, color: colors.chalkYellow },
});
