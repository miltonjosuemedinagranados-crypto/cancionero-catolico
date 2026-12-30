import React, { useEffect, useState } from 'react';
import { Image } from 'react-native';
import { animacionesActivas } from '../movimiento';

const FUENTE = require('../../assets/logos/laetare-claro.png');
const RATIO = 370 / 547;
const CURVA = 'cubic-bezier(.45,.05,.25,1)';

// Logo original (sin redibujar) que aparece con un barrido suave de izquierda a derecha. Solo web.
export default function LogoDibujado({ width = 240 }) {
  const anim = animacionesActivas();
  const [listo, setListo] = useState(!anim);
  useEffect(() => {
    if (!anim) return undefined;
    let b;
    const a = requestAnimationFrame(() => { b = requestAnimationFrame(() => setListo(true)); });
    return () => { cancelAnimationFrame(a); if (b) cancelAnimationFrame(b); };
  }, []);
  let uri = null;
  try {
    const r = typeof FUENTE === 'string' ? { uri: FUENTE } : Image.resolveAssetSource ? Image.resolveAssetSource(FUENTE) : FUENTE;
    uri = r && r.uri ? r.uri : null;
  } catch (e) {}
  if (!uri || typeof document === 'undefined') return <Image source={FUENTE} resizeMode="contain" style={{ width, height: width * RATIO }} accessibilityLabel="Coro Laetare" />;
  const base = { display: 'block', width, height: width * RATIO };
  const estilo = anim
    ? {
        ...base,
        WebkitMaskImage: 'linear-gradient(100deg,#000 0%,#000 42%,transparent 58%)',
        maskImage: 'linear-gradient(100deg,#000 0%,#000 42%,transparent 58%)',
        WebkitMaskSize: '260% 100%',
        maskSize: '260% 100%',
        WebkitMaskRepeat: 'no-repeat',
        maskRepeat: 'no-repeat',
        WebkitMaskPosition: listo ? '0% 0' : '100% 0',
        maskPosition: listo ? '0% 0' : '100% 0',
        opacity: listo ? 1 : 0,
        transform: listo ? 'scale(1)' : 'scale(0.96)',
        transition: 'mask-position 1.8s ' + CURVA + ', -webkit-mask-position 1.8s ' + CURVA + ', opacity 0.5s ease, transform 1.8s ' + CURVA,
        willChange: 'mask-position, transform, opacity',
      }
    : base;
  return React.createElement('img', { src: uri, alt: 'Coro Laetare', style: estilo, draggable: false });
}
