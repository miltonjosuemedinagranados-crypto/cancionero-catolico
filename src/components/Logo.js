import React from 'react';
import { Image } from 'react-native';

// Logos sobre fondo oscuro (azul marino). Los recortes salen del tablero de marca de Coro Laetare.
const LOGOS = {
  laetare: { src: require('../../assets/logos/laetare-claro.png'), ratio: 547 / 370 },
  clef: { src: require('../../assets/logos/laetare-clef.png'), ratio: 100 / 370 },
  ermita: { src: require('../../assets/logos/logo-ermita-claro.png'), ratio: 1400 / 959 },
};

export default function Logo({ variante = 'laetare', height, width, style }) {
  const { src, ratio } = LOGOS[variante] || LOGOS.laetare;
  const dims = height ? { height, width: height * ratio } : { width, height: width / ratio };
  return (
    <Image
      source={src}
      resizeMode="contain"
      style={[dims, style]}
      accessibilityLabel={variante === 'ermita' ? 'Ermita San Miguel Arcángel' : 'Coro Laetare'}
    />
  );
}
