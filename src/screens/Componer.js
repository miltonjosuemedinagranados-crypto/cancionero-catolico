import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text, TextInput } from '../components/Texto';
import Ico from '../components/Ico';
import { BotonDorado } from '../components/Piezas';
import { useStore } from '../store';
import { useRouter } from '../router';
import { useLayout } from '../layout';
import { audioCtx, tonoMidi, descargar } from '../audio';
import { transponerTono } from '../chords';
import { COMPASES, INSTRUMENTOS_MIDI, TONOS, ARTICULACIONES, DINAMICAS, construirAbcMapa, midiDe } from '../music';
import { c, serif } from '../theme';

// Interfaz inspirada en el flujo de Maestro: 9 pestañas con subrayado de color, segunda fila de herramientas,
// partitura al centro, teclado de piano para escribir y barra de estado con la herramienta activa.
const PESTANAS = [
  { id: 'ajustes', ico: 'cog', color: '#7B8794', est: 'AJUSTES' },
  { id: 'play', ico: 'play-circle', color: '#F2C230', est: 'REPRODUCIR' },
  { id: 'notas', ico: 'music-note-quarter', color: '#E4577A', est: 'NOTAS' },
  { id: 'silencios', ico: 'music-rest-quarter', color: '#4A90D9', est: 'SILENCIOS' },
  { id: 'compas', ico: 'metronome', color: '#9B6B4A', est: 'COMPÁS Y TONO' },
  { id: 'acordes', ico: 'text-box-outline', color: '#D8453B', est: 'ACORDES Y LETRA' },
  { id: 'artic', ico: 'dots-horizontal-circle-outline', color: '#47B36B', est: 'ARTICULACIONES' },
  { id: 'alter', ico: 'music-accidental-sharp', color: '#E8892B', est: 'ALTERACIONES' },
  { id: 'dina', ico: 'volume-high', color: '#6B5BD6', est: 'DINÁMICA' },
];
const DURS = [
  { id: 16, nombre: 'Redonda', n: 'music-note-whole', r: 'music-rest-whole' },
  { id: 8, nombre: 'Blanca', n: 'music-note-half', r: 'music-rest-half' },
  { id: 4, nombre: 'Negra', n: 'music-note-quarter', r: 'music-rest-quarter' },
  { id: 2, nombre: 'Corchea', n: 'music-note-eighth', r: 'music-rest-eighth' },
  { id: 1, nombre: 'Semicorchea', n: 'music-note-sixteenth', r: 'music-rest-sixteenth' },
];
const SOST = ['C', 'C', 'D', 'D', 'E', 'F', 'F', 'G', 'G', 'A', 'A', 'B'];
const ES_SOST = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const deMidi = (m) => ({ letra: SOST[m % 12], alt: ES_SOST[m % 12] ? '^' : '', oct: Math.floor(m / 12) - 1 });
const BLANCAS = [0, 2, 4, 5, 7, 9, 11];
const NOMBRE_DUR = (d, punto) => (DURS.find((x) => x.id === d) || DURS[2]).nombre + (punto ? ' con puntillo' : '');

function Piano({ octava, activas, onTecla }) {
  const n = 14;
  const w = 100 / n;
  const clave = (i) => 12 * (octava + 1 + Math.floor(i / 7)) + BLANCAS[i % 7];
  return (
    <View style={s.piano}>
      {Array.from({ length: n }, (_, i) => {
        const m = clave(i);
        return (
          <Pressable key={'b' + i} escala={0.99} onPress={() => onTecla(m)} accessibilityLabel={'Tecla ' + m}
            style={[s.blanca, { left: i * w + '%', width: w + '%' }, activas.includes(m) && { backgroundColor: '#8DD6A0' }]} />
        );
      })}
      {Array.from({ length: n - 1 }, (_, i) => {
        const k = i % 7;
        if (k === 2 || k === 6) return null; // no hay negra entre Mi–Fa ni Si–Do
        const m = clave(i) + 1;
        return (
          <Pressable key={'n' + i} escala={0.99} onPress={() => onTecla(m)} accessibilityLabel={'Tecla sostenido ' + m}
            style={[s.negra, { left: (i + 1) * w - w * 0.3 + '%', width: w * 0.6 + '%' }, activas.includes(m) && { backgroundColor: '#2E8B57' }]} />
        );
      })}
    </View>
  );
}

