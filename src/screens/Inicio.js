import React, { useMemo, useState } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Text } from '../components/Texto';
import { Buscador, Segmented, FilaAccion, Footer } from '../components/Piezas';
import GridSecciones from '../components/GridSecciones';
import CantoRow from '../components/CantoRow';
import Ico from '../components/Ico';
import Logo from '../components/Logo';
import { EsqueletoTarjetas } from '../components/Esqueleto';
import { useStore, normTexto } from '../store';
import { useRouter } from '../router';
import { secciones, tiempos } from '../data/secciones';
import { c, serif, pagina } from '../theme';

export default function Inicio() {
  const { cantos, ajustes, setAjuste, errorNube, cargado } = useStore();
  const { navegar } = useRouter();
  const [q, setQ] = useState('');

  const conteos = useMemo(() => {
    const m = {};
    cantos.forEach((x) => x.secciones.forEach((id) => (m[id] = (m[id] || 0) + 1)));
    return m;
  }, [cantos]);

  const busca = q.trim().length > 0;
  const resultados = useMemo(() => {
    if (!busca) return [];
    const b = normTexto(q);
    return cantos.filter((x) => normTexto(x.titulo + ' ' + x.autor + ' ' + x.letra).includes(b));
  }, [q, cantos, busca]);

  const cabecera = (
    <View style={{ paddingHorizontal: 16, paddingTop: 20 }}>
      <View style={s.titulos}>
        <View style={{ flex: 1 }}>
          <Text style={s.titulo}>Cantorial</Text>
          <Text style={s.sub}>{cantos.length} cantos</Text>
          {!!errorNube && <Text style={{ color: c.danger, fontSize: 13, marginTop: 4 }}>{errorNube}</Text>}
        </View>
        <Logo variante="laetare" height={72} />
      </View>
      <View style={{ marginTop: 16 }}>
        <Buscador valor={q} onChange={setQ} placeholder="Buscar título, autor o letra" />
      </View>
      {!busca && !cargado && <EsqueletoTarjetas n={6} />}
      {!busca && cargado && cantos.length === 0 && (
        <View>
          <View style={s.vacio}>
            <Ico n="music-note-plus" s={54} color={c.gold} />
            <Text style={s.vacioTit}>Aún no hay cantos</Text>
            <Text style={s.vacioTxt}>Agrega el primero y aquí aparecerán los cajones por tipo de canto (Misa, Adoración, Marianos…) y por tiempo litúrgico.</Text>
          </View>
          <FilaAccion icono="plus" texto="Agregar canto nuevo" onPress={() => navegar('/agregar')} />
          <FilaAccion icono="music-note-plus" texto="Compositor de partituras" onPress={() => navegar('/componer')} />
          <FilaAccion icono="swap-vertical-bold" texto="Transponer partitura" onPress={() => navegar('/transponer')} />
        </View>
      )}
      {!busca && cargado && cantos.length > 0 && (
        <View>
          <GridSecciones lista={secciones} conteos={conteos} onAbrir={(id) => navegar('/seccion/' + id)} />
          <Text style={{ color: c.text, fontSize: 28, fontFamily: serif, marginTop: 6 }}>Tiempos litúrgicos</Text>
          <GridSecciones lista={tiempos} conteos={conteos} soloPares onAbrir={(id) => navegar('/seccion/' + id)} />
          <FilaAccion
            icono="format-list-bulleted-square"
            texto="Todos los cantos"
            onPress={() => navegar('/seccion/todos')}
            derecha={
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Text style={{ color: c.muted, fontSize: 20 }}>{cantos.length}</Text>
                <Ico n="chevron-right" s={26} color={c.muted} />
              </View>
            }
          />
          <FilaAccion
            icono="guitar-acoustic"
            texto="Acordes"
            derecha={
              <Segmented
                opciones={[{ id: 'americano', label: 'A B C' }, { id: 'latino', label: 'Do Re Mi' }]}
                valor={ajustes.notacion}
                onChange={(v) => setAjuste('notacion', v)}
              />
            }
          />
          <FilaAccion icono="plus" texto="Agregar canto nuevo" onPress={() => navegar('/agregar')} />
          <FilaAccion icono="music-note-plus" texto="Compositor de partituras" onPress={() => navegar('/componer')} />
          <FilaAccion icono="swap-vertical-bold" texto="Transponer partitura" onPress={() => navegar('/transponer')} />
        </View>
      )}
    </View>
  );

  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={pagina}
      data={resultados}
      keyExtractor={(x) => x.id}
      renderItem={({ item }) => <CantoRow canto={item} onPress={(id) => navegar('/cancion/' + id)} />}
      ListHeaderComponent={cabecera}
      ListEmptyComponent={busca ? <Text style={s.vacio}>No se encontraron cantos.</Text> : cantos.length === 0 ? <Text style={s.vacio}>Aún no hay cantos. Usa «Agregar canto nuevo» para crear el primero.</Text> : null}
      ListFooterComponent={<Footer />}
      keyboardShouldPersistTaps="handled"
    />
  );
}

const s = StyleSheet.create({
  vacio: { alignItems: 'center', padding: 24, marginTop: 8, marginBottom: 6, backgroundColor: c.card, borderRadius: 16, gap: 8 },
  vacioTit: { color: c.text, fontSize: 26, fontFamily: serif },
  vacioTxt: { color: c.muted, fontSize: 14, textAlign: 'center', lineHeight: 20 },
  titulos: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  titulo: { color: c.text, fontSize: 50, fontFamily: serif },
  sub: { color: c.muted, fontSize: 20, letterSpacing: 1, marginTop: 2 },
  vacio: { color: c.muted, fontSize: 18, textAlign: 'center', padding: 32 },
});
