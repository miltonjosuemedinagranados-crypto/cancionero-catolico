import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text } from '../components/Texto';
import Ico from '../components/Ico';
import { Footer } from '../components/Piezas';
import { EsqueletoFilas } from '../components/Esqueleto';
import { SelectorCanto } from '../components/Modales';
import { useStore } from '../store';
import { useRouter } from '../router';
import { c, serif, pagina } from '../theme';

const fechaCorta = () => {
  try {
    return new Date().toLocaleDateString('es', { day: 'numeric', month: 'short' });
  } catch (e) {
    return '';
  }
};

export default function Esquemas() {
  const { esquemas, cargado, crearEsquema, duplicarEsquema, moverEsquema, moverCantoEnMomento, borrarEsquema, renombrarEsquema, agregarAMomento, quitarDeMomento, porId } = useStore();
  const [admin, setAdmin] = useState(false);
  const { navegar } = useRouter();
  const [selector, setSelector] = useState(null); // {eid, mi}

  const nuevo = (tipo, nombreBase) => crearEsquema(tipo, nombreBase + ' · ' + fechaCorta());
  const nuevoOtro = () => {
    const n = typeof window !== 'undefined' ? window.prompt('Nombre del esquema (ej. Rosario, Vigilia):') : null;
    if (n && n.trim()) crearEsquema('otro', n.trim());
  };
  const renombrar = (e) => {
    const n = window.prompt('Nuevo nombre:', e.nombre);
    if (n && n.trim()) renombrarEsquema(e.id, n.trim());
  };
  const borrar = (e) => {
    if (window.confirm('¿Eliminar el esquema "' + e.nombre + '"?')) borrarEsquema(e.id);
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={pagina}>
      <Text style={s.titulo}>Esquemas</Text>
      <View style={s.chips}>
        <Pressable style={s.chipOn} onPress={() => nuevo('misa', 'Misa')}>
          <Ico n="church" s={26} color={c.onGold} />
          <Text style={s.chipOnTxt}>Misa</Text>
        </Pressable>
        <Pressable style={s.chipOn} onPress={() => nuevo('adoracion', 'Adoración')}>
          <Ico n="candle" s={26} color={c.onGold} />
          <Text style={s.chipOnTxt}>Adoración</Text>
        </Pressable>
        <Pressable style={s.chipOff} onPress={nuevoOtro}>
          <Ico n="plus" s={26} color={c.gold} />
          <Text style={s.chipOffTxt}>Otro</Text>
        </Pressable>
      </View>

      {esquemas.length > 0 && (
        <Pressable onPress={() => setAdmin((v) => !v)} style={[s.admin, admin && { backgroundColor: c.gold }]} accessibilityLabel="Administrar esquemas">
          <Ico n={admin ? 'check' : 'tune-variant'} s={20} color={admin ? c.onGold : c.gold} />
          <Text style={[s.adminTxt, admin && { color: c.onGold }]}>{admin ? 'Listo' : 'Administrar esquemas'}</Text>
        </Pressable>
      )}
      {!cargado ? (
        <View style={{ paddingTop: 16 }}><EsqueletoFilas n={3} /></View>
      ) : esquemas.length === 0 ? (
        <View style={s.vacio}>
          <Ico n="format-list-checks" s={72} color={c.border} />
          <Text style={s.vacioTxt}>
            Crea un esquema para tu próxima Misa o Adoración y elige los cantos de cada momento.
          </Text>
        </View>
      ) : (
        esquemas.map((e, ei) => (
          <View key={e.id} style={s.tarjeta}>
            <View style={s.cab}>
              <Pressable style={{ flex: 1 }} onPress={() => renombrar(e)}>
                <Text style={s.nombre}>{e.nombre}</Text>
              </Pressable>
              {admin && (
                <View style={s.herr}>
                  <Pressable onPress={() => moverEsquema(e.id, -1)} hitSlop={8} disabled={ei === 0} accessibilityLabel="Subir esquema"><Ico n="arrow-up" s={22} color={ei === 0 ? c.border : c.gold} /></Pressable>
                  <Pressable onPress={() => moverEsquema(e.id, 1)} hitSlop={8} disabled={ei === esquemas.length - 1} accessibilityLabel="Bajar esquema"><Ico n="arrow-down" s={22} color={ei === esquemas.length - 1 ? c.border : c.gold} /></Pressable>
                  <Pressable onPress={() => renombrar(e)} hitSlop={8} accessibilityLabel="Renombrar"><Ico n="pencil" s={22} color={c.gold} /></Pressable>
                  <Pressable onPress={() => duplicarEsquema(e.id)} hitSlop={8} accessibilityLabel="Duplicar esquema"><Ico n="content-copy" s={22} color={c.gold} /></Pressable>
                </View>
              )}
              <Pressable onPress={() => borrar(e)} hitSlop={10} accessibilityLabel="Eliminar esquema">
                <Ico n="delete-outline" s={26} color={admin ? c.danger : c.muted} />
              </Pressable>
            </View>
            {e.momentos.map((m, mi) => (
              <View key={mi} style={s.momento}>
                <Text style={s.momentoTxt}>{m.nombre}</Text>
                {m.cantoIds.map((cid) => {
                  const canto = porId(cid);
                  return (
                    <View key={cid} style={s.cantoFila}>
                      <Pressable style={{ flex: 1 }} onPress={() => navegar('/cancion/' + cid)}>
                        <Text style={s.cantoTxt} numberOfLines={1}>{canto ? canto.titulo : '(canto eliminado)'}</Text>
                      </Pressable>
                      {admin && (
                        <>
                          <Pressable onPress={() => moverCantoEnMomento(e.id, mi, cid, -1)} hitSlop={8} accessibilityLabel="Subir canto"><Ico n="chevron-up" s={24} color={c.gold} /></Pressable>
                          <Pressable onPress={() => moverCantoEnMomento(e.id, mi, cid, 1)} hitSlop={8} accessibilityLabel="Bajar canto"><Ico n="chevron-down" s={24} color={c.gold} /></Pressable>
                        </>
                      )}
                      <Pressable onPress={() => quitarDeMomento(e.id, mi, cid)} hitSlop={10} accessibilityLabel="Quitar">
                        <Ico n="close" s={20} color={c.muted} />
                      </Pressable>
                    </View>
                  );
                })}
                <Pressable style={s.agregar} onPress={() => setSelector({ eid: e.id, mi })}>
                  <Ico n="plus" s={18} color={c.gold} />
                  <Text style={s.agregarTxt}>Agregar canto</Text>
                </Pressable>
              </View>
            ))}
          </View>
        ))
      )}
      <Footer />
      <SelectorCanto
        visible={!!selector}
        titulo="Elegir canto"
        onCerrar={() => setSelector(null)}
        onElegir={(cid) => {
          if (selector) agregarAMomento(selector.eid, selector.mi, cid);
          setSelector(null);
        }}
      />
    </ScrollView>
  );
}