function Btn({ ico, texto, onPress, activo, color, ancho, etiqueta }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={etiqueta || texto} style={[s.btn, ancho && { minWidth: ancho }, activo && { backgroundColor: color || c.gold }]}>
      {!!ico && <Ico n={ico} s={24} color={activo ? c.onGold : c.text} />}
      {!!texto && <Text style={[s.btnTxt, activo && { color: c.onGold }]}>{texto}</Text>}
    </Pressable>
  );
}

export default function Componer({ cantoId }) {
  const { guardarCanto, nuevoId, porId, cargado } = useStore();
  const origen = cantoId && cargado ? porId(cantoId) : null;
  const { navegar, volver } = useRouter();
  const { celularHorizontal } = useLayout();

  const [tab, setTab] = useState('notas');
  const [titulo, setTitulo] = useState('');
  const [compas, setCompas] = useState('4/4');
  const [tono, setTono] = useState('C');
  const [bpm, setBpm] = useState(90);
  const [prog, setProg] = useState(0);
  const [porLinea, setPorLinea] = useState(4);
  const [zoom, setZoom] = useState(1);
  const [notas, setNotas] = useState([]);
  const [sel, setSel] = useState(null);
  const [letra, setLetra] = useState('');
  const [oct, setOct] = useState(4);
  const [dur, setDur] = useState(4);
  const [punto, setPunto] = useState(false);
  const [clip, setClip] = useState(null);
  const [acorde, setAcorde] = useState('');
  const [pegado, setPegado] = useState('');
  const [aviso, setAviso] = useState('');
  const [sonando, setSonando] = useState(false);
  const [teclas, setTeclas] = useState([]);
  const [auto, setAuto] = useState(true);

  const { abc, mapa } = useMemo(() => construirAbcMapa({ titulo, compas, tono, bpm, notas, letra, programa: prog }), [titulo, compas, tono, bpm, notas, letra, prog]);
  const abcFinal = pegado.trim() && /^\s*X:/m.test(pegado) ? pegado : abc;
  const durEf = punto && dur > 1 ? Math.round(dur * 1.5) : dur;

  // ---- dibujo de la partitura
  const caja = useRef(null);
  const lib = useRef(null);
  const visual = useRef(null);
  const selRect = useRef(null);
  const mapaRef = useRef(mapa);
  mapaRef.current = mapa;
  const selRef = useRef(sel);
  selRef.current = sel;

  const pintarSel = () => {
    try {
      const svg = caja.current && caja.current.querySelector('svg');
      if (!svg) return;
      if (selRect.current && selRect.current.parentNode) selRect.current.parentNode.removeChild(selRect.current);
      selRect.current = null;
      const k = selRef.current;
      const v = visual.current;
      if (k === null || !v) return;
      const ini = (mapaRef.current.find((m) => m.idx === k) || {}).ini;
      if (ini === undefined) return;
      let el = null;
      (v.lines || []).forEach((ln) => {
        const st = ln.staff && ln.staff[0];
        if (!st) return;
        (st.voices[0] || []).forEach((e) => {
          if (e.startChar !== undefined && e.startChar >= ini && e.abselem && e.abselem.elemset && (!el || e.startChar < el.startChar)) {
            const lim = (mapaRef.current.find((m) => m.idx === k + 1) || {}).ini;
            if (lim === undefined || e.startChar < lim) el = e;
          }
        });
      });
      if (!el) return;
      let x1 = 1e9, x2 = -1e9, y1 = 1e9, y2 = -1e9;
      el.abselem.elemset.forEach((n) => {
        const b = n.getBBox();
        x1 = Math.min(x1, b.x); x2 = Math.max(x2, b.x + b.width); y1 = Math.min(y1, b.y); y2 = Math.max(y2, b.y + b.height);
      });
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('x', x1 - 4); r.setAttribute('width', x2 - x1 + 8);
      r.setAttribute('y', y1 - 26); r.setAttribute('height', y2 - y1 + 52);
      r.setAttribute('fill', 'rgba(70,120,255,0.30)');
      r.setAttribute('pointer-events', 'none');
      svg.appendChild(r);
      selRect.current = r;
    } catch (e) {}
  };

  useEffect(() => {
    let cancelado = false;
    (async () => {
      try {
        const mod = await import('abcjs');
        const abcjs = mod.default || mod;
        lib.current = abcjs;
        if (cancelado || !caja.current) return;
        const op = {
          responsive: 'resize',
          scale: zoom,
          add_classes: true,
          staffwidth: 700,
          wrap: { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: porLinea },
          clickListener: (el) => {
            if (!el || el.startChar === undefined) return;
            let k = null;
            for (const m of mapaRef.current) if (m.ini <= el.startChar) k = m.idx;
            if (k !== null) { setSel(k); setTab((t) => (t === 'play' || t === 'ajustes' ? 'notas' : t)); }
          },
        };
        const r = abcjs.renderAbc(caja.current, abcFinal, op);
        visual.current = r && r[0];
        pintarSel();
      } catch (e) {
        setAviso('No se pudo dibujar la partitura: ' + (e && e.message ? e.message : e));
      }
    })();
    return () => { cancelado = true; };
  }, [abcFinal, zoom, porLinea]);
  useEffect(() => { pintarSel(); }, [sel]);

  // ---- reproducción con piano iluminado y barra azul
  const synth = useRef(null);
  const temp = useRef(null);
  const cursor = useRef(null);
  const parar = () => {
    try { synth.current && synth.current.stop(); } catch (e) {}
    try { temp.current && temp.current.stop(); } catch (e) {}
    synth.current = null; temp.current = null;
    if (cursor.current && cursor.current.parentNode) cursor.current.parentNode.removeChild(cursor.current);
    cursor.current = null;
    setSonando(false); setTeclas([]);
  };
  useEffect(() => parar, []);
  const reproducir = async () => {
    setAviso('');
    parar();
    const abcjs = lib.current;
    try {
      if (!abcjs || !visual.current) throw new Error('la partitura aún no está lista');
      if (!abcjs.synth.supportsAudio()) throw new Error('este navegador no admite audio');
      const s = new abcjs.synth.CreateSynth();
      await s.init({ audioContext: audioCtx(), visualObj: visual.current });
      await s.prime();
      const svg = caja.current.querySelector('svg');
      const barra = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      barra.setAttribute('fill', 'rgba(70,120,255,0.35)');
      barra.setAttribute('pointer-events', 'none');
      svg.appendChild(barra);
      cursor.current = barra;
      const t = new abcjs.TimingCallbacks(visual.current, {
        eventCallback: (ev) => {
          if (!ev) { parar(); return 'continue'; }
          barra.setAttribute('x', ev.left - 3); barra.setAttribute('width', 8);
          barra.setAttribute('y', ev.top); barra.setAttribute('height', ev.height);
          setTeclas((ev.midiPitches || []).map((p) => p.pitch));
          if (auto && caja.current && caja.current.scrollIntoView) {
            try { barra.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {}
          }
          return undefined;
        },
      });
      s.start();
      t.start();
      synth.current = s; temp.current = t;
      setSonando(true);
    } catch (e) {
      parar();
      setAviso('No se pudo reproducir (' + (e && e.message ? e.message : e) + '). Necesita internet la primera vez para cargar los sonidos.');
    }
  };

  // ---- edición
  const destino = () => (sel !== null && sel < notas.length ? sel : notas.length - 1);
  const insertar = (n) => {
    setAviso('');
    const i = sel !== null && sel < notas.length ? sel + 1 : notas.length;
    setNotas((v) => [...v.slice(0, i), n, ...v.slice(i)]);
    setSel(i);
  };
  const cambiar = (fn) => {
    const k = destino();
    if (k < 0) return setAviso('Escribe una nota primero.');
    setNotas((v) => v.map((n, i) => (i === k ? fn(n) : n)));
    setSel(k);
  };
  const tecla = (m) => {
    try { tonoMidi(m); } catch (e) {}
    const p = deMidi(m);
    insertar({ tipo: 'n', ...p, dur: durEf, acorde: acorde.trim() });
    setAcorde('');
  };
  const silencio = (d) => insertar({ tipo: 'r', dur: punto && d > 1 ? Math.round(d * 1.5) : d });
  const quitar = () => {
    if (sel === null) return setNotas((v) => v.slice(0, -1));
    setNotas((v) => v.filter((_, i) => i !== sel));
    setSel(sel > 0 ? sel - 1 : notas.length > 1 ? 0 : null);
  };
  const moverSel = (d) => setSel((k) => (notas.length ? Math.max(0, Math.min(notas.length - 1, (k === null ? (d > 0 ? -1 : notas.length) : k) + d)) : null));
  const tono_ = (d) => cambiar((n) => {
    if (n.tipo !== 'n') return n;
    const m = Math.max(24, Math.min(100, midiDe(n) + d));
    try { tonoMidi(m); } catch (e) {}
    return { ...n, ...deMidi(m) };
  });
  const largo = (d) => cambiar((n) => {
    const orden = [1, 2, 4, 8, 16];
    const i = orden.indexOf(n.dur);
    if (i < 0) return n;
    return { ...n, dur: orden[Math.max(0, Math.min(4, i + d))] };
  });
  const alterar = (a) => cambiar((n) => (n.tipo === 'n' ? { ...n, alt: a } : n));

  const guardar = async () => {
    if (!notas.length && abcFinal === abc) return setAviso('Agrega al menos una nota.');
    try {
      if (origen) {
        await guardarCanto({ ...origen, partitura: [...origen.partitura, { id: 'abc' + Date.now().toString(36), tipo: 'abc', fuente: abcFinal }] });
        return navegar('/cancion/' + origen.id, { reemplazar: true });
      }
      const id = nuevoId();
      await guardarCanto({ id, titulo: titulo.trim() || 'Composición nueva', autor: '', tono: transponerTono(tono, 0, 'latino'), secciones: [], letra: '', partitura: [{ id: 'abc' + Date.now().toString(36), tipo: 'abc', fuente: abcFinal }] });
      navegar('/cancion/' + id, { reemplazar: true });
    } catch (e) {
      setAviso('No se pudo guardar: ' + (e && e.message ? e.message : e));
    }
  };
  const nombreArchivo = (titulo || 'composicion').toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const exportarMidi = () => {
    try {
      const midi = lib.current.synth.getMidiFile(abcFinal, { midiOutputType: 'binary' });
      descargar(nombreArchivo + '.mid', new Blob([new Uint8Array(Array.isArray(midi) ? midi[0] : midi)], { type: 'audio/midi' }));
    } catch (e) { setAviso('No se pudo crear el MIDI.'); }
  };

  // ---- fila 2 según pestaña
  const nSel = sel !== null ? notas[sel] : null;
  const subfila = () => {
    switch (tab) {
      case 'play':
        return (
          <View style={s.sub}>
            <Btn ico={sonando ? 'stop' : 'play'} onPress={sonando ? parar : reproducir} activo={sonando} color="#4CAF50" etiqueta="Reproducir o parar" />
            <Btn ico="skip-previous" onPress={() => { parar(); setSel(null); }} etiqueta="Inicio" />
            <Btn texto={auto ? 'Auto-desplazar' : 'Sin desplazar'} onPress={() => setAuto((v) => !v)} />
            <Btn texto={porLinea + ' por línea'} onPress={() => setPorLinea((v) => (v >= 8 ? 1 : v + 1))} />
            <Btn ico="magnify-minus-outline" onPress={() => setZoom((v) => Math.max(0.6, +(v - 0.15).toFixed(2)))} etiqueta="Alejar" />
            <Btn ico="magnify-plus-outline" onPress={() => setZoom((v) => Math.min(2, +(v + 0.15).toFixed(2)))} etiqueta="Acercar" />
          </View>
        );
      case 'notas':
        return (
          <View style={s.sub}>
            {DURS.map((d) => <Btn key={d.id} ico={d.n} onPress={() => setDur(d.id)} activo={dur === d.id} color={PESTANAS[2].color} etiqueta={d.nombre} />)}
            <Btn texto="Puntillo" onPress={() => setPunto((v) => !v)} activo={punto} color={PESTANAS[2].color} />
            <Btn ico="undo" texto="Deshacer" onPress={quitar} />
          </View>
        );
      case 'silencios':
        return <View style={s.sub}>{DURS.map((d) => <Btn key={d.id} ico={d.r} onPress={() => silencio(d.id)} etiqueta={'Silencio de ' + d.nombre} />)}<Btn texto="Puntillo" onPress={() => setPunto((v) => !v)} activo={punto} color={PESTANAS[3].color} /></View>;
      case 'compas':
        return (
          <View style={s.sub}>
            {Object.keys(COMPASES).map((k) => <Btn key={k} texto={k} onPress={() => setCompas(k)} activo={compas === k} color={PESTANAS[4].color} />)}
            {TONOS.slice(0, 13).map((k) => <Btn key={k} texto={transponerTono(k, 0, 'latino')} onPress={() => setTono(k)} activo={tono === k} color={PESTANAS[4].color} />)}
          </View>
        );
      case 'acordes':
        return (
          <View style={s.sub}>
            <TextInput value={acorde} onChangeText={setAcorde} placeholder={sel !== null ? 'Acorde para la nota (ej. Am)' : 'Acorde para la próxima nota (ej. Am)'} placeholderTextColor={c.muted} style={s.campo} autoCapitalize="none" />
            {sel !== null && <Btn texto="Poner" onPress={() => { cambiar((n) => ({ ...n, acorde: acorde.trim() })); setAcorde(''); }} />}
          </View>
        );
      case 'artic':
        return <View style={s.sub}>{ARTICULACIONES.map((a) => <Btn key={a.id} texto={a.nombre} onPress={() => cambiar((n) => ({ ...n, art: n.art === a.id ? '' : a.id }))} activo={!!nSel && nSel.art === a.id} color={PESTANAS[6].color} />)}<Btn texto="Ligadura" onPress={() => cambiar((n) => ({ ...n, liga: !n.liga }))} activo={!!nSel && !!nSel.liga} color={PESTANAS[6].color} /></View>;
      case 'alter':
        return (
          <View style={s.sub}>
            <Btn ico="music-accidental-natural" onPress={() => alterar('')} etiqueta="Becuadro" />
            <Btn ico="music-accidental-sharp" onPress={() => alterar('^')} activo={!!nSel && nSel.alt === '^'} color={PESTANAS[7].color} etiqueta="Sostenido" />
            <Btn ico="music-accidental-flat" onPress={() => alterar('_')} activo={!!nSel && nSel.alt === '_'} color={PESTANAS[7].color} etiqueta="Bemol" />
            <Btn texto="Octava −" onPress={() => tono_(-12)} />
            <Btn texto="Octava +" onPress={() => tono_(12)} />
          </View>
        );
      case 'dina':
        return <View style={s.sub}>{DINAMICAS.map((d) => <Btn key={d} texto={d} onPress={() => cambiar((n) => ({ ...n, din: n.din === d ? '' : d }))} activo={!!nSel && nSel.din === d} color={PESTANAS[8].color} />)}</View>;
      default:
        return null;
    }
  };

  const estado = {
    ajustes: 'AJUSTES DE LA PARTITURA',
    play: sonando ? 'REPRODUCIENDO…' : 'REPRODUCCIÓN',
    notas: '1 ' + NOMBRE_DUR(dur, punto).toUpperCase(),
    silencios: 'SILENCIOS · ' + NOMBRE_DUR(dur, punto).toUpperCase(),
  }[tab] || (PESTANAS.find((p) => p.id === tab) || {}).est;

  const editar = sel !== null && notas.length > 0 && tab !== 'ajustes' && tab !== 'play';
  const tabsBar = (
    <View style={s.tabs}>
      {PESTANAS.map((p, i) => (
        <Pressable key={p.id} onPress={() => { setTab(p.id); if (p.id !== 'play') parar(); }} escala={0.92} accessibilityLabel={p.est} style={[s.tab, { borderBottomColor: p.color }, tab === p.id && { backgroundColor: c.deep }]}>
          <Ico n={p.ico} s={26} color={tab === p.id ? p.color : c.text} />
          <Text style={s.tabN}>{i + 1}</Text>
        </Pressable>
      ))}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      <View style={s.barra}>
        <Pressable onPress={volver} hitSlop={10} accessibilityLabel="Volver"><Ico n="arrow-left" s={26} color={c.gold} /></Pressable>
        <Text style={s.cab} numberOfLines={1}>Compositor</Text>
        <Btn ico="content-save" texto={celularHorizontal ? '' : 'Guardar'} onPress={guardar} activo color={c.gold} />
      </View>
      {tabsBar}
      {subfila()}
      {editar && (
        <View style={s.edit}>
          <Btn ico="chevron-left" onPress={() => moverSel(-1)} etiqueta="Nota anterior" />
          <Btn ico="chevron-right" onPress={() => moverSel(1)} etiqueta="Nota siguiente" />
          <Btn ico="arrow-up" onPress={() => tono_(1)} etiqueta="Subir semitono" />
          <Btn ico="arrow-down" onPress={() => tono_(-1)} etiqueta="Bajar semitono" />
          <Btn texto="½" onPress={() => largo(-1)} etiqueta="Más corta" />
          <Btn texto="×2" onPress={() => largo(1)} etiqueta="Más larga" />
          <Btn ico="content-copy" onPress={() => setClip(nSel)} etiqueta="Copiar" />
          <Btn ico="content-paste" onPress={() => clip && insertar({ ...clip })} etiqueta="Pegar" />
          <Btn ico="delete-outline" onPress={quitar} etiqueta="Quitar nota" />
          <Btn ico="close" onPress={() => setSel(null)} etiqueta="Quitar selección" />
        </View>
      )}

      <ScrollView style={{ flex: 1 }} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1 }}>
        {tab === 'ajustes' ? (
          <View style={s.panel}>
            <TextInput value={titulo} onChangeText={setTitulo} placeholder="Título de la partitura" placeholderTextColor={c.muted} style={s.input} />
            <Text style={s.et}>Tempo</Text>
            <View style={s.fila}>
              <Btn texto="−" onPress={() => setBpm((v) => Math.max(40, v - 5))} />
              <Text style={s.valor}>♩ = {bpm}</Text>
              <Btn texto="+" onPress={() => setBpm((v) => Math.min(220, v + 5))} />
            </View>
            <Text style={s.et}>Compás</Text>
            <View style={s.fila}>{Object.keys(COMPASES).map((k) => <Btn key={k} texto={k} onPress={() => setCompas(k)} activo={compas === k} />)}</View>
            <Text style={s.et}>Tonalidad</Text>
            <View style={s.fila}>{TONOS.map((k) => <Btn key={k} texto={transponerTono(k, 0, 'latino')} onPress={() => setTono(k)} activo={tono === k} />)}</View>
            <Text style={s.et}>Instrumento (sonido)</Text>
            <View style={s.fila}>{INSTRUMENTOS_MIDI.map((x) => <Btn key={x.prog} texto={x.nombre} onPress={() => setProg(x.prog)} activo={prog === x.prog} />)}</View>
            <Text style={s.et}>Letra (sílabas separadas con guion: A-ve Ma-rí-a)</Text>
            <TextInput value={letra} onChangeText={setLetra} multiline placeholder="Letra opcional" placeholderTextColor={c.muted} style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]} />
            <Text style={s.et}>¿Ya tienes el código ABC? Pégalo aquí (reemplaza lo escrito)</Text>
            <TextInput value={pegado} onChangeText={setPegado} multiline placeholder={'X:1\nT:...\nK:C'} placeholderTextColor={c.muted} autoCapitalize="none" style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]} />
            <View style={[s.fila, { marginTop: 14 }]}>
              <Btn ico="download" texto=".abc" onPress={() => descargar(nombreArchivo + '.abc', abcFinal, 'text/plain')} />
              <Btn ico="download" texto=".mid" onPress={exportarMidi} />
              <Btn ico="trash-can-outline" texto="Borrar todo" onPress={() => { setNotas([]); setSel(null); }} />
            </View>
            <View style={{ marginTop: 16 }}><BotonDorado texto="LISTO" onPress={() => setTab('notas')} /></View>
          </View>
        ) : null}

        <View style={[s.hoja, tab === 'ajustes' && { display: 'none' }]}>
          <Text style={s.tituloHoja}>{titulo || 'Sin título'}</Text>
          <Text style={s.subHoja}>♩ = {bpm} · {compas} · {transponerTono(tono, 0, 'latino')}</Text>
          {React.createElement('div', { ref: caja, style: { width: '100%', minHeight: 120 } })}
        </View>
        {!!aviso && <Text style={s.aviso}>{aviso}</Text>}
        {!!origen && origen.partitura.some((x) => x.tipo === 'foto' || x.tipo === 'imagen') && tab !== 'ajustes' && (
          <Text style={s.aviso}>Este canto tiene una partitura en foto. Para transponerla usa «Transponer partitura» (foto a notas) desde el inicio.</Text>
        )}
      </ScrollView>

      {tab !== 'ajustes' && (
        <View style={s.base}>
          {(tab === 'play' || tab === 'notas' || tab === 'silencios' || tab === 'acordes' || tab === 'artic' || tab === 'alter' || tab === 'dina') && (
            <View>
              <View style={s.octavas}>
                <Btn ico="chevron-left" onPress={() => setOct((v) => Math.max(2, v - 1))} etiqueta="Octava más grave" />
                <Text style={s.valor}>Octavas {oct}–{oct + 1}</Text>
                <Btn ico="chevron-right" onPress={() => setOct((v) => Math.min(6, v + 1))} etiqueta="Octava más aguda" />
              </View>
              <Piano octava={oct} activas={teclas} onTecla={tecla} />
            </View>
          )}
        </View>
      )}
      <View style={s.estado}><Text style={s.estadoTxt}>{estado}{sel !== null && notas[sel] ? ' · nota ' + (sel + 1) + ' de ' + notas.length : ''}</Text></View>
    </View>
  );
}

