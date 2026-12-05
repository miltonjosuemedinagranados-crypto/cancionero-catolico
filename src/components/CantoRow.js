import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from './Texto';
import { useStore } from '../store';
import { todasSecciones as secciones } from '../data/secciones';
import { transponerTono } from '../chords';
import { c } from '../theme';
import { presion } from '../movimiento';

export default function CantoRow({ canto, onPress }) {
  const { ajustes } = useStore();
  const nombres = canto.secciones.map((id) => (secciones.find((x) => x.id === id) || {}).nombre).filter(Boolean);
  const sub = [canto.autor, ...nombres].filter(Boolean).join(' · ');
  const tono = transponerTono(canto.tono, 0, ajustes.notacion);
  return (
    <Pressable onPress={() => onPress(canto.id)} style={({ pressed }) => [s.fila, presion(pressed, 0.985)]} accessibilityRole="button">
      <View style={{ flex: 1 }}>
        <Text style={s.titulo} numberOfLines={2}>{canto.titulo}</Text>
        {!!sub && <Text style={s.sub} numberOfLines={1}>{sub}</Text>}
      </View>
      {!!tono && (
        <View style={s.tono}>
          <Text style={s.tonoTxt}>{tono}</Text>
        </View>
      )}
    </Pressable>
  );
}

const s = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: c.border,
  },
  titulo: { color: c.text, fontSize: 21, fontWeight: '600' },
  sub: { color: c.muted, fontSize: 16, marginTop: 3 },
  tono: { borderWidth: 1.5, borderColor: c.gold, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8, minWidth: 54, alignItems: 'center' },
  tonoTxt: { color: c.gold, fontSize: 18, fontWeight: '700' },
});
