import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet } from 'react-native';
import { Pressable } from './Pres';
import { Text } from './Texto';
import Ico from './Ico';
import { useRouter } from '../router';
import { useLayout } from '../layout';
import { animacionesActivas } from '../movimiento';
import { c, MAXW } from '../theme';

const TABS = [
  { ruta: '/', label: 'Cantos', icono: 'music-note' },
  { ruta: '/esquemas', label: 'Esquemas', icono: 'format-list-bulleted' },
  { ruta: '/favoritos', label: 'Favoritos', icono: 'heart-outline' },
  { ruta: '/equipo', label: 'Grupo', icono: 'account-group' },
  { ruta: '/ajustes', label: 'Ajustes', icono: 'cog-outline' },
];

// Barra inferior (o lateral en celular horizontal) con "pastilla" que se desliza hasta la pestaña activa.
export default function TabBar() {
  const { path, navegar } = useRouter();
  const { celularHorizontal } = useLayout();
  const idx = Math.max(0, TABS.findIndex((t) => t.ruta === path));
  const pos = useRef(new Animated.Value(idx)).current;
  useEffect(() => {
    if (!animacionesActivas()) return pos.setValue(idx);
    const a = Animated.spring(pos, { toValue: idx, friction: 9, tension: 80, useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [idx]);

  const n = TABS.length;
  const porcentaje = (i) => (i * 100) / n + '%';
  const pastilla = celularHorizontal
    ? { left: 6, right: 6, height: 100 / n + '%', top: pos.interpolate({ inputRange: [0, n - 1], outputRange: ['0%', porcentaje(n - 1)] }) }
    : { top: 6, bottom: 6, width: porcentaje(1), left: pos.interpolate({ inputRange: [0, n - 1], outputRange: ['0%', porcentaje(n - 1)] }) };

  return (
    <View style={celularHorizontal ? s.riel : s.barra}>
      <View style={celularHorizontal ? s.interiorRiel : s.interior}>
        <Animated.View pointerEvents="none" style={[s.pastilla, pastilla]} />
        {TABS.map((t) => {
          const activo = path === t.ruta;
          const color = activo ? c.gold : c.muted;
          return (
            <Pressable key={t.ruta} style={celularHorizontal ? s.btnRiel : s.btn} onPress={() => navegar(t.ruta)} accessibilityRole="tab" escala={0.92}>
              <Ico n={t.icono} s={celularHorizontal ? 28 : 30} color={color} />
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
  interior: { flexDirection: 'row', width: '100%', maxWidth: MAXW, alignSelf: 'center', position: 'relative' },
  btn: { flex: 1, alignItems: 'center', paddingTop: 10, paddingBottom: 12, gap: 2 },
  riel: { width: 92, backgroundColor: c.bg, borderRightWidth: 1, borderRightColor: c.border },
  interiorRiel: { flex: 1, position: 'relative' },
  btnRiel: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 2 },
  label: { fontSize: 13, letterSpacing: 0.4 },
  pastilla: { position: 'absolute', backgroundColor: c.card2, borderRadius: 18, borderWidth: 1, borderColor: c.border },
});
