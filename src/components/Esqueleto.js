import React, { useEffect, useRef } from 'react';
import { Animated, Easing, View } from 'react-native';
import { c } from '../theme';
import { animacionesActivas } from '../movimiento';

// Bloque "skeleton" con pulso suave: se muestra mientras cargan los datos.
export function Esqueleto({ w = '100%', h = 16, r = 8, style }) {
  const v = useRef(new Animated.Value(0.45)).current;
  useEffect(() => {
    if (!animacionesActivas()) return undefined;
    const a = Animated.loop(
      Animated.sequence([
        Animated.timing(v, { toValue: 0.9, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
        Animated.timing(v, { toValue: 0.45, duration: 800, easing: Easing.inOut(Easing.quad), useNativeDriver: false }),
      ])
    );
    a.start();
    return () => a.stop();
  }, []);
  return <Animated.View style={[{ width: w, height: h, borderRadius: r, backgroundColor: c.card2, opacity: v }, style]} />;
}

export function EsqueletoFilas({ n = 6 }) {
  return (
    <View style={{ paddingHorizontal: 16, gap: 12, paddingTop: 8 }}>
      {Array.from({ length: n }).map((_, i) => (
        <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderRadius: 14, padding: 16 }}>
          <View style={{ flex: 1, gap: 8 }}>
            <Esqueleto w={i % 2 ? '70%' : '55%'} h={18} />
            <Esqueleto w="38%" h={12} />
          </View>
          <Esqueleto w={44} h={30} r={15} />
        </View>
      ))}
    </View>
  );
}

export function EsqueletoTarjetas({ n = 6 }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12, paddingVertical: 14 }}>
      {Array.from({ length: n }).map((_, i) => (
        <View key={i} style={{ width: '47.5%', height: 120, backgroundColor: c.card, borderRadius: 16, padding: 14, justifyContent: 'flex-end', gap: 8 }}>
          <Esqueleto w="60%" h={20} />
          <Esqueleto w="25%" h={12} />
        </View>
      ))}
    </View>
  );
}
