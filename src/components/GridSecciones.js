import React from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { Pressable } from './Pres';
import { Text } from './Texto';
import { c, serif } from '../theme';
import { Aparecer } from '../movimiento';
import { useLayout } from '../layout';

const U = 150; // alto de una tarjeta
const G = 10; // separación

function Tarjeta({ sec, n, alto, onPress, i = 0 }) {
  return (
    <Aparecer retraso={60 + Math.min(i, 8) * 70} y={16} dur={450}>
    <Pressable onPress={() => onPress(sec.id)} style={[s.tarjeta, { height: alto }]} accessibilityRole="button" escala={0.98}>
      {!!sec.imagen && <Image source={{ uri: sec.imagen }} resizeMode="cover" style={StyleSheet.absoluteFill} />}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.38)' }]} />
      <View style={s.texto}>
        <Text style={s.nombre}>{sec.nombre}</Text>
        <Text style={s.n}>{n}</Text>
      </View>
      <View style={[s.barra, { backgroundColor: sec.color }]} />
    </Pressable>
    </Aparecer>
  );
}

// Distribución como en tu app: 1 alta + 2 apiladas, luego pares, y la última ancha si queda sola.
export default function GridSecciones({ lista, conteos, onAbrir, soloPares }) {
  const { columnas } = useLayout();
  const grupos = [];
  let i = 0;
  if (columnas >= 3) {
    const filas = [];
    for (let k = 0; k < lista.length; k += columnas) filas.push(lista.slice(k, k + columnas));
    return (
      <View style={s.cont}>
        {filas.map((fila, k) => (
          <View key={k} style={s.fila}>
            {fila.map((sec) => (
              <View key={sec.id} style={{ flex: 1 }}>
                <Tarjeta sec={sec} i={lista.indexOf(sec)} n={conteos[sec.id] || 0} alto={U} onPress={onAbrir} />
              </View>
            ))}
            {Array.from({ length: columnas - fila.length }).map((_, z) => <View key={'v' + z} style={{ flex: 1 }} />)}
          </View>
        ))}
      </View>
    );
  }
  if (!soloPares && lista.length >= 3) {
    grupos.push({ t: 'alto', items: lista.slice(0, 3) });
    i = 3;
  }
  while (i < lista.length) {
    const resto = lista.length - i;
    if (resto === 1) {
      grupos.push({ t: 'ancho', items: [lista[i]] });
      i += 1;
    } else {
      grupos.push({ t: 'par', items: lista.slice(i, i + 2) });
      i += 2;
    }
  }
  const T = (sec, alto) => <Tarjeta key={sec.id} sec={sec} i={lista.indexOf(sec)} n={conteos[sec.id] || 0} alto={alto} onPress={onAbrir} />;
  return (
    <View style={s.cont}>
      {grupos.map((g, k) => {
        if (g.t === 'alto') {
          return (
            <View key={k} style={s.fila}>
              <View style={{ flex: 1 }}>{T(g.items[0], U * 2 + G)}</View>
              <View style={{ flex: 1, gap: G }}>
                {T(g.items[1], U)}
                {T(g.items[2], U)}
              </View>
            </View>
          );
        }
        if (g.t === 'par') {
          return (
            <View key={k} style={s.fila}>
              {g.items.map((sec) => (
                <View key={sec.id} style={{ flex: 1 }}>{T(sec, U)}</View>
              ))}
            </View>
          );
        }
        return <View key={k}>{T(g.items[0], U)}</View>;
      })}
    </View>
  );
}

const s = StyleSheet.create({
  cont: { gap: G, backgroundColor: '#161311', borderRadius: 22, padding: 12, marginVertical: 16 },
  fila: { flexDirection: 'row', gap: G },
  tarjeta: { backgroundColor: c.card2, borderRadius: 6, overflow: 'hidden', justifyContent: 'flex-end' },
  texto: { padding: 14, paddingBottom: 16 },
  nombre: { color: '#fff', fontSize: 28, fontFamily: serif },
  n: { color: '#E8E0D4', fontSize: 17, marginTop: 2 },
  barra: { height: 7 },
});
