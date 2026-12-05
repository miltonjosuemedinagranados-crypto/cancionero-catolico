import React, { useMemo } from 'react';
import { View, ScrollView, Platform } from 'react-native';
import { Text } from './Texto';
import { esLineaAcordes, transponerLinea } from '../chords';
import { c, mono } from '../theme';

// Letra con los acordes en la línea de arriba (monoespaciado, como en tu app).
export default function ChordLyrics({ letra, semitonos, notacion, mostrarAcordes, tam }) {
  const lineas = useMemo(
    () =>
      (letra || '').split('\n').map((l) => {
        const ch = esLineaAcordes(l);
        return { ch, txt: ch ? transponerLinea(l, semitonos, notacion) : l.replace(/\s+$/, '') };
      }),
    [letra, semitonos, notacion]
  );
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false}>
      <View>
        {lineas.map((l, i) => {
          if (l.ch && !mostrarAcordes) return null;
          return (
            <Text
              key={i}
              style={[
                { fontFamily: mono, fontSize: tam, lineHeight: Math.round(tam * 1.5), color: c.text },
                Platform.OS === 'web' && { whiteSpace: 'pre' },
                l.ch && { color: c.gold, fontWeight: '700' },
              ]}
            >
              {l.txt === '' ? ' ' : l.txt}
            </Text>
          );
        })}
      </View>
    </ScrollView>
  );
}
