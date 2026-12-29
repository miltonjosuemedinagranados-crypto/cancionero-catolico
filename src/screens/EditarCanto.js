import React, { useRef, useState } from 'react';
import { View, Image, ScrollView, StyleSheet, Platform } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text, TextInput } from '../components/Texto';
import Ico from '../components/Ico';
import { BotonDorado } from '../components/Piezas';
import { useStore, useFotoUrl } from '../store';
import { useRouter } from '../router';
import { secciones, tiempos } from '../data/secciones';
import { elegirImagenes, prepararImagen, elegirPartituraDigital } from '../imagenes';
import { c, serif, mono, pagina } from '../theme';

const web = Platform.OS === 'web';
const aviso = (m) => (web ? window.alert(m) : null);

function Miniatura({ p, i, total, onQuitar, onMover }) {
  const url = useFotoUrl(p.tipo === 'foto' ? p.id : '__ninguna__');
  const uri = p.tipo === 'foto' ? url : p.tipo === 'imagen' ? p.fuente : null;
  return (
    <View style={s.mini}>
      {uri ? (
        <Image source={{ uri }} resizeMode="cover" style={StyleSheet.absoluteFill} />
      ) : (
        <View style={s.miniTipo}><Text style={s.miniTipoTxt}>{p.tipo.toUpperCase()}</Text></View>
      )}
      <View style={s.miniNum}><Text style={s.miniNumTxt}>{i + 1}</Text></View>
      <Pressable style={s.miniX} onPress={() => onQuitar(i)} accessibilityLabel="Quitar página">
        <Ico n="close" s={18} color="#fff" />
      </Pressable>
      <View style={s.miniMover}>
        {i > 0 && (
          <Pressable onPress={() => onMover(i, -1)} accessibilityLabel="Mover antes">
            <Ico n="chevron-left" s={22} color="#fff" />
          </Pressable>
        )}
        <View style={{ flex: 1 }} />
        {i < total - 1 && (
          <Pressable onPress={() => onMover(i, 1)} accessibilityLabel="Mover después">
            <Ico n="chevron-right" s={22} color="#fff" />
          </Pressable>
        )}
      </View>
    </View>
  );
}

