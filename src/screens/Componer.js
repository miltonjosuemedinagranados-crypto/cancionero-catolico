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
import { COMPASES, INSTRUMENTOS_MIDI, TONOS, ARTICULACIONES, DINAMICAS, CLAVES, construirAbcMapa, midiDe, mapaTono } from '../music';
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
const deMidi = (m) => ({ letra: SOST[m % 12], alt: ES_SOST[m % 12] ? '^' : '=', oct: Math.floor(m / 12) - 1 });
const LET = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const BLANCAS = [0, 2, 4, 5, 7, 9, 11];
const NOMBRE_DUR = (d, punto) => (DURS.find((x) => x.id === d) || DURS[2]).nombre + (punto ? ' con puntillo' : '');

const celularCompacto = () => 6;
function Piano({ octava, activas, onTecla, alto = 120 }) {
  const n = 14;
  const w = 100 / n;
  const clave = (i) => 12 * (octava + 1 + Math.floor(i / 7)) + BLANCAS[i % 7];
  return (
    <View style={[s.piano, { height: alto }]}>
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

let COMPACTO = false;
function Btn({ ico, texto, onPress, activo, color, ancho, etiqueta }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={etiqueta || texto} style={[s.btn, COMPACTO && s.btnC, ancho && { minWidth: ancho }, activo && { backgroundColor: color || c.gold }]}>
      {!!ico && <Ico n={ico} s={COMPACTO ? 20 : 24} color={activo ? c.onGold : c.text} />}
      {!!texto && <Text style={[s.btnTxt, activo && { color: c.onGold }]}>{texto}</Text>}
    </Pressable>
  );
}

export default function Componer({ cantoId }) {
  const { guardarCanto, nuevoId, porId, cargado } = useStore();
  const origen = cantoId && cargado ? porId(cantoId) : null;
  const { navegar, volver } = useRouter();
  const { celularHorizontal } = useLayout();
  COMPACTO = celularHorizontal;

  const [tab, setTab] = useState('notas');
  const [titulo, setTitulo] = useState('');
  const [compas, setCompas] = useState('4/4');
  const [tono, setTono] = useState('C');
  const [bpm, setBpm] = useState(90);
  const [porLinea, setPorLinea] = useState(4);
  const [zoom, setZoom] = useState(1);
  const [pent, setPent] = useState([{ clave: 'treble', prog: 0, notas: [] }]);
  const [act, setAct] = useState(0);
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
  const [pausado, setPausado] = useState(false);
  const [teclas, setTeclas] = useState([]);
  const [auto, setAuto] = useState(true);

  const { abc, mapa } = useMemo(() => construirAbcMapa({ titulo, compas, tono, bpm, pent, letra }), [titulo, compas, tono, bpm, pent, letra]);
  const km = useMemo(() => mapaTono(tono), [tono]);
  const notas = (pent[act] || pent[0]).notas;
  const hayNotas = pent.some((p) => p.notas.length);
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

  // Posiciones de cada nota dibujada: [{v, k, li, x1, x2, y1, y2}]
  const recopilar = () => {
    const out = [];
    const vis = visual.current;
    if (!vis) return out;
    let li = -1;
    (vis.lines || []).forEach((ln) => {
      if (!ln.staff) return;
      li += 1;
      ln.staff.forEach((st) => {
        ((st.voices && st.voices[0]) || []).forEach((e) => {
          if (e.startChar === undefined || !e.abselem || !e.abselem.elemset) return;
          const m = mapaRef.current.find((q) => e.startChar >= q.ini && e.startChar < q.fin);
          if (!m) return;
          let x1 = 1e9, x2 = -1e9, y1 = 1e9, y2 = -1e9;
          e.abselem.elemset.forEach((n) => {
            try {
              const b = n.getBBox();
              x1 = Math.min(x1, b.x); x2 = Math.max(x2, b.x + b.width); y1 = Math.min(y1, b.y); y2 = Math.max(y2, b.y + b.height);
            } catch (er) {}
          });
          if (x1 < 1e9) out.push({ v: m.v, k: m.idx, li, x1, x2, y1, y2 });
        });
      });
    });
    return out;
  };

  const pintarSel = () => {
    try {
      const svg = caja.current && caja.current.querySelector('svg');
      if (!svg) return;
      if (selRect.current && selRect.current.parentNode) selRect.current.parentNode.removeChild(selRect.current);
      selRect.current = null;
      const q = selRef.current;
      if (!q) return;
      const n = recopilar().find((x) => x.v === q.v && x.k === q.k);
      if (!n) return;
      const r = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      r.setAttribute('x', n.x1 - 4); r.setAttribute('width', n.x2 - n.x1 + 8);
      r.setAttribute('y', n.y1 - 22); r.setAttribute('height', n.y2 - n.y1 + 44);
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
          wrap: { minSpacing: 1.8, maxSpacing: 2.7, preferredMeasuresPerLine: porLinea },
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
    setSonando(false); setPausado(false); setTeclas([]);
  };
  const pausar = () => {
    try { synth.current && synth.current.pause(); } catch (e) {}
    try { temp.current && temp.current.pause(); } catch (e) {}
    setSonando(false); setPausado(true);
  };
  const continuar = () => {
    try { synth.current && synth.current.resume(); } catch (e) { return reproducir(); }
    try { temp.current && temp.current.pause(); } catch (e) {}
    setPausado(false); setSonando(true);
  };
  const desdeInicio = () => { parar(); setTimeout(reproducir, 80); };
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
  const ponerNotas = (v, fn) => setPent((P) => P.map((p, i) => (i === v ? { ...p, notas: fn(p.notas) } : p)));
  const activar = (v) => { setAct(v); setOct(((pent[v] || {}).clave === 'bass') ? 2 : 4); };
  const insertarEn = (v, i, n) => {
    setAviso('');
    ponerNotas(v, (arr) => [...arr.slice(0, i), n, ...arr.slice(i)]);
    setSel({ v, k: i });
  };
  const insertar = (n) => {
    const arr = (pent[act] || pent[0]).notas;
    const i = sel && sel.v === act && sel.k < arr.length ? sel.k + 1 : arr.length;
    insertarEn(act, i, n);
  };
  const destino = () => {
    if (sel && pent[sel.v] && sel.k < pent[sel.v].notas.length) return sel;
    const arr = (pent[act] || pent[0]).notas;
    return arr.length ? { v: act, k: arr.length - 1 } : null;
  };
  const cambiar = (fn) => {
    const d = destino();
    if (!d) return setAviso('Escribe una nota primero.');
    ponerNotas(d.v, (arr) => arr.map((n, i) => (i === d.k ? fn(n) : n)));
    setSel(d);
  };
  const tecla = (m) => {
    try { tonoMidi(m); } catch (e) {}
    insertar({ tipo: 'n', ...deMidi(m), dur: durEf, acorde: acorde.trim() });
    setAcorde('');
  };
  const silencio = (d) => insertar({ tipo: 'r', dur: punto && d > 1 ? Math.round(d * 1.5) : d });
  const quitar = () => {
    const d = destino();
    if (!d) return;
    ponerNotas(d.v, (arr) => arr.filter((_, i) => i !== d.k));
    setSel(d.k > 0 ? { v: d.v, k: d.k - 1 } : null);
  };
  const moverSel = (dir) => {
    const d = destino();
    if (!d) return;
    const total = pent[d.v].notas.length;
    const base = sel ? sel.k : dir > 0 ? -1 : total;
    setSel({ v: d.v, k: Math.max(0, Math.min(total - 1, base + dir)) });
  };
  const tono_ = (dir) => cambiar((n) => {
    if (n.tipo !== 'n') return n;
    const m = Math.max(24, Math.min(100, midiDe(n, km) + dir));
    try { tonoMidi(m); } catch (e) {}
    return { ...n, ...deMidi(m) };
  });
  const largo = (dir) => cambiar((n) => {
    const orden = [1, 2, 4, 8, 16];
    const i = orden.indexOf(n.dur);
    return i < 0 ? n : { ...n, dur: orden[Math.max(0, Math.min(4, i + dir))] };
  });
  const alterar = (a) => cambiar((n) => (n.tipo === 'n' ? { ...n, alt: a === '' ? '=' : a } : n));

  // Tocar el pentagrama: sobre una nota la selecciona; en un espacio escribe la nota con la duración elegida.
  const alClic = (e) => {
    try {
      const svg = caja.current && caja.current.querySelector('svg');
      if (!svg || !visual.current || tab === 'play') return;
      const pt = svg.createSVGPoint();
      pt.x = e.clientX; pt.y = e.clientY;
      const p = pt.matrixTransform(svg.getScreenCTM().inverse());
      const info = recopilar();
      const tol = 5;
      const hit = info.find((n) => p.x >= n.x1 - tol && p.x <= n.x2 + tol && p.y >= n.y1 - tol && p.y <= n.y2 + tol);
      if (hit) { setSel({ v: hit.v, k: hit.k }); activar(hit.v); return; }
      const ys = [];
      svg.querySelectorAll('.abcjs-staff').forEach((el) => { try { ys.push(Math.round(el.getBBox().y * 10) / 10); } catch (er) {} });
      const u = [...new Set(ys)].sort((a, b) => a - b);
      const nV = pent.length;
      const grupos = [];
      for (let i = 0; i + 4 < u.length; i += 5) grupos.push({ top: u[i], bottom: u[i + 4] });
      if (!grupos.length) return setAviso('Toca el piano de abajo para escribir.');
      let t = 0, mejor = 1e9;
      grupos.forEach((g, i) => { const d = Math.abs((g.top + g.bottom) / 2 - p.y); if (d < mejor) { mejor = d; t = i; } });
      const g = grupos[t];
      const paso = (g.bottom - g.top) / 8;
      if (mejor > paso * 9) return;
      const li = Math.floor(t / nV);
      const vi = t % nV;
      const clave = CLAVES.find((x) => x.id === pent[vi].clave) || CLAVES[0];
      const idx = clave.base + Math.round((g.bottom - p.y) / paso);
      const nota = { letra: LET[((idx % 7) + 7) % 7], oct: Math.floor(idx / 7), alt: '' };
      const pos = info.filter((n) => n.v === vi && (n.li < li || (n.li === li && (n.x1 + n.x2) / 2 < p.x))).reduce((mx, n) => Math.max(mx, n.k + 1), 0);
      if (tab === 'silencios') insertarEn(vi, pos, { tipo: 'r', dur: durEf });
      else {
        try { tonoMidi(midiDe(nota, km)); } catch (er) {}
        insertarEn(vi, pos, { tipo: 'n', ...nota, dur: durEf, acorde: acorde.trim() });
        setAcorde('');
      }
      activar(vi);
    } catch (er) {
      setAviso('Toca el piano de abajo para escribir.');
    }
  };

  const guardar = async () => {
    if (!hayNotas && abcFinal === abc) return setAviso('Agrega al menos una nota.');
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
  const nSel = sel && pent[sel.v] ? pent[sel.v].notas[sel.k] : null;
  const subfila = () => {
    switch (tab) {
      case 'play':
        return (
          <View style={s.sub}>
            <Btn ico={sonando ? 'pause' : 'play'} texto={sonando ? 'Pausa' : pausado ? 'Seguir' : 'Reproducir'} onPress={sonando ? pausar : pausado ? continuar : reproducir} activo={sonando} color="#4CAF50" etiqueta="Reproducir o pausar" />
            <Btn ico="skip-previous" onPress={desdeInicio} etiqueta="Desde el inicio" />
            {(sonando || pausado) && <Btn ico="stop" onPress={parar} etiqueta="Detener" />}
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
            <TextInput value={acorde} onChangeText={setAcorde} placeholder={nSel ? 'Acorde para la nota (ej. Am)' : 'Acorde para la próxima nota (ej. Am)'} placeholderTextColor={c.muted} style={s.campo} autoCapitalize="none" />
            {!!nSel && <Btn texto="Poner" onPress={() => { cambiar((n) => ({ ...n, acorde: acorde.trim() })); setAcorde(''); }} />}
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

  const editar = !!nSel && tab !== 'ajustes' && tab !== 'play';
  const tabsBar = (
    <View style={s.tabs}>
      {celularHorizontal && <Pressable onPress={volver} style={s.tabC} accessibilityLabel="Volver"><Ico n="arrow-left" s={22} color={c.gold} /></Pressable>}
      {PESTANAS.map((p, i) => (
        <Pressable key={p.id} onPress={() => { setTab(p.id); if (p.id !== 'play') parar(); }} escala={0.92} accessibilityLabel={p.est} style={[s.tab, { borderBottomColor: p.color }, tab === p.id && { backgroundColor: c.deep }]}>
          <Ico n={p.ico} s={26} color={tab === p.id ? p.color : c.text} />
          <Text style={s.tabN}>{i + 1}</Text>
        </Pressable>
      ))}
      {celularHorizontal && <Pressable onPress={guardar} style={s.tabC} accessibilityLabel="Guardar"><Ico n="content-save" s={22} color={c.gold} /></Pressable>}
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: c.bg }}>
      {!celularHorizontal && <View style={s.barra}>
        <Pressable onPress={volver} hitSlop={10} accessibilityLabel="Volver"><Ico n="arrow-left" s={26} color={c.gold} /></Pressable>
        <Text style={s.cab} numberOfLines={1}>Compositor</Text>
        <Btn ico="content-save" texto="Guardar" onPress={guardar} activo color={c.gold} />
      </View>}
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
            <Text style={s.et}>Pentagramas (toca uno para escribir en él)</Text>
            {pent.map((p, i) => (
              <View key={i} style={[s.penta, act === i && { borderColor: c.gold }]}>
                <Pressable onPress={() => activar(i)} style={s.pentaCab}>
                  <Text style={s.pentaTit}># {i + 1}  {(INSTRUMENTOS_MIDI.find((x) => x.prog === p.prog) || INSTRUMENTOS_MIDI[0]).nombre}</Text>
                  <View style={s.fila}>
                    <Btn ico="chevron-up" onPress={() => i > 0 && (setPent((P) => { const n = [...P]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; }), setAct(i - 1), setSel(null))} etiqueta="Subir pentagrama" />
                    <Btn ico="chevron-down" onPress={() => i < pent.length - 1 && (setPent((P) => { const n = [...P]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; }), setAct(i + 1), setSel(null))} etiqueta="Bajar pentagrama" />
                    {pent.length > 1 && <Btn ico="trash-can-outline" onPress={() => { setPent((P) => P.filter((_, j) => j !== i)); setAct(0); setSel(null); }} etiqueta="Quitar pentagrama" />}
                  </View>
                </Pressable>
                <Text style={s.et}>Clave</Text>
                <View style={s.fila}>{CLAVES.map((cl) => <Btn key={cl.id} texto={cl.nombre} onPress={() => { setPent((P) => P.map((q, j) => (j === i ? { ...q, clave: cl.id } : q))); if (act === i) setOct(cl.id === 'bass' ? 2 : 4); }} activo={p.clave === cl.id} />)}</View>
                <Text style={s.et}>Sonido</Text>
                <View style={s.fila}>{INSTRUMENTOS_MIDI.map((x) => <Btn key={x.prog} texto={x.nombre} onPress={() => setPent((P) => P.map((q, j) => (j === i ? { ...q, prog: x.prog } : q)))} activo={p.prog === x.prog} />)}</View>
              </View>
            ))}
            {pent.length < 4 && (
              <View style={{ marginTop: 10 }}>
                <Btn ico="plus" texto="Agregar pentagrama" onPress={() => { setPent((P) => [...P, { clave: P.length === 1 ? 'bass' : 'treble', prog: P[0].prog, notas: [] }]); setAct(pent.length); setOct(pent.length === 1 ? 2 : 4); }} />
              </View>
            )}
            <Text style={s.et}>Letra (sílabas separadas con guion: A-ve Ma-rí-a)</Text>
            <TextInput value={letra} onChangeText={setLetra} multiline placeholder="Letra opcional" placeholderTextColor={c.muted} style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]} />
            <Text style={s.et}>¿Ya tienes el código ABC? Pégalo aquí (reemplaza lo escrito)</Text>
            <TextInput value={pegado} onChangeText={setPegado} multiline placeholder={'X:1\nT:...\nK:C'} placeholderTextColor={c.muted} autoCapitalize="none" style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]} />
            <View style={[s.fila, { marginTop: 14 }]}>
              <Btn ico="download" texto=".abc" onPress={() => descargar(nombreArchivo + '.abc', abcFinal, 'text/plain')} />
              <Btn ico="download" texto=".mid" onPress={exportarMidi} />
              <Btn ico="trash-can-outline" texto="Borrar todo" onPress={() => { setPent((P) => P.map((p) => ({ ...p, notas: [] }))); setSel(null); }} />
            </View>
            <View style={{ marginTop: 16 }}><BotonDorado texto="LISTO" onPress={() => setTab('notas')} /></View>
          </View>
        ) : null}

        <View style={[s.hoja, tab === 'ajustes' && { display: 'none' }]}>
          <Text style={s.tituloHoja}>{titulo || 'Sin título'}</Text>
          <Text style={s.subHoja}>♩ = {bpm} · {compas} · {transponerTono(tono, 0, 'latino')}</Text>
          {React.createElement('div', { ref: caja, onClick: alClic, style: { width: '100%', minHeight: 120, cursor: 'crosshair' } })}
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
              {!celularHorizontal && (
                <View style={s.octavas}>
                  <Btn ico="chevron-left" onPress={() => setOct((v) => Math.max(2, v - 1))} etiqueta="Octava más grave" />
                  <Text style={s.valor}>Octavas {oct}–{oct + 1}</Text>
                  <Btn ico="chevron-right" onPress={() => setOct((v) => Math.min(6, v + 1))} etiqueta="Octava más aguda" />
                </View>
              )}
              <Piano octava={oct} activas={teclas} onTecla={tecla} alto={celularHorizontal ? 56 : 120} />
            </View>
          )}
        </View>
      )}
      <View style={[s.estado, celularHorizontal && { flexDirection: 'row', alignItems: 'center', paddingVertical: 2 }]}>
        {celularHorizontal && tab !== 'ajustes' && (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, marginRight: 10 }}>
            <Btn ico="chevron-left" onPress={() => setOct((v) => Math.max(2, v - 1))} etiqueta="Octava más grave" />
            <Text style={s.estadoTxt}>Oct {oct}–{oct + 1}</Text>
            <Btn ico="chevron-right" onPress={() => setOct((v) => Math.min(6, v + 1))} etiqueta="Octava más aguda" />
          </View>
        )}
        <Text style={s.estadoTxt}>{estado}{' · pentagrama ' + (act + 1) + (nSel ? ' · nota ' + (sel.k + 1) : '')}</Text>
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  barra: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 12, paddingVertical: 6, gap: 10 },
  cab: { color: c.text, fontSize: 24, fontFamily: serif, flex: 1, marginLeft: 6 },
  tabs: { flexDirection: 'row', backgroundColor: c.card },
  tabC: { width: 46, alignItems: 'center', justifyContent: 'center' },
  tab: { flex: 1, alignItems: 'center', paddingTop: celularCompacto(), paddingBottom: 4, borderBottomWidth: 4, borderBottomColor: c.border },
  tabN: { color: c.muted, fontSize: 9 },
  sub: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 6, backgroundColor: c.deep, alignItems: 'center' },
  edit: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, padding: 8, backgroundColor: '#3B5BA9', alignItems: 'center' },
  btn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, minWidth: 44, minHeight: 44, paddingHorizontal: 10, borderRadius: 10, backgroundColor: c.card },
  btnC: { minWidth: 34, minHeight: 34, paddingHorizontal: 8, borderRadius: 8 },
  btnTxt: { color: c.text, fontSize: 13, fontWeight: '600' },
  campo: { flex: 1, minWidth: 200, backgroundColor: c.card, color: c.text, borderRadius: 10, padding: 10, fontSize: 15, borderWidth: 1, borderColor: c.border },
  hoja: { backgroundColor: c.text, margin: 6, borderRadius: 6, padding: 8, minHeight: 120 },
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
  penta: { backgroundColor: c.deep, borderRadius: 12, borderWidth: 1.5, borderColor: c.border, padding: 12, marginTop: 8 },
  pentaCab: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 },
  pentaTit: { color: c.text, fontSize: 15, fontWeight: '700' },
  input: { backgroundColor: c.card, color: c.text, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: c.border, marginTop: 8 },
  et: { color: c.muted, fontSize: 13, marginTop: 14, marginBottom: 6 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  valor: { color: c.text, fontSize: 15, minWidth: 80, textAlign: 'center' },
});
