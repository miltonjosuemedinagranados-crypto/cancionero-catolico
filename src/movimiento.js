// Movimiento sutil basado en Animated (funciona igual en web y móvil).
// Se activa con el interruptor "Animaciones" de la pestaña Grupo; ya no depende del ajuste de
// "reducir movimiento" del sistema (en muchos Android viene activado sin saberlo).
import React, { useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

let encendido = true;
export const fijarAnimaciones = (v) => {
  encendido = v !== false;
};
export const animacionesActivas = () => encendido;

// Estas funciones de estilo existían en la versión anterior: ahora no hacen nada.
export const entrada = () => null;
export const zoomEntrada = () => null;
export const presion = () => null;
export const activo = () => null;

// Aparece con desvanecido y un leve ascenso.
export function Aparecer({ retraso = 0, y = 12, dur = 420, style, children, ...rest }) {
  const v = useRef(new Animated.Value(encendido ? 0 : 1)).current;
  useEffect(() => {
    if (!encendido) return undefined;
    const a = Animated.timing(v, { toValue: 1, duration: dur, delay: retraso, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View
      {...rest}
      style={[style, { opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [y, 0] }) }] }]}
    >
      {children}
    </Animated.View>
  );
}

// Zoom suave de entrada (logos).
export function Zoom({ retraso = 0, dur = 700, style, children }) {
  const v = useRef(new Animated.Value(encendido ? 0 : 1)).current;
  useEffect(() => {
    if (!encendido) return undefined;
    const a = Animated.timing(v, { toValue: 1, duration: dur, delay: retraso, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, []);
  return (
    <Animated.View style={[style, { opacity: v, transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }] }]}>
      {children}
    </Animated.View>
  );
}
