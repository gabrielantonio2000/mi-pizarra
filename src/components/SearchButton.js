// La lupa: abre la búsqueda desde cualquier sección.

import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import { router } from 'expo-router';
import { Pressable } from 'react-native';

import { colors } from '../theme';

export default function SearchButton() {
  return (
    <Pressable
      onPress={() => router.push('/buscar')}
      hitSlop={14}
      accessibilityRole="button"
      accessibilityLabel="Buscar"
    >
      <MaterialCommunityIcons name="magnify" size={30} color={colors.chalk} />
    </Pressable>
  );
}
