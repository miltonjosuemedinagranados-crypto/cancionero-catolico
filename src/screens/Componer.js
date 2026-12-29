import React, { useMemo, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text, TextInput } from '../components/Texto';
import Ico from '../components/Ico';
import AbcPlayer from '../components/AbcPlayer';
import PartituraViewer from '../components/PartituraViewer';
import { BotonDorado } from '../components/Piezas';
import { useStore } from '../store';
import { useRouter } from '../router';
import { tonoMidi } from '../audio';
import { transponerTono } from '../chords';
import { LETRAS, COMPASES, DURACIONES, INSTRUMENTOS_MIDI, TONOS, construirAbc, midiDe } from '../music';
import { c, serif, pagina } from '../theme';

const NOMBRES = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si'];

function Chip({ texto, activo, onPress, etiqueta }) {
  return (
    <Pressable onPress={onPress} accessibilityLabel={etiqueta || texto} style={[s.chip, activo && { backgroundColor: c.gold, borderColor: c.gold }]}>
      <Text style={[s.chipTxt, activo && { color: c.onGold }]}>{texto}</Text>
    </Pressable>
  );
}

export default function Componer({ cantoId }) {
  const { guardarCanto, nuevoId, porId, cargado } = useStore();
  const origen = cantoId && cargado ? porId(cantoId) : null;
  const [pegado, setPegado] = useState('');
  const { navegar, volver } = useRouter();
  const [titulo, setTitulo] = useState('');
  const [compas, setCompas] = useState('4/4');
  const [tono, setTono] = useState('C');
  const [bpm, setBpm] = useState(90);
  const [prog, setProg] = useState(0);
  const [porLinea, setPorLinea] = useState(4);
  const [notas, setNotas] = useState([]);
  const [letra, setLetra] = useState('');
  const [oct, setOct] = useState(4);
  const [alt, setAlt] = useState('');
  const [dur, setDur] = useState(4);
  const [punto, setPunto] = useState(false);
  const [acorde, setAcorde] = useState('');
  const [error, setError] = useState('');

  const abc = useMemo(
    () => construirAbc({ titulo, compas, tono, bpm, notas, letra, programa: prog }),
    [titulo, compas, tono, bpm, notas, letra, prog]
  );
  const abcFinal = pegado.trim() && /^\s*X:/m.test(pegado) ? pegado : abc;
  const duracion = punto ? Math.round(dur * 1.5) : dur;

  const agregar = (n) => {
    setError('');
    setNotas((v) => [...v, { ...n, dur: duracion }]);
  };
  const nota = (letraNota) => {
    const n = { tipo: 'n', letra: letraNota, oct, alt, acorde: acorde.trim() };
    try { tonoMidi(midiDe(n)); } catch (e) {}
    agregar(n);
    setAcorde('');
  };

  const guardar = async () => {
    if (!notas.length && abcFinal === abc) return setError('Agrega al menos una nota.');
    try {
      if (origen) {
        await guardarCanto({ ...origen, partitura: [...origen.partitura, { tipo: 'abc', fuente: abcFinal }] });
        return navegar('/cancion/' + origen.id, { reemplazar: true });
      }
      const id = nuevoId();
      await guardarCanto({
        id,
        titulo: titulo.trim() || 'Composición nueva',
        autor: '',
        tono: transponerTono(tono, 0, 'latino'),
        secciones: [],
        letra: '',
        partitura: [{ tipo: 'abc', fuente: abcFinal }],
      });
      navegar('/cancion/' + id, { reemplazar: true });
    } catch (e) {
      setError('No se pudo guardar: ' + (e && e.message ? e.message : e));
    }
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={[pagina, { padding: 16, paddingBottom: 60 }]} keyboardShouldPersistTaps="handled">
      <View style={s.barra}>
        <Pressable onPress={volver} hitSlop={10} accessibilityLabel="Volver"><Ico n="arrow-left" s={30} color={c.gold} /></Pressable>
        <Text style={s.cab}>Compositor</Text>
        <View style={{ width: 30 }} />
      </View>

      {!!origen && origen.partitura.some((x) => x.tipo === 'foto' || x.tipo === 'imagen' || x.tipo === 'pdf') && (
        <View style={{ marginBottom: 12 }}>
          <Text style={s.et}>Partitura de referencia: escríbela abajo nota por nota para poder transponerla.</Text>
          <PartituraViewer items={origen.partitura.filter((x) => x.tipo !== 'abc')} onAbrirImagen={() => {}} />
        </View>
      )}
      <TextInput value={titulo} onChangeText={setTitulo} placeholder="Título de la partitura" placeholderTextColor={c.muted} style={s.input} />

      <Text style={s.et}>Compás</Text>
      <View style={s.fila}>{Object.keys(COMPASES).map((k) => <Chip key={k} texto={k} activo={compas === k} onPress={() => setCompas(k)} />)}</View>

      <Text style={s.et}>Tonalidad</Text>
      <View style={s.fila}>{TONOS.map((k) => <Chip key={k} texto={transponerTono(k, 0, 'latino')} activo={tono === k} onPress={() => setTono(k)} />)}</View>

      <View style={[s.fila, { marginTop: 14, alignItems: 'center' }]}>
        <Text style={s.et}>Tempo</Text>
        <Chip texto="−" etiqueta="Tempo más lento" onPress={() => setBpm((v) => Math.max(40, v - 5))} />
        <Text style={s.valor}>{bpm} bpm</Text>
        <Chip texto="+" etiqueta="Tempo más rápido" onPress={() => setBpm((v) => Math.min(220, v + 5))} />
        <Text style={[s.et, { marginLeft: 12 }]}>Compases por línea</Text>
        <Chip texto="−" etiqueta="Menos compases por línea" onPress={() => setPorLinea((v) => Math.max(1, v - 1))} />
        <Text style={s.valor}>{porLinea}</Text>
        <Chip texto="+" etiqueta="Más compases por línea" onPress={() => setPorLinea((v) => Math.min(8, v + 1))} />
      </View>

      <Text style={s.et}>Sonido</Text>
      <View style={s.fila}>{INSTRUMENTOS_MIDI.map((x) => <Chip key={x.prog} texto={x.nombre} activo={prog === x.prog} onPress={() => setProg(x.prog)} />)}</View>

      <View style={s.teclado}>
        <Text style={s.et}>Duración</Text>
        <View style={s.fila}>
          {DURACIONES.map((d) => <Chip key={d.id} texto={d.nombre} activo={dur === d.id} onPress={() => setDur(d.id)} />)}
          <Chip texto="Punto" activo={punto} onPress={() => setPunto((v) => !v)} />
        </View>
        <Text style={s.et}>Alteración y octava</Text>
        <View style={s.fila}>
          <Chip texto="♮" etiqueta="Sin alteración" activo={alt === ''} onPress={() => setAlt('')} />
          <Chip texto="♯" etiqueta="Sostenido" activo={alt === '^'} onPress={() => setAlt('^')} />
          <Chip texto="♭" etiqueta="Bemol" activo={alt === '_'} onPress={() => setAlt('_')} />
          <Chip texto="Oct −" onPress={() => setOct((v) => Math.max(2, v - 1))} />
          <Text style={s.valor}>Octava {oct}</Text>
          <Chip texto="Oct +" onPress={() => setOct((v) => Math.min(7, v + 1))} />
        </View>
        <TextInput value={acorde} onChangeText={setAcorde} placeholder="Acorde sobre la siguiente nota (p. ej. Am)" placeholderTextColor={c.muted} style={[s.input, { marginTop: 4 }]} autoCapitalize="none" />
        <View style={s.notas}>
          {LETRAS.map((l, i) => (
            <Pressable key={l} onPress={() => nota(l)} style={s.tecla} accessibilityLabel={'Nota ' + NOMBRES[i]}>
              <Text style={s.teclaTxt}>{NOMBRES[i]}</Text>
            </Pressable>
          ))}
        </View>
        <View style={s.fila}>
          <Pressable onPress={() => agregar({ tipo: 'r' })} style={s.accion} accessibilityLabel="Silencio"><Ico n="music-rest-quarter" s={22} color={c.gold} /><Text style={s.accionTxt}>Silencio</Text></Pressable>
          <Pressable onPress={() => setNotas((v) => v.slice(0, -1))} style={s.accion} accessibilityLabel="Deshacer"><Ico n="undo" s={22} color={c.gold} /><Text style={s.accionTxt}>Deshacer</Text></Pressable>
          <Pressable onPress={() => setNotas([])} style={s.accion} accessibilityLabel="Borrar todo"><Ico n="delete-outline" s={22} color={c.gold} /><Text style={s.accionTxt}>Borrar todo</Text></Pressable>
        </View>
      </View>

      <Text style={s.et}>Letra (separa las sílabas con guion: A-ve Ma-rí-a)</Text>
      <TextInput value={letra} onChangeText={setLetra} multiline placeholder="Letra opcional" placeholderTextColor={c.muted} style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]} />

      <Text style={s.et}>¿Ya tienes el código ABC? Pégalo aquí (reemplaza lo escrito arriba)</Text>
      <TextInput value={pegado} onChangeText={setPegado} multiline placeholder={'X:1\nT:...\nK:C\n...'} placeholderTextColor={c.muted} autoCapitalize="none" style={[s.input, { minHeight: 70, textAlignVertical: 'top' }]} />

      <Text style={[s.et, { marginTop: 14 }]}>Vista previa</Text>
      <AbcPlayer texto={abcFinal} titulo={titulo} compasesPorLinea={porLinea} />

      {!!error && <Text style={{ color: c.danger, marginTop: 10, fontSize: 15 }}>{error}</Text>}
      <View style={{ marginTop: 18 }}>
        <BotonDorado texto={origen ? "Agregar al canto (editable y transponible)" : "Guardar como canto"} icono="content-save" onPress={guardar} />
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  barra: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  cab: { color: c.text, fontSize: 30, fontFamily: serif },
  input: { backgroundColor: c.card, color: c.text, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: c.border, marginTop: 8 },
  et: { color: c.muted, fontSize: 14, marginTop: 14, marginBottom: 6 },
  valor: { color: c.text, fontSize: 15, minWidth: 54, textAlign: 'center' },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { borderWidth: 1, borderColor: c.border, borderRadius: 18, paddingHorizontal: 12, paddingVertical: 8, backgroundColor: c.card },
  chipTxt: { color: c.text, fontSize: 14, fontWeight: '600' },
  teclado: { backgroundColor: c.deep, borderRadius: 16, padding: 12, marginTop: 16 },
  notas: { flexDirection: 'row', gap: 6, marginVertical: 12 },
  tecla: { flex: 1, height: 64, backgroundColor: c.text, borderRadius: 8, alignItems: 'center', justifyContent: 'flex-end', paddingBottom: 8 },
  teclaTxt: { color: c.bg, fontSize: 14, fontWeight: '700' },
  accion: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: c.gold, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  accionTxt: { color: c.gold, fontSize: 14, fontWeight: '600' },
});
