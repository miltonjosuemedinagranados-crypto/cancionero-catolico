import React from 'react';
import { View, Pressable, StyleSheet } from 'react-native';
import { Text } from './Texto';
import Ico from './Ico';
import { useRouter } from '../router';
import { c, MAXW } from '../theme';
import { presion, activo as animActivo } from '../movimiento';

const TABS = [
  { ruta: '/', label: 'Cantos', icono: 'music-note' },
  { ruta: '/esquemas', label: 'Esquemas', icono: 'format-list-bulleted' },
  { ruta: '/favoritos', label: 'Favoritos', icono: 'heart-outline' },
  { ruta: '/equipo', label: 'Grupo', icono: 'account-group' },
];

export default function TabBar() {
  const { path, navegar } = useRouter();
  return (
    <View style={s.barra}>
      <View style={s.interior}>
        {TABS.map((t) => {
          const activo = path === t.ruta;
          const color = activo ? c.gold : c.muted;
          return (
            <Pressable key={t.ruta} style={({ pressed }) => [s.btn, presion(pressed, 0.92)]} onPress={() => navegar(t.ruta)} accessibilityRole="tab">
              <View style={animActivo(activo, 1.12)}><Ico n={t.icono} s={32} color={color} /></View>
              <Text style={[s.label, { color }]}>{t.label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  barra: { backgroundColor: c.bg, borderTopWidth: 1, borderTopColor: c.border },
  interior: { flexDirection: 'row', width: '100%', maxWidth: MAXW, alignSelf: 'center' },
  btn: { flex: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 14, gap: 2 },
  label: { fontSize: 15, letterSpacing: 0.5 },
});
