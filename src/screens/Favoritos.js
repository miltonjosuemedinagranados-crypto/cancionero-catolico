import React, { useState } from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text } from '../components/Texto';
import CantoRow from '../components/CantoRow';
import { Footer, BotonDorado } from '../components/Piezas';
import { EsqueletoFilas } from '../components/Esqueleto';
import Ico from '../components/Ico';
import { useStore } from '../store';
import { useRouter } from '../router';
import { c, serif, pagina } from '../theme';

export default function Favoritos() {
  const { cantos, favs, cargado, moverFav, quitarFavs } = useStore();
  const { navegar } = useRouter();
  const [admin, setAdmin] = useState(false);
  const [sel, setSel] = useState([]);
  // Se respeta el orden en que se guardaron / reordenaron.
  const datos = favs.map((id) => cantos.find((x) => x.id === id)).filter(Boolean);

  const alternar = (id) => setSel((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const salirAdmin = () => { setAdmin(false); setSel([]); };
  const quitarSel = () => {
    if (!sel.length) return;
    if (window.confirm('¿Quitar ' + sel.length + ' canto(s) de favoritos?')) { quitarFavs(sel); setSel([]); }
  };
  const quitarTodos = () => {
    if (window.confirm('¿Quitar TODOS los favoritos (' + datos.length + ')? Los cantos no se borran.')) { quitarFavs(null); setSel([]); }
  };

  const cabecera = (
    <View>
      <View style={s.cab}>
        <Text style={s.titulo}>Favoritos</Text>
        {datos.length > 0 && (
          <Pressable onPress={admin ? salirAdmin : () => setAdmin(true)} style={[s.admin, admin && { backgroundColor: c.gold }]} accessibilityLabel="Administrar favoritos">
            <Ico n={admin ? 'check' : 'tune-variant'} s={20} color={admin ? c.onGold : c.gold} />
            <Text style={[s.adminTxt, admin && { color: c.onGold }]}>{admin ? 'Listo' : 'Administrar'}</Text>
          </Pressable>
        )}
      </View>
      {admin && datos.length > 0 && (
        <View style={s.acciones}>
          <BotonDorado texto={sel.length === datos.length ? 'Ninguno' : 'Todos'} icono="select-all" outline onPress={() => setSel(sel.length === datos.length ? [] : datos.map((x) => x.id))} />
          <BotonDorado texto={'Quitar (' + sel.length + ')'} icono="heart-remove" outline onPress={quitarSel} disabled={!sel.length} />
          <BotonDorado texto="Quitar todos" icono="delete-sweep" outline onPress={quitarTodos} />
        </View>
      )}
    </View>
  );

  const fila = ({ item, index }) =>
    !admin ? (
      <CantoRow canto={item} onPress={(id) => navegar('/cancion/' + id)} />
    ) : (
      <View style={s.filaAdmin}>
        <Pressable onPress={() => alternar(item.id)} hitSlop={8} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Ico n={sel.includes(item.id) ? 'checkbox-marked' : 'checkbox-blank-outline'} s={26} color={sel.includes(item.id) ? c.gold : c.muted} />
          <Text style={s.filaTxt} numberOfLines={2}>{item.titulo}</Text>
        </Pressable>
        <Pressable onPress={() => moverFav(item.id, -1)} hitSlop={8} disabled={index === 0} accessibilityLabel="Subir">
          <Ico n="chevron-up" s={28} color={index === 0 ? c.border : c.gold} />
        </Pressable>
        <Pressable onPress={() => moverFav(item.id, 1)} hitSlop={8} disabled={index === datos.length - 1} accessibilityLabel="Bajar">
          <Ico n="chevron-down" s={28} color={index === datos.length - 1 ? c.border : c.gold} />
        </Pressable>
      </View>
    );

  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={pagina}
      data={cargado ? datos : []}
      extraData={[admin, sel, favs]}
      keyExtractor={(x) => x.id}
      renderItem={fila}
      ListHeaderComponent={cabecera}
      ListEmptyComponent={
        !cargado ? (
          <EsqueletoFilas n={4} />
        ) : (
          <View style={s.vacio}>
            <Ico n="heart-outline" s={72} color={c.border} />
            <Text style={s.vacioTxt}>Toca el corazón en un canto{'\n'}para guardarlo aquí.</Text>
          </View>
        )
      }
      ListFooterComponent={<Footer />}
    />
  );
}

const s = StyleSheet.create({
  cab: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingRight: 16 },
  titulo: { color: c.text, fontSize: 38, fontFamily: serif, padding: 16, paddingTop: 22 },
  admin: { flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1.5, borderColor: c.gold, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  adminTxt: { color: c.gold, fontSize: 14, fontWeight: '600' },
  acciones: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 16, paddingBottom: 10 },
  filaAdmin: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.card, borderRadius: 14, padding: 14, marginHorizontal: 16, marginBottom: 8 },
  filaTxt: { color: c.text, fontSize: 18, flex: 1 },
  vacio: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24, gap: 18 },
  vacioTxt: { color: c.muted, fontSize: 21, textAlign: 'center', lineHeight: 30 },
});