function Formulario({ id }) {
  const { porId, esBase, guardarCanto, eliminarCanto, guardarFoto, borrarFoto, nuevoId } = useStore();
  const { navegar, volver } = useRouter();
  const existente = id ? porId(id) : null;

  const [titulo, setTitulo] = useState(existente ? existente.titulo : '');
  const [autor, setAutor] = useState(existente ? existente.autor : '');
  const [tono, setTono] = useState(existente ? existente.tono : '');
  const [letra, setLetra] = useState(existente ? existente.letra : '');
  const [secs, setSecs] = useState(existente ? existente.secciones : []);
  const [paginas, setPaginas] = useState(existente ? existente.partitura : []);
  const [ocupado, setOcupado] = useState(false);
  const inicial = useRef(existente ? existente.partitura : []).current;

  const alternarSec = (sid) => setSecs((p) => (p.includes(sid) ? p.filter((x) => x !== sid) : [...p, sid]));

  const importarDigital = async () => {
    try {
      const nuevas = await elegirPartituraDigital();
      if (!nuevas.length) return aviso('No se encontró una partitura válida (.abc o .musicxml).');
      setPaginas((p) => [...p, ...nuevas]);
    } catch (e) {
      aviso('No se pudo leer el archivo.');
    }
  };

  const agregarFotos = async (camara) => {
    const archivos = await elegirImagenes({ camara });
    if (!archivos.length) return;
    setOcupado(true);
    try {
      const nuevas = [];
      for (const f of archivos) {
        const blob = await prepararImagen(f);
        const fid = await guardarFoto(blob);
        nuevas.push({ tipo: 'foto', id: fid });
      }
      setPaginas((p) => [...p, ...nuevas]);
    } catch (e) {
      aviso('No se pudo guardar la foto: ' + (e && e.message ? e.message : e));
    } finally {
      setOcupado(false);
    }
  };

  const quitar = (i) => setPaginas((p) => p.filter((_, k) => k !== i));
  const mover = (i, d) =>
    setPaginas((p) => {
      const n = [...p];
      const j = i + d;
      if (j < 0 || j >= n.length) return p;
      [n[i], n[j]] = [n[j], n[i]];
      return n;
    });

  const cancelar = async () => {
    const idsIniciales = new Set(inicial.filter((p) => p.tipo === 'foto').map((p) => p.id));
    for (const p of paginas) if (p.tipo === 'foto' && !idsIniciales.has(p.id)) await borrarFoto(p.id);
    volver();
  };

  const guardar = async () => {
    if (!titulo.trim()) {
      aviso('Escribe el título del canto.');
      return;
    }
    setOcupado(true);
    try {
      const cid = existente ? existente.id : nuevoId();
      const finales = new Set(paginas.filter((p) => p.tipo === 'foto').map((p) => p.id));
      for (const p of inicial) if (p.tipo === 'foto' && !finales.has(p.id)) await borrarFoto(p.id);
      await guardarCanto({
        id: cid,
        titulo: titulo.trim(),
        autor: autor.trim(),
        tono: tono.trim(),
        secciones: secs,
        letra,
        partitura: paginas,
      });
      navegar('/cancion/' + cid, { reemplazar: true });
    } catch (e) {
      aviso('No se pudo guardar: ' + (e && e.message ? e.message : e));
      setOcupado(false);
    }
  };

  const eliminar = async () => {
    if (!web || !window.confirm('¿Eliminar este canto? Esta acción no se puede deshacer.')) return;
    await eliminarCanto(existente.id);
    navegar('/', { reemplazar: true });
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={[pagina, { padding: 16, paddingBottom: 60 }]} keyboardShouldPersistTaps="handled">
      <View style={s.barra}>
        <Pressable onPress={cancelar} hitSlop={10} accessibilityLabel="Volver">
          <Ico n="arrow-left" s={30} color={c.gold} />
        </Pressable>
        <Text style={s.cabTitulo}>{existente ? 'Editar canto' : 'Nuevo canto'}</Text>
        <View style={{ width: 30 }} />
      </View>

      <Text style={s.et}>Título *</Text>
      <TextInput value={titulo} onChangeText={setTitulo} placeholder="Nombre del canto" placeholderTextColor={c.muted} style={s.input} />

      <Text style={s.et}>Autor</Text>
      <TextInput value={autor} onChangeText={setAutor} placeholder="Autor o grupo (opcional)" placeholderTextColor={c.muted} style={s.input} />

      <Text style={s.et}>Tono</Text>
      <TextInput value={tono} onChangeText={setTono} placeholder="Ej. La, Sol, Rem, A, Em" placeholderTextColor={c.muted} style={s.input} autoCapitalize="none" />

      <Text style={s.et}>Secciones</Text>
      <View style={s.chips}>
        {[...secciones, ...tiempos].map((x) => {
          const on = secs.includes(x.id);
          return (
            <Pressable key={x.id} onPress={() => alternarSec(x.id)} style={[s.chip, on && { backgroundColor: c.gold, borderColor: c.gold }]}>
              <Text style={[s.chipTxt, on && { color: c.onGold }]}>{x.nombre}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={s.et}>Partitura (fotos)</Text>
      <Text style={s.ayuda}>
        Toma una foto o sube imágenes de cada página. Se aceptan JPG, PNG, WEBP, HEIC y otros formatos de imagen.
      </Text>
      <View style={{ flexDirection: 'row', gap: 10, marginTop: 10, flexWrap: 'wrap' }}>
        <BotonDorado texto="Tomar foto" icono="camera" onPress={() => agregarFotos(true)} disabled={ocupado} />
        <BotonDorado texto="Subir imágenes" icono="image-multiple" outline onPress={() => agregarFotos(false)} disabled={ocupado} />
        <BotonDorado texto="Importar .abc / .musicxml" icono="file-music" outline onPress={importarDigital} disabled={ocupado} />
      </View>
      {ocupado && <Text style={s.ayuda}>Procesando…</Text>}
      {paginas.length > 0 && (
        <View style={s.minis}>
          {paginas.map((p, i) => (
            <Miniatura key={p.id || p.fuente || i} p={p} i={i} total={paginas.length} onQuitar={quitar} onMover={mover} />
          ))}
        </View>
      )}

      <Text style={s.et}>Letra y acordes (opcional)</Text>
      <Text style={s.ayuda}>Pega la letra con los acordes en la línea de arriba de cada verso, alineados con las palabras.</Text>
      <TextInput
        value={letra}
        onChangeText={setLetra}
        multiline
        placeholder={'Do          Sol\nLetra del canto…'}
        placeholderTextColor={c.muted}
        style={[s.input, s.letra]}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <View style={{ gap: 12, marginTop: 24 }}>
        <BotonDorado texto={ocupado ? 'Guardando…' : 'Guardar canto'} icono="content-save" onPress={guardar} disabled={ocupado} />
        <BotonDorado texto="Cancelar" outline onPress={cancelar} disabled={ocupado} />
        {existente && !esBase(existente.id) && (
          <Pressable onPress={eliminar} style={{ alignItems: 'center', padding: 12 }}>
            <Text style={{ color: c.danger, fontSize: 16 }}>Eliminar canto</Text>
          </Pressable>
        )}
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  barra: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 8 },
  cabTitulo: { color: c.text, fontSize: 28, fontFamily: serif },
  et: { color: c.text, fontSize: 18, fontWeight: '700', marginTop: 22, marginBottom: 8 },
  ayuda: { color: c.muted, fontSize: 15, lineHeight: 21 },
  input: { backgroundColor: c.card, color: c.text, fontSize: 18, borderRadius: 14, paddingHorizontal: 16, paddingVertical: 14 },
  letra: { fontFamily: mono, fontSize: 16, minHeight: 200, textAlignVertical: 'top', marginTop: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: c.border, borderRadius: 20, paddingHorizontal: 16, paddingVertical: 10 },
  chipTxt: { color: c.text, fontSize: 16, fontWeight: '600' },
  minis: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 14 },
  mini: { width: 110, height: 150, borderRadius: 10, overflow: 'hidden', backgroundColor: c.card2 },
  miniTipo: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  miniTipoTxt: { color: c.muted, fontWeight: '700' },
  miniNum: { position: 'absolute', left: 6, top: 6, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, paddingHorizontal: 7, paddingVertical: 2 },
  miniNumTxt: { color: '#fff', fontSize: 13, fontWeight: '700' },
  miniX: { position: 'absolute', right: 6, top: 6, backgroundColor: 'rgba(0,0,0,0.65)', borderRadius: 12, padding: 3 },
  miniMover: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', backgroundColor: 'rgba(0,0,0,0.55)', paddingHorizontal: 6, paddingVertical: 2 },
});

// Espera a que carguen los cantos guardados en el navegador (IndexedDB) antes de armar el formulario.
export default function EditarCanto({ id }) {
  const { cargado } = useStore();
  if (!cargado) return <View style={{ flex: 1 }} />;
  return <Formulario id={id} />;
}
