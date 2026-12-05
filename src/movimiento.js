// Movimiento sutil (solo web). Respeta "reducir movimiento" del sistema.
import { Platform } from 'react-native';

const reducir =
  Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
    : false;

// Aparece con un leve desvanecido y ascenso.
export const entrada = (retraso = 0, y = 10, dur = 380) =>
  reducir || Platform.OS !== 'web'
    ? null
    : {
        animationKeyframes: { from: { opacity: 0, transform: [{ translateY: y }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } },
        animationDuration: dur + 'ms',
        animationDelay: retraso + 'ms',
        animationFillMode: 'both',
        animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      };

// Aparece con un leve zoom (para logos y tarjetas destacadas).
export const zoomEntrada = (retraso = 0, dur = 600) =>
  reducir || Platform.OS !== 'web'
    ? null
    : {
        animationKeyframes: { from: { opacity: 0, transform: [{ scale: 0.94 }] }, to: { opacity: 1, transform: [{ scale: 1 }] } },
        animationDuration: dur + 'ms',
        animationDelay: retraso + 'ms',
        animationFillMode: 'both',
        animationTimingFunction: 'cubic-bezier(0.22, 1, 0.36, 1)',
      };

// Al presionar se encoge un poco y vuelve suave.
export const presion = (pressed, escala = 0.97) =>
  reducir || Platform.OS !== 'web'
    ? null
    : {
        transform: [{ scale: pressed ? escala : 1 }],
        transitionProperty: 'transform, opacity',
        transitionDuration: '140ms',
        transitionTimingFunction: 'ease-out',
        opacity: pressed ? 0.92 : 1,
      };

// Elemento activo: crece apenas.
export const activo = (on, escala = 1.1) =>
  reducir || Platform.OS !== 'web'
    ? null
    : { transform: [{ scale: on ? escala : 1 }], transitionProperty: 'transform', transitionDuration: '220ms', transitionTimingFunction: 'ease-out' };
