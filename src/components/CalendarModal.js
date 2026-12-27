// Calendario del mes. Se usa para ir a un día y para elegir a qué día mover un pendiente.
//
//   ● amarillo = tiene pendientes por hacer    ● tenue = todo hecho    🎂 = cumpleaños
//
// Props:
//   selected  -> día marcado
//   minKey    -> (opcional) no se puede elegir un día anterior a este
//   onSelect  -> recibe el día tocado
//   onClose   -> cerrar sin elegir

import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';

import { useConsulta } from '../hooks/useConsulta';
import { getPeople } from '../storage/people';
import { getMarcas } from '../storage/tasks';
import { colors, fonts } from '../theme';
import { LETRAS_DIAS, semanasDelMes, sumarMeses, tituloMes } from '../utils/calendario';
import { cumpleEnAnio } from '../utils/cumple';
import { formatDayLabel, todayKey } from '../utils/dates';

export default function CalendarModal({ selected, minKey, onSelect, onClose }) {
  const [mes, setMes] = useState(selected.slice(0, 7)); // "2026-12"
  const marcas = useConsulta(() => getMarcas(`${mes}-01`, `${mes}-31`), [mes], {});
  const personas = useConsulta(getPeople, []);

  const hoy = todayKey();
  const delMes = personas.filter((p) => p.month === Number(mes.slice(5)));
  const cumples = new Set(
    delMes.filter((p) => p.day).map((p) => cumpleEnAnio(p, Number(mes.slice(0, 4))))
  );

  function dibujarDia(key, i) {
    if (!key) return <View key={i} style={styles.casilla} />;
    const marca = marcas[key];
    const bloqueado = !!minKey && key < minKey;
    return (
      <Pressable
        key={key}
        style={[
          styles.casilla,
          key === hoy && styles.hoy,
          key === selected && styles.elegido,
          bloqueado && styles.bloqueado,
        ]}
        disabled={bloqueado}
        onPress={() => onSelect(key)}
        accessibilityRole="button"
        accessibilityLabel={
          formatDayLabel(key) +
          (marca ? `, ${marca.total} pendientes, ${marca.faltan} por hacer` : '') +
          (cumples.has(key) ? ', cumpleaños' : '')
        }
      >
        <Text style={styles.numero}>{Number(key.slice(8))}</Text>
        <View style={styles.marcas}>
          {marca && <View style={[styles.punto, marca.faltan === 0 && styles.puntoHecho]} />}
          {cumples.has(key) && <Text style={styles.pastel}>🎂</Text>}
        </View>
      </Pressable>
    );
  }

  return (
    <Modal transparent animationType="fade" visible onRequestClose={onClose}>
      <Pressable style={styles.fondo} onPress={onClose}>
        <Pressable style={styles.tarjeta} onPress={() => {}}>
          <View style={styles.fila}>
            <Pressable onPress={() => setMes(sumarMeses(mes, -1))} hitSlop={14} accessibilityLabel="Mes anterior">
              <Text style={styles.flecha}>◀</Text>
            </Pressable>
            <Text style={styles.titulo}>{tituloMes(mes)}</Text>
            <Pressable onPress={() => setMes(sumarMeses(mes, 1))} hitSlop={14} accessibilityLabel="Mes siguiente">
              <Text style={styles.flecha}>▶</Text>
            </Pressable>
          </View>

          <View style={styles.semana}>
            {LETRAS_DIAS.map((letra, i) => (
              <Text key={i} style={styles.letra}>{letra}</Text>
            ))}
          </View>
          {semanasDelMes(mes).map((semana, n) => (
            <View key={n} style={styles.semana}>{semana.map(dibujarDia)}</View>
          ))}

          {delMes.length > 0 && (
            <Text style={styles.cumples} numberOfLines={3}>
              🎂 {delMes.map((p) => (p.day ? `${p.name} (${p.day})` : p.name)).join(', ')}
            </Text>
          )}

          <View style={styles.fila}>
            <Pressable onPress={() => onSelect(hoy)} style={styles.boton}>
              <Text style={[styles.botonTexto, styles.amarillo]}>Hoy</Text>
            </Pressable>
            <Pressable onPress={onClose} style={styles.boton}>
              <Text style={styles.botonTexto}>Cerrar</Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  fondo: {
    flex: 1,
    justifyContent: 'center',
    paddingHorizontal: 16,
    backgroundColor: colors.overlay,
  },
  tarjeta: {
    padding: 14,
    gap: 6,
    borderWidth: 8,
    borderColor: colors.wood,
    borderRadius: 10,
    backgroundColor: colors.boardDark,
  },
  fila: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  flecha: { fontSize: 24, paddingHorizontal: 8, color: colors.chalk },
  titulo: { fontFamily: fonts.chalk, fontSize: 26, color: colors.chalk },
  semana: { flexDirection: 'row' },
  letra: {
    flex: 1,
    textAlign: 'center',
    fontFamily: fonts.chalk,
    fontSize: 17,
    color: colors.chalkSoft,
  },
  casilla: {
    flex: 1, // las siete casillas se reparten el ancho
    height: 50,
    alignItems: 'center',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  hoy: { borderColor: colors.chalkYellow },
  elegido: { backgroundColor: colors.chalkFaint, borderColor: colors.chalk },
  bloqueado: { opacity: 0.3 },
  numero: { fontFamily: fonts.chalk, fontSize: 21, color: colors.chalk },
  marcas: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  punto: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.chalkYellow },
  puntoHecho: { backgroundColor: colors.chalkDim },
  pastel: { fontSize: 11 },
  cumples: { fontFamily: fonts.chalk, fontSize: 18, color: colors.chalkSoft },
  boton: { paddingHorizontal: 12, paddingVertical: 6 },
  botonTexto: { fontFamily: fonts.chalk, fontSize: 20, color: colors.chalk },
  amarillo: { color: colors.chalkYellow },
});
