import React from 'react';
import { View, FlatList, StyleSheet } from 'react-native';
import { Text } from '../components/Texto';
import CantoRow from '../components/CantoRow';
import { Footer } from '../components/Piezas';
import Ico from '../components/Ico';
import { useStore } from '../store';
import { useRouter } from '../router';
import { c, serif, pagina } from '../theme';

export default function Favoritos() {
  const { cantos, favs } = useStore();
  const { navegar } = useRouter();
  const datos = cantos.filter((x) => favs.includes(x.id));
  return (
    <FlatList
      style={{ flex: 1 }}
      contentContainerStyle={pagina}
      data={datos}
      keyExtractor={(x) => x.id}
      renderItem={({ item }) => <CantoRow canto={item} onPress={(id) => navegar('/cancion/' + id)} />}
      ListHeaderComponent={<Text style={s.titulo}>Favoritos</Text>}
      ListEmptyComponent={
        <View style={s.vacio}>
          <Ico n="heart-outline" s={72} color={c.border} />
          <Text style={s.vacioTxt}>Toca el corazón en un canto{'\n'}para guardarlo aquí.</Text>
        </View>
      }
      ListFooterComponent={<Footer />}
    />
  );
}

const s = StyleSheet.create({
  titulo: { color: c.text, fontSize: 38, fontFamily: serif, padding: 16, paddingTop: 22 },
  vacio: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 24, gap: 18 },
  vacioTxt: { color: c.muted, fontSize: 21, textAlign: 'center', lineHeight: 30 },
});
