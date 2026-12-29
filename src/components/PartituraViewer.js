import React, { useEffect, useRef, useState } from 'react';
import { View, Image, StyleSheet, useWindowDimensions, ScrollView, Platform } from 'react-native';
import { Pressable } from './Pres';
import { Text } from './Texto';
import Ico from './Ico';
import AbcPlayer from './AbcPlayer';
import { useFotoUrl } from '../store';
import { c } from '../theme';

// items: [{tipo:'foto', id} | {tipo:'imagen'|'pdf'|'musicxml'|'abc', fuente}]
export default function PartituraViewer({ items, onAbrirImagen, semitonos = 0, titulo = '' }) {
  const n = items.length;
  return (
    <View>
      {items.map((p, i) => (
        <View key={i} style={{ marginBottom: 18 }}>
          {n > 1 && <Text style={s.pagina}>Página {i + 1} de {n}</Text>}
          <Pagina p={p} onAbrirImagen={onAbrirImagen} semitonos={semitonos} titulo={titulo} />
        </View>
      ))}
    </View>
  );
}

function Pagina({ p, onAbrirImagen, semitonos, titulo }) {
  if (p.tipo === 'foto') return <Foto id={p.id} onAbrir={onAbrirImagen} />;
  if (p.tipo === 'imagen') return <Imagen uri={p.fuente} onAbrir={onAbrirImagen} />;
  if (p.tipo === 'pdf') return <Pdf src={p.fuente} />;
  if (p.tipo === 'musicxml') return <MusicXml src={p.fuente} semitonos={semitonos} />;
  if (p.tipo === 'abc') return <AbcPlayer texto={p.fuente} semitonos={semitonos} titulo={titulo} />;
  return <Text style={s.aviso}>Formato de partitura no soportado.</Text>;
}

function Foto({ id, onAbrir }) {
  const url = useFotoUrl(id);
  if (!url) return <View style={s.cargando}><Text style={s.aviso}>Cargando…</Text></View>;
  return <Imagen uri={url} onAbrir={onAbrir} />;
}

function Imagen({ uri, onAbrir }) {
  const [ratio, setRatio] = useState(0.75);
  const [error, setError] = useState(false);
  if (error) {
    return (
      <Text style={s.aviso}>
        Este formato de imagen no se puede mostrar en este navegador. Edita el canto, elimina la foto y súbela como JPG o PNG.
      </Text>
    );
  }
  return (
    <Pressable onPress={() => onAbrir && onAbrir(uri)} style={s.hoja} accessibilityLabel="Ampliar partitura">
      <Image
        source={{ uri }}
        resizeMode="contain"
        style={{ width: '100%', aspectRatio: ratio }}
        onLoad={(e) => {
          const { width, height } = (e.nativeEvent && e.nativeEvent.source) || {};
          if (width && height) setRatio(width / height);
        }}
        onError={() => setError(true)}
      />
      <View style={s.lupa}><Ico n="magnify-plus-outline" s={22} color="#fff" /></View>
    </Pressable>
  );
}

function Pdf({ src }) {
  if (Platform.OS !== 'web') return <Text style={s.aviso}>El PDF solo se puede ver en la versión web.</Text>;
  return (
    <View>
      {React.createElement('iframe', {
        src,
        title: 'Partitura',
        style: { width: '100%', height: '78vh', border: 0, borderRadius: 8, background: '#fff' },
      })}
      {React.createElement(
        'a',
        { href: src, target: '_blank', rel: 'noopener noreferrer', style: { color: c.gold, fontFamily: 'sans-serif', fontSize: 15, padding: '8px 0', display: 'inline-block' } },
        'Abrir en una pestaña nueva ↗'
      )}
    </View>
  );
}

