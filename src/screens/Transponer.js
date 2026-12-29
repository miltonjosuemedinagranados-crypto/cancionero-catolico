import React, { useRef, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text, TextInput } from '../components/Texto';
import Ico from '../components/Ico';
import AbcPlayer from '../components/AbcPlayer';
import PartituraViewer from '../components/PartituraViewer';
import { BotonDorado } from '../components/Piezas';
import { useStore } from '../store';
import { useRouter } from '../router';
import { transcribir } from '../nube';
import { elegirImagenes, prepararImagen, elegirPartituraDigital } from '../imagenes';
import { INSTRUMENTOS, nombresNotas } from '../chords';
import { c, serif, pagina } from '../theme';

const aBase64 = (blob) =>
  new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1]);
    r.onerror = () => rej(new Error('No se pudo leer la imagen'));
    r.readAsDataURL(blob);
  });

const claveAbc = (abc) => {
  const m = /^K:\s*([A-Ga-g][#b]?)(m|min|minor)?/m.exec(abc || '');
  return m ? m[1].toUpperCase() + (m[2] ? 'm' : '') : '';
};

export default function Transponer({ cantoId }) {
  const { porId, guardarCanto, ajustes } = useStore();
  const { volver, navegar } = useRouter();
  const canto = cantoId ? porId(cantoId) : null;
  const inicial = canto && (canto.partitura || []).find((p) => p.tipo === 'abc');
  const inicialXml = canto && (canto.partitura || []).find((p) => p.tipo === 'musicxml');
  const [abc, setAbc] = useState(inicial ? inicial.fuente : '');
  const [xml, setXml] = useState(inicialXml && !inicial ? inicialXml.fuente : '');
  const [semis, setSemis] = useState(0);
  const [instr, setInstr] = useState('c');
  const [msg, setMsg] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [editar, setEditar] = useState(false);
  const obtener = useRef(null);
  const notas = nombresNotas(ajustes.notacion);
  const instrumento = INSTRUMENTOS.find((x) => x.id === instr) || INSTRUMENTOS[0];
  const total = semis + instrumento.semis;
  const clave = claveAbc(abc);

  const importar = async () => {
    setMsg('');
    const r = await elegirPartituraDigital();
    const a = r.find((x) => x.tipo === 'abc');
    const x = r.find((y) => y.tipo === 'musicxml');
    if (a) { setAbc(a.fuente); setXml(''); setSemis(0); }
    else if (x) { setXml(x.fuente); setAbc(''); setSemis(0); }
    else if (r.length === 0) return;
    else setMsg('No se reconoció el archivo. Usa .abc, .musicxml o .xml.');
  };

  const desdeFoto = async (camara) => {
    setMsg('');
    const archivos = await elegirImagenes({ camara });
    if (!archivos.length) return;
    const pdf = archivos.find((f) => /pdf/i.test(f.type) || /\.pdf$/i.test(f.name));
    if (pdf) return setMsg('Los PDF aún no se pueden transcribir. Tómale una foto o captura de pantalla a la partitura y súbela como imagen.');
    setOcupado(true);
    try {
      const lista = [];
      for (const f of archivos.slice(0, 4)) lista.push(await aBase64(await prepararImagen(f, 1800, 0.85)));
      const r = await transcribir(lista);
      if (!/^\s*[A-Za-z]:/m.test(r || '')) throw new Error('La IA no devolvió una partitura válida. Prueba con una foto más nítida y de frente.');
      setAbc(r); setXml(''); setSemis(0); setEditar(true);
      setMsg('Transcripción lista. Revísala contra la foto: la IA puede equivocarse en notas o ritmos. Puedes corregir el texto ABC.');
    } catch (e) {
      setMsg(e.message || 'No se pudo transcribir.');
    }
    setOcupado(false);
  };

  const guardar = async () => {
    if (!canto) return setMsg('Abre esta pantalla desde un canto para guardar la versión transpuesta en él.');
    try {
      const f = obtener.current ? obtener.current() : abc;
      const resto = (canto.partitura || []).filter((p) => p.tipo !== 'abc');
      await guardarCanto({ ...canto, partitura: [{ id: 'abc' + Date.now().toString(36), tipo: 'abc', fuente: f }, ...resto] });
      setMsg('Guardada en «' + canto.titulo + '».');
    } catch (e) {
      setMsg('No se pudo guardar: ' + (e.message || e));
    }
  };

  const hay = !!abc.trim() || !!xml.trim();
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={[pagina, { padding: 16, paddingBottom: 140 }]}>
      <View style={s.cab}>
        <Pressable onPress={volver} hitSlop={10} accessibilityLabel="Volver"><Ico n="arrow-left" s={28} color={c.text} /></Pressable>
        <Text style={s.tit}>Transponer partitura</Text>
      </View>
      {!!canto && <Text style={s.sub}>{canto.titulo}</Text>}

      <Text style={s.et}>1. Elige la partitura</Text>
      <View style={s.fila}>
        <BotonDorado texto="Foto (cámara)" icono="camera" outline onPress={() => desdeFoto(true)} disabled={ocupado} />
        <BotonDorado texto="Foto o captura" icono="image" outline onPress={() => desdeFoto(false)} disabled={ocupado} />
        <BotonDorado texto="Archivo .abc / .xml" icono="file-music" outline onPress={importar} disabled={ocupado} />
      </View>
      {ocupado && <Text style={s.nota}>Leyendo la partitura con IA… puede tardar hasta un minuto.</Text>}
      {!!msg && <Text style={s.aviso}>{msg}</Text>}

      {!hay && !ocupado && (
        <View style={s.vacio}>
          <Ico n="music-clef-treble" s={56} color={c.border} />
          <Text style={s.nota}>Sube una foto nítida de la partitura (de frente, bien iluminada) y la convertimos a notas editables para cambiar de tono, escucharla y exportarla. También puedes importar un archivo .abc o MusicXML.</Text>
        </View>
      )}

      {hay && (
        <View>
          <Text style={s.et}>2. Cambia el tono{clave ? ' (original: ' + clave + ')' : ''}</Text>
          <View style={s.paso}>
            <Pressable onPress={() => setSemis((v) => v - 1)} style={s.mas} accessibilityLabel="Bajar medio tono"><Ico n="minus" s={22} color={c.gold} /></Pressable>
            <Text style={s.semis}>{(semis > 0 ? '+' : '') + semis} semitonos</Text>
            <Pressable onPress={() => setSemis((v) => v + 1)} style={s.mas} accessibilityLabel="Subir medio tono"><Ico n="plus" s={22} color={c.gold} /></Pressable>
            <Pressable onPress={() => setSemis(0)} hitSlop={8}><Text style={s.reset}>Original</Text></Pressable>
          </View>
          <Text style={s.nota}>Atajos (semitonos desde el original):</Text>
          <View style={s.grid}>
            {notas.map((n, i) => {
              const d = i > 6 ? i - 12 : i;
              return (
                <Pressable key={i} onPress={() => setSemis(d)} style={[s.chip, semis === d && { backgroundColor: c.gold }]}>
                  <Text style={[s.chipTxt, semis === d && { color: c.onGold }]}>{d === 0 ? '0' : (d > 0 ? '+' : '') + d}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[s.et, { marginTop: 14 }]}>Instrumento</Text>
          <View style={s.grid}>
            {INSTRUMENTOS.map((x) => (
              <Pressable key={x.id} onPress={() => setInstr(x.id)} style={[s.chip, { minWidth: 70 }, instr === x.id && { backgroundColor: c.gold }]}>
                <Text style={[s.chipTxt, instr === x.id && { color: c.onGold }]}>{x.nombre}</Text>
              </Pressable>
            ))}
          </View>

          <Text style={s.et}>3. Resultado</Text>
          {!!abc.trim() ? (
            <AbcPlayer texto={abc} semitonos={total} titulo={(canto && canto.titulo) || 'partitura'} alPreparar={(f) => { obtener.current = f; }} />
          ) : (
            <PartituraViewer items={[{ id: 'x', tipo: 'musicxml', fuente: xml }]} semitonos={total} titulo="partitura" />
          )}

          <View style={[s.fila, { marginTop: 14 }]}>
            {!!abc.trim() && <BotonDorado texto={editar ? 'Ocultar texto ABC' : 'Corregir notas (ABC)'} icono="pencil" outline onPress={() => setEditar((v) => !v)} />}
            {!!canto && !!abc.trim() && <BotonDorado texto="Guardar en el canto" icono="content-save" onPress={guardar} />}
          </View>
          {editar && !!abc.trim() && (
            <TextInput value={abc} onChangeText={setAbc} multiline style={s.abc} autoCapitalize="none" autoCorrect={false} spellCheck={false} />
          )}
        </View>
      )}
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cab: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  tit: { color: c.text, fontFamily: serif, fontSize: 30, fontWeight: '600' },
  sub: { color: c.muted, marginTop: 4, marginLeft: 40 },
  et: { color: c.gold, fontSize: 13, fontWeight: '700', letterSpacing: 0.6, marginTop: 20, marginBottom: 10, textTransform: 'uppercase' },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  nota: { color: c.muted, fontSize: 13, lineHeight: 19, marginTop: 8 },
  aviso: { color: c.text, backgroundColor: c.card, borderRadius: 10, padding: 12, marginTop: 12, fontSize: 13, lineHeight: 19 },
  vacio: { alignItems: 'center', padding: 28, gap: 8 },
  paso: { flexDirection: 'row', alignItems: 'center', gap: 14, flexWrap: 'wrap' },
  mas: { width: 46, height: 46, borderRadius: 23, borderWidth: 1.5, borderColor: c.gold, alignItems: 'center', justifyContent: 'center' },
  semis: { color: c.text, fontSize: 18, fontWeight: '600', minWidth: 130, textAlign: 'center' },
  reset: { color: c.gold, fontSize: 13, textDecorationLine: 'underline' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  chip: { minWidth: 48, paddingHorizontal: 12, paddingVertical: 10, borderRadius: 10, backgroundColor: c.card, alignItems: 'center' },
  chipTxt: { color: c.text, fontSize: 14, fontWeight: '600' },
  abc: { marginTop: 12, minHeight: 200, backgroundColor: c.card, color: c.text, borderRadius: 10, padding: 12, fontFamily: 'monospace', fontSize: 13 },
});
