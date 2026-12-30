import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { Pressable } from './Pres';
import { Text } from './Texto';
import Ico from './Ico';
import { audioCtx, useMetronomo, descargar } from '../audio';
import { c } from '../theme';

const nombreArchivo = (t) => (t || 'partitura').toLowerCase().replace(/[^a-z0-9áéíóúñ]+/gi, '-').replace(/^-|-$/g, '') || 'partitura';
const leerBpm = (abc) => {
  const m = /^Q:\s*(?:\d+\/\d+\s*=\s*)?(\d+)/m.exec(abc);
  return m ? parseInt(m[1], 10) : 90;
};
const leerPulsos = (abc) => {
  const m = /^M:\s*(\d+)\/(\d+)/m.exec(abc);
  return m ? (m[2] === '8' && +m[1] % 3 === 0 ? +m[1] / 3 : +m[1]) : 4;
};

// Partitura ABC con: transposición visual, reproducción (tempo / bucle), metrónomo y exportación.
export default function AbcPlayer({ texto, semitonos = 0, titulo, compasesPorLinea = 0, alPreparar }) {
  const ref = useRef(null);
  const visual = useRef(null);
  const lib = useRef(null);
  const sintetizador = useRef(null);
  const temporizador = useRef(null);
  const [tempo, setTempo] = useState(100);
  const [sonando, setSonando] = useState(false);
  const [pausado, setPausado] = useState(false);
  const finRef = useRef(0);
  const restante = useRef(0);
  const [bucle, setBucle] = useState(false);
  const [metro, setMetro] = useState(false);
  const [aviso, setAviso] = useState('');

  useMetronomo(metro, leerBpm(texto) * (tempo / 100), leerPulsos(texto));

  const parar = () => {
    clearTimeout(temporizador.current);
    try { sintetizador.current && sintetizador.current.stop(); } catch (e) {}
    sintetizador.current = null;
    setSonando(false);
    setPausado(false);
    restante.current = 0;
  };

  const alTerminar = () => {
    sintetizador.current = null;
    setSonando(false);
    setPausado(false);
    if (bucleRef.current) reproducir();
  };
  const pausar = () => {
    try { sintetizador.current && sintetizador.current.pause(); } catch (e) {}
    clearTimeout(temporizador.current);
    restante.current = Math.max(0, finRef.current - Date.now());
    setSonando(false);
    setPausado(true);
  };
  const continuar = () => {
    try { sintetizador.current && sintetizador.current.resume(); } catch (e) { return reproducir(); }
    finRef.current = Date.now() + restante.current;
    temporizador.current = setTimeout(alTerminar, restante.current);
    setPausado(false);
    setSonando(true);
  };
  const desdeInicio = () => { parar(); setTimeout(reproducir, 60); };

  useEffect(() => {
    let cancelado = false;
    parar();
    (async () => {
      try {
        const mod = await import('abcjs');
        const abcjs = mod.default || mod;
        lib.current = abcjs;
        if (cancelado || !ref.current) return;
        const op = { responsive: 'resize', visualTranspose: semitonos };
        if (compasesPorLinea > 0) op.wrap = { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: compasesPorLinea };
        const r = abcjs.renderAbc(ref.current, texto, op);
        visual.current = r && r[0];
      } catch (e) {
        setAviso('No se pudo dibujar la partitura: ' + (e && e.message ? e.message : e));
      }
    })();
    return () => { cancelado = true; };
  }, [texto, semitonos, compasesPorLinea]);

  useEffect(() => parar, []);

  const reproducir = async () => {
    setAviso('');
    const abcjs = lib.current;
    try {
      if (!abcjs || !abcjs.synth || !visual.current) throw new Error('el reproductor no está disponible');
      if (!abcjs.synth.supportsAudio()) throw new Error('este navegador no admite audio');
      const ctx = audioCtx();
      const s = new abcjs.synth.CreateSynth();
      const factor = 100 / tempo;
      await s.init({
        audioContext: ctx,
        visualObj: visual.current,
        millisecondsPerMeasure: visual.current.millisecondsPerMeasure() * factor,
      });
      await s.prime();
      s.start();
      sintetizador.current = s;
      setSonando(true);
      const ms = visual.current.getTotalTime() * 1000 * factor + 400;
      finRef.current = Date.now() + ms;
      temporizador.current = setTimeout(alTerminar, ms);
    } catch (e) {
      setSonando(false);
      setAviso('No se pudo reproducir (' + (e && e.message ? e.message : e) + '). Necesita conexión a internet la primera vez para cargar los sonidos.');
    }
  };
  const bucleRef = useRef(false);
  bucleRef.current = bucle;

  const abcTransportado = () => {
    const abcjs = lib.current;
    try {
      if (semitonos && abcjs && abcjs.strTranspose && visual.current) return abcjs.strTranspose(texto, visual.current, semitonos);
    } catch (e) {}
    return texto;
  };

  if (alPreparar) alPreparar(abcTransportado);

  const exportarAbc = () => descargar(nombreArchivo(titulo) + '.abc', abcTransportado(), 'text/plain');
  const exportarMidi = () => {
    try {
      const abcjs = lib.current;
      const midi = abcjs.synth.getMidiFile(abcTransportado(), { midiOutputType: 'binary' });
      const datos = Array.isArray(midi) ? midi[0] : midi;
      descargar(nombreArchivo(titulo) + '.mid', new Blob([new Uint8Array(datos)], { type: 'audio/midi' }));
    } catch (e) {
      setAviso('No se pudo crear el archivo MIDI.');
    }
  };
  const svgTexto = () => {
    const svg = ref.current && ref.current.querySelector('svg');
    if (!svg) return null;
    const clon = svg.cloneNode(true);
    if (!clon.getAttribute('xmlns')) clon.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
    const vb = (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number);
    if (vb.length === 4) {
      clon.setAttribute('width', vb[2]);
      clon.setAttribute('height', vb[3]);
    }
    return { xml: new XMLSerializer().serializeToString(clon), w: vb[2] || svg.clientWidth, h: vb[3] || svg.clientHeight };
  };
  const exportarPng = () => {
    const d = svgTexto();
    if (!d) return setAviso('Aún no hay partitura para exportar.');
    const img = new window.Image();
    img.onload = () => {
      const k = 2;
      const cv = document.createElement('canvas');
      cv.width = d.w * k;
      cv.height = d.h * k;
      const g = cv.getContext('2d');
      g.fillStyle = '#fff';
      g.fillRect(0, 0, cv.width, cv.height);
      g.drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob((b) => b && descargar(nombreArchivo(titulo) + '.png', b), 'image/png');
    };
    img.onerror = () => setAviso('No se pudo crear la imagen.');
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(d.xml);
  };
  const exportarPdf = () => {
    const d = svgTexto();
    if (!d) return setAviso('Aún no hay partitura para exportar.');
    const w = window.open('', '_blank');
    if (!w) return setAviso('El navegador bloqueó la ventana. Permite ventanas emergentes e inténtalo de nuevo.');
    w.document.write('<html><head><title>' + (titulo || 'Partitura') + '</title><style>body{margin:12mm}svg{width:100%;height:auto}</style></head><body>' + d.xml + '</body></html>');
    w.document.close();
    w.focus();
    setTimeout(() => w.print(), 400);
  };

  const B = ({ icono, texto: t, onPress, activo, etiqueta }) => (
    <Pressable onPress={onPress} accessibilityLabel={etiqueta || t} style={[s.btn, activo && { backgroundColor: c.gold }]}>
      {!!icono && <Ico n={icono} s={20} color={activo ? c.onGold : c.gold} />}
      {!!t && <Text style={[s.btnTxt, activo && { color: c.onGold }]}>{t}</Text>}
    </Pressable>
  );

  return (
    <View>
      <View style={s.fila}>
        <B icono={sonando ? 'pause' : 'play'} texto={sonando ? 'Pausa' : pausado ? 'Seguir' : 'Reproducir'} onPress={sonando ? pausar : pausado ? continuar : reproducir} activo={sonando} />
        <B icono="skip-previous" onPress={desdeInicio} etiqueta="Desde el inicio" />
        {(sonando || pausado) && <B icono="stop" onPress={parar} etiqueta="Detener" />}
        <B icono="repeat" onPress={() => setBucle((v) => !v)} activo={bucle} etiqueta="Repetir en bucle" />
        <B icono="metronome" onPress={() => setMetro((v) => !v)} activo={metro} etiqueta="Metrónomo" />
        <View style={s.tempo}>
          <Pressable onPress={() => setTempo((v) => Math.max(40, v - 10))} hitSlop={8} accessibilityLabel="Más lento"><Ico n="minus" s={20} color={c.gold} /></Pressable>
          <Text style={s.tempoTxt}>{tempo}%</Text>
          <Pressable onPress={() => setTempo((v) => Math.min(200, v + 10))} hitSlop={8} accessibilityLabel="Más rápido"><Ico n="plus" s={20} color={c.gold} /></Pressable>
        </View>
      </View>
      {!!aviso && <Text style={s.aviso}>{aviso}</Text>}
      <View style={s.hoja}>{React.createElement('div', { ref, style: { width: '100%' } })}</View>
      <View style={s.fila}>
        <Text style={s.et}>Exportar:</Text>
        <B texto=".abc" onPress={exportarAbc} />
        <B texto=".mid" onPress={exportarMidi} />
        <B texto="PNG" onPress={exportarPng} />
        <B texto="PDF" onPress={exportarPdf} />
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  fila: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginVertical: 8 },
  btn: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: c.gold, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  btnTxt: { color: c.gold, fontSize: 14, fontWeight: '600' },
  tempo: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: c.card, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  tempoTxt: { color: c.text, fontSize: 14, minWidth: 44, textAlign: 'center' },
  hoja: { backgroundColor: '#fff', borderRadius: 8, padding: 8 },
  aviso: { color: c.muted, fontSize: 14, marginVertical: 4 },
  et: { color: c.muted, fontSize: 14 },
});