function MusicXml({ src, semitonos = 0 }) {
  const ref = useRef(null);
  const [err, setErr] = useState(null);
  useEffect(() => {
    let osmd;
    let cancelado = false;
    (async () => {
      try {
        const { OpenSheetMusicDisplay, TransposeCalculator } = await import('opensheetmusicdisplay');
        if (cancelado || !ref.current) return;
        osmd = new OpenSheetMusicDisplay(ref.current, { autoResize: true, drawTitle: true });
        await osmd.load(src);
        // Transposición (OSMD): se aplica si la librería la ofrece; si no, se muestra el original.
        try {
          if (semitonos && osmd.TransposeCalculator !== undefined) {
            osmd.TransposeCalculator = new TransposeCalculator();
            osmd.Sheet.Transpose = semitonos;
            osmd.updateGraphic();
          }
        } catch (e) {}
        osmd.render();
      } catch (e) {
        setErr('No se pudo cargar la partitura.');
      }
    })();
    return () => {
      cancelado = true;
      try { osmd && osmd.clear(); } catch (e) {}
    };
  }, [src, semitonos]);
  return (
    <View style={s.hojaBlanca}>
      {!!err && <Text style={[s.aviso, { color: '#444' }]}>{err}</Text>}
      {React.createElement('div', { ref, style: { width: '100%', overflowX: 'auto' } })}
    </View>
  );
}

// Pantalla completa con zoom (botones − / +) y desplazamiento en ambas direcciones.
export function VisorZoom({ uri, onCerrar }) {
  const { width } = useWindowDimensions();
  const pasos = [1, 1.5, 2, 3, 4];
  const [k, setK] = useState(0);
  const [ratio, setRatio] = useState(0.75);
  const z = pasos[k];
  return (
    <View style={s.overlay}>
      <ScrollView style={{ flex: 1 }}>
        <ScrollView horizontal>
          <Image
            source={{ uri }}
            resizeMode="contain"
            style={{ width: width * z, height: (width * z) / ratio, backgroundColor: '#fff' }}
            onLoad={(e) => {
              const { width: w, height: h } = (e.nativeEvent && e.nativeEvent.source) || {};
              if (w && h) setRatio(w / h);
            }}
          />
        </ScrollView>
      </ScrollView>
      <View style={s.controles}>
        <Pressable onPress={() => setK((v) => Math.max(0, v - 1))} style={s.ctrl} accessibilityLabel="Alejar">
          <Ico n="minus" s={26} color={c.text} />
        </Pressable>
        <Text style={s.zoom}>{Math.round(z * 100)}%</Text>
        <Pressable onPress={() => setK((v) => Math.min(pasos.length - 1, v + 1))} style={s.ctrl} accessibilityLabel="Acercar">
          <Ico n="plus" s={26} color={c.text} />
        </Pressable>
        <Pressable onPress={onCerrar} style={[s.ctrl, { backgroundColor: c.gold }]} accessibilityLabel="Cerrar">
          <Ico n="close" s={26} color={c.onGold} />
        </Pressable>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  pagina: { color: c.muted, fontSize: 15, marginBottom: 8 },
  aviso: { color: c.muted, fontSize: 16, textAlign: 'center', padding: 16 },
  cargando: { height: 200, alignItems: 'center', justifyContent: 'center', backgroundColor: c.card, borderRadius: 8 },
  hoja: { backgroundColor: '#fff', borderRadius: 8, overflow: 'hidden' },
  hojaBlanca: { backgroundColor: '#fff', borderRadius: 8, padding: 8 },
  lupa: { position: 'absolute', right: 10, bottom: 10, backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: 18, padding: 6 },
  overlay: {
    position: Platform.OS === 'web' ? 'fixed' : 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 500,
    backgroundColor: 'rgba(0,0,0,0.96)',
  },
  controles: {
    position: 'absolute', top: 12, right: 12,
    flexDirection: 'row', alignItems: 'center', gap: 10,
    backgroundColor: 'rgba(31,27,25,0.92)', borderRadius: 28, padding: 8,
  },
  ctrl: { width: 44, height: 44, borderRadius: 22, backgroundColor: c.card2, alignItems: 'center', justifyContent: 'center' },
  zoom: { color: c.text, fontSize: 15, minWidth: 48, textAlign: 'center' },
});
