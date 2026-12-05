import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, StyleSheet, useWindowDimensions } from 'react-native';
import Logo from './Logo';
import { c } from '../theme';
import { zoomEntrada } from '../movimiento';

export default function Splash() {
  const { width } = useWindowDimensions();
  const opacidad = useRef(new Animated.Value(1)).current;
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const t = setTimeout(() => {
      Animated.timing(opacidad, {
        toValue: 0,
        duration: 450,
        useNativeDriver: Platform.OS !== 'web',
      }).start(() => setVisible(false));
    }, 1300);
    return () => clearTimeout(t);
  }, []);

  if (!visible) return null;
  return (
    <Animated.View style={[s.cont, { opacity: opacidad }]} pointerEvents="none">
      <Logo variante="laetare" width={Math.min(width * 0.78, 400)} style={zoomEntrada(100, 800)} />
    </Animated.View>
  );
}

const s = StyleSheet.create({
  cont: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: c.bg,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1000,
  },
});