const s = StyleSheet.create({
  barra: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, gap: 10 },
  cab: { color: c.text, fontSize: 24, fontFamily: serif, flex: 1, marginLeft: 6 },
  tabs: { flexDirection: 'row', backgroundColor: c.card },
  tab: { flex: 1, alignItems: 'center', paddingTop: 6, paddingBottom: 4, borderBottomWidth: 4, borderBottomColor: c.border },
  tabN: { color: c.muted, fontSize: 9 },
  sub: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, backgroundColor: c.deep, alignItems: 'center' },
  edit: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, backgroundColor: '#3B5BA9', alignItems: 'center' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minWidth: 44, minHeight: 44, paddingHorizontal: 10, borderRadius: 10, backgroundColor: c.card },
  btnTxt: { color: c.text, fontSize: 13, fontWeight: '600' },
  campo: { flex: 1, minWidth: 200, backgroundColor: c.card, color: c.text, borderRadius: 10, padding: 10, fontSize: 15, borderWidth: 1, borderColor: c.border },
  hoja: { backgroundColor: c.text, margin: 8, borderRadius: 6, padding: 12, minHeight: 200 },
  tituloHoja: { color: '#111', fontSize: 26, fontWeight: '700', textAlign: 'center' },
  subHoja: { color: '#555', fontSize: 12, textAlign: 'center', marginBottom: 6 },
  base: { backgroundColor: c.deep },
  octavas: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 12, paddingVertical: 4 },
  piano: { height: 120, marginHorizontal: 0, backgroundColor: '#000' },
  blanca: { position: 'absolute', top: 0, bottom: 0, backgroundColor: '#fff', borderRightWidth: 1, borderColor: '#999' },
  negra: { position: 'absolute', top: 0, height: '62%', backgroundColor: '#111', borderBottomLeftRadius: 4, borderBottomRightRadius: 4, zIndex: 2 },
  estado: { backgroundColor: c.card, paddingHorizontal: 14, paddingVertical: 6 },
  estadoTxt: { color: c.muted, fontSize: 11, letterSpacing: 0.6 },
  aviso: { color: c.text, backgroundColor: c.card, borderRadius: 10, padding: 12, margin: 8, fontSize: 13, lineHeight: 19 },
  panel: { padding: 16 },
  input: { backgroundColor: c.card, color: c.text, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: c.border, marginTop: 8 },
  et: { color: c.muted, fontSize: 13, marginTop: 14, marginBottom: 6 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  valor: { color: c.text, fontSize: 15, minWidth: 80, textAlign: 'center' },
});
