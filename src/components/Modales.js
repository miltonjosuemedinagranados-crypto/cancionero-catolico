import React, { useMemo, useState } from 'react';
import { View, Modal, FlatList, StyleSheet } from 'react-native';
import { Pressable } from './Pres';
import { Text } from './Texto';
import Ico from './Ico';
import CantoRow from './CantoRow';
import { Buscador } from './Piezas';
import { useStore, normTexto } from '../store';
import { c, serif } from '../theme';

function Hoja({ visible, titulo, onCerrar, children }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCerrar}>
      <View style={s.fondo}>
        <View style={s.hoja}>
          <View style={s.cabecera}>
            <Text style={s.titulo} numberOfLines={1}>{titulo}</Text>
            <Pressable onPress={onCerrar} hitSlop={12} accessibilityLabel="Cerrar">
              <Ico n="close" s={28} color={c.text} />
            </Pressable>
          </View>
          {children}
        </View>
      </View>
    </Modal>
  );
}

// Elegir un canto de la lista (para agregarlo a un esquema)
export function SelectorCanto({ visible, titulo, onElegir, onCerrar }) {
  const { cantos } = useStore();
  const [q, setQ] = useState('');
  const datos = useMemo(() => {
    const b = normTexto(q);
    return b ? cantos.filter((x) => normTexto(x.titulo + ' ' + x.autor).includes(b)) : cantos;
  }, [q, cantos]);
  return (
    <Hoja visible={visible} titulo={titulo} onCerrar={onCerrar}>
      <View style={{ padding: 12 }}>
        <Buscador valor={q} onChange={setQ} placeholder="Buscar canto…" />
      </View>
      <FlatList data={datos} keyExtractor={(x) => x.id} renderItem={({ item }) => <CantoRow canto={item} onPress={onElegir} />} />
    </Hoja>
  );
}

// Agregar el canto actual a un momento de un esquema
export function SelectorEsquema({ visible, cantoId, onCerrar }) {
  const { esquemas, agregarAMomento } = useStore();
  return (
    <Hoja visible={visible} titulo="Agregar a un esquema" onCerrar={onCerrar}>
      <View style={{ padding: 16 }}>
        {esquemas.length === 0 ? (
          <Text style={s.vacio}>Aún no tienes esquemas. Créalos en la pestaña Esquemas.</Text>
        ) : (
          esquemas.map((e) => (
            <View key={e.id} style={{ marginBottom: 16 }}>
              <Text style={s.nombreEsq}>{e.nombre}</Text>
              <View style={s.chips}>
                {e.momentos.map((m, i) => (
                  <Pressable
                    key={i}
                    style={s.chip}
                    onPress={() => {
                      agregarAMomento(e.id, i, cantoId);
                      onCerrar();
                    }}
                  >
                    <Text style={s.chipTxt}>{m.nombre}</Text>
                  </Pressable>
                ))}
              </View>
            </View>
          ))
        )}
      </View>
    </Hoja>
  );
}

const s = StyleSheet.create({
  fondo: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: 16 },
  hoja: { width: '100%', maxWidth: 640, maxHeight: '88%', backgroundColor: c.bg, borderRadius: 20, overflow: 'hidden', borderWidth: 1, borderColor: c.border },
  cabecera: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 18, borderBottomWidth: 1, borderBottomColor: c.border },
  titulo: { flex: 1, color: c.text, fontSize: 24, fontFamily: serif },
  vacio: { color: c.muted, fontSize: 17, textAlign: 'center', padding: 12 },
  nombreEsq: { color: c.text, fontSize: 19, fontWeight: '700', marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { borderWidth: 1, borderColor: c.gold, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8 },
  chipTxt: { color: c.gold, fontSize: 16, fontWeight: '600' },
});
