// Audio mínimo con Web Audio: tono de prueba, clic de metrónomo (sin dependencias).
import { useEffect } from 'react';

let ctx = null;
export function audioCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const A = window.AudioContext || window.webkitAudioContext;
    ctx = A ? new A() : null;
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function sonido(freq, dur, tipo, vol) {
  const a = audioCtx();
  if (!a) return;
  const o = a.createOscillator();
  const g = a.createGain();
  o.type = tipo;
  o.frequency.value = freq;
  const t = a.currentTime;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  g.connect(a.destination);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const tonoMidi = (midi, dur = 0.5) => sonido(440 * Math.pow(2, (midi - 69) / 12), dur, 'triangle', 0.25);
export const clic = (acento) => sonido(acento ? 1500 : 1000, 0.06, 'square', 0.12);

// Metrónomo: un clic por pulso; el primero de cada compás (cada `pulsos`) suena más agudo.
export function useMetronomo(activo, bpm, pulsos = 4) {
  useEffect(() => {
    if (!activo || !(bpm > 0)) return undefined;
    let n = 0;
    clic(true);
    const id = setInterval(() => {
      n = (n + 1) % pulsos;
      clic(n === 0);
    }, 60000 / bpm);
    return () => clearInterval(id);
  }, [activo, bpm, pulsos]);
}

export function descargar(nombre, contenido, mime) {
  const blob = contenido instanceof Blob ? contenido : new Blob([contenido], { type: mime || 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}