const s = StyleSheet.create({
  titulo: { color: c.text, fontSize: 38, fontFamily: serif, padding: 16, paddingTop: 22 },
  chips: { flexDirection: 'row', gap: 12, paddingHorizontal: 16, flexWrap: 'wrap' },
  chipOn: { flexDirection: 'row', alignItems: 'center', gap: 10, backgroundColor: c.gold, borderRadius: 18, paddingHorizontal: 22, paddingVertical: 18 },
  chipOnTxt: { color: c.onGold, fontSize: 22, fontWeight: '700', letterSpacing: 1 },
  chipOff: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: c.border, borderRadius: 18, paddingHorizontal: 22, paddingVertical: 18 },
  chipOffTxt: { color: c.gold, fontSize: 22, fontWeight: '700', letterSpacing: 1 },
  admin: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', marginLeft: 16, marginTop: 14, borderWidth: 1.5, borderColor: c.gold, borderRadius: 20, paddingHorizontal: 12, paddingVertical: 8 },
  adminTxt: { color: c.gold, fontSize: 14, fontWeight: '600' },
  herr: { flexDirection: 'row', alignItems: 'center', gap: 14, marginRight: 14 },
  vacio: { alignItems: 'center', paddingTop: 70, paddingHorizontal: 32, gap: 20 },
  vacioTxt: { color: c.muted, fontSize: 22, textAlign: 'center', lineHeight: 32 },
  tarjeta: { backgroundColor: c.card, borderRadius: 18, margin: 16, marginBottom: 0, padding: 16 },
  cab: { flexDirection: 'row', alignItems: 'center', marginBottom: 6 },
  nombre: { color: c.text, fontSize: 24, fontFamily: serif },
  momento: { borderTopWidth: 1, borderTopColor: c.border, paddingVertical: 10 },
  momentoTxt: { color: c.gold, fontSize: 15, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 4 },
  cantoFila: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  cantoTxt: { color: c.text, fontSize: 19 },
  agregar: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6 },
  agregarTxt: { color: c.gold, fontSize: 16 },
});
