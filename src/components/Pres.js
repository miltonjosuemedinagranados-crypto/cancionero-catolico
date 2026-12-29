import React, { useRef } from 'react';
import { Animated, Easing, Pressable as RNPressable } from 'react-native';
import { animacionesActivas } from '../movimiento';

const APressable = Animated.createAnimatedComponent(RNPressable);

// Pressable con efecto de "presión": se encoge un poco al tocar y vuelve suave.
export function Pressable({ style, children, onPressIn, onPressOut, disabled, escala = 0.96, ...rest }) {
  const k = useRef(new Animated.Value(1)).current;
  const ir = (a, d) => animacionesActivas() && Animated.timing(k, { toValue: a, duration: d, easing: Easing.out(Easing.quad), useNativeDriver: false }).start();
  const est = typeof style === 'function' ? style({ pressed: false }) : style;
  return (
    <APressable
      {...rest}
      disabled={disabled}
      onPressIn={(e) => {
        ir(escala, 90);
        onPressIn && onPressIn(e);
      }}
      onPressOut={(e) => {
        ir(1, 180);
        onPressOut && onPressOut(e);
      }}
      style={[est, { transform: [{ scale: k }] }]}
    >
      {children}
    </APressable>
  );
}
