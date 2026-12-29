import React, { useMemo, useState } from 'react';
import { View, Image, FlatList, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text } from '../components/Texto';
import { Buscador, Footer } from '../components/Piezas';
import CantoRow from '../components/CantoRow';
import Ico from '../components/Ico';
import { useStore, normTexto } from '../store';
import { useRouter } from '../router';
import { todasSecciones as secciones } from '../data/secciones';
import { c, serif, pagina } from '../theme';

// id === 'todos' muestra todos los cantos
export default function Seccion({ id }) {
  const { cantos, cargado } = useStore();
  const { navegar, volver } = useRouter();
  const [q, setQ] = useState('');
  const sec = secciones.find((x) => x.id === id);
  const nombre = sec ? sec.nombre : 'Todos los cantos';

  const base = useMemo(() => (sec ? cantos.filter((x) => x.secciones.includes(sec.id)) : cantos), [cantos, sec]);
  const datos = useMemo(() => {
    const b = normTexto(q);
    return b ? base.filter((x) => normTexto(x.titulo + ' ' + x.autor + ' ' + x.letra).includes(b)) : base;
  }, [q, base]);

  const cabecera = (
    <View>
      {sec ? (
        <View>
          <View style={s.hero}>
            {!!sec.imagen && <Image source={{ uri: sec.imagen }} resizeMode="cover" style={StyleSheet.absoluteFill} />}
            <Pressable onPress={volver} style={s.atras} accessibilityLabel="Volver">
              <Ico n="chevron-left" s={32} color="#fff" />
            </Pressable>
          </View>
          <View style={{ height: 6, backgroundColor: sec.color }} />
        </View>
      ) : (
        <Pressable onPress={volver} style={s.atrasPlano} accessibilityLabel="Volver">
          <Ico n="arrow-left" s={28} color={c.text} />
        </Pressable>
      )}
      <View style={{ padding: 16 }}>
        <Text style={s.titulo}>{nombre}</Text>
        <Text style={s.sub}>
          {base.length} cantos{sec && sec.subtitulo ? '  ·  ' + sec.subtitulo : ''}
        </Text>
        <View style={{ marginTop: 14 }}>
          <Buscador valor={q} onChange={setQ} placeholder={'Buscar en ' + nombre.toLowerCase()} />
        </View>
      </View>
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={pagina}
      data={cargado ? datos : []}
      keyExtractor={(x) => x.id}
      renderItem={({ item }) => <CantoRow canto={item} onPress={(cid) => navegar('/cancion/' + cid)} />}
      ListHeaderComponent={cabecera}
      ListEmptyComponent={!cargado ? <EsqueletoFilas n={5} /> : <Text style={s.vacio}>No hay cantos para mostrar.</Text>}
      ListFooterComponent={<Footer />}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const s = StyleSheet.create({
  hero: { height: 230, backgroundColor: c.card2, justifyContent: 'flex-start' },
  atras: { margin: 14, width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center' },
  atrasPlano: { padding: 16 },
  titulo: { color: c.text, fontSize: 46, fontFamily: serif },
  sub: { color: c.muted, fontSize: 19, marginTop: 4 },
  vacio: { color: c.muted, fontSize: 18, textAlign: 'center', padding: 32 },
});
