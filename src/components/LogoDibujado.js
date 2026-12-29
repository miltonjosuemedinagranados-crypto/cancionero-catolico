import React from 'react';
import { View } from 'react-native';
import datos from '../data/logoPaths';
import { animacionesActivas } from '../movimiento';

const COLOR = { cream: '#F7F4EE', gold: '#B8955A' };

// Logo vectorial que se "dibuja" solo: primero los trazos, luego se rellena. Solo web.
export default function LogoDibujado({ width = 240 }) {
  const anim = animacionesActivas();
  const alto = (width * datos.h) / datos.w;
  const hijos = [
    React.createElement(
      'style',
      { key: 'st' },
      '@keyframes cc-dibuja{to{stroke-dashoffset:0}}@keyframes cc-rellena{to{opacity:1}}@keyframes cc-trazo-fuera{to{opacity:0}}'
    ),
  ];
  datos.capas.forEach((capa) => {
    const col = COLOR[capa.color];
    hijos.push(
      React.createElement('path', {
        key: 'f' + capa.color,
        d: capa.relleno,
        fill: col,
        fillRule: 'evenodd',
        style: anim ? { opacity: 0, animation: 'cc-rellena 0.8s ease ' + (capa.color === 'gold' ? 2.1 : 1.7) + 's forwards' } : undefined,
      })
    );
    if (anim) {
      capa.rastros.forEach((p, i) =>
        hijos.push(
          React.createElement('path', {
            key: 't' + capa.color + i,
            d: p.d,
            fill: 'none',
            stroke: col,
            strokeWidth: 1.4,
            strokeLinejoin: 'round',
            pathLength: 1,
            style: {
              strokeDasharray: 1,
              strokeDashoffset: 1,
              animation:
                'cc-dibuja 1.5s ease-in-out ' + (0.1 + p.x * 0.5).toFixed(2) + 's forwards, cc-trazo-fuera 0.5s ease 2.4s forwards',
            },
          })
        )
      );
    }
  });
  return (
    <View style={{ width, height: alto }} accessibilityLabel="Coro Laetare">
      {React.createElement('svg', { viewBox: '0 0 ' + datos.w + ' ' + datos.h, width, height: alto, style: { display: 'block' } }, ...hijos)}
    </View>
  );
}
