// Piezas pequeñas reutilizables: Buscador, Segmented, FilaAccion, Footer, BotonDorado
import React from 'react';
import { View, Pressable, StyleSheet, Platform } from 'react-native';
import { Text, TextInput } from './Texto';
import Ico from './Ico';
import Logo from './Logo';
import { c } from '../theme';
import { presion, entrada } from '../movimiento';

export function Buscador({ valor, onChange, placeholder }) {
  return (
    <View style={s.buscador}>
      <Ico n="magnify" s={26} color={c.muted} />
      <TextInput
        value={valor}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={c.muted}
        style={[s.input, Platform.OS === 'web' && { outlineStyle: 'none' }]}
        autoCapitalize="none"
        autoCorrect={false}
      />
      {!!valor && (
        <Pressable onPress={() => onChange('')} hitSlop={10} accessibilityLabel="Borrar búsqueda">
          <Ico n="close" s={22} color={c.muted} />
        </Pressable>
      )}
    </View>
  );
}

export function Segmented({ opciones, valor, onChange, style }) {
  return (
    <View style={[{ flexDirection: 'row', gap: 8 }, style]}>
      {opciones.map((o) => {
        const activo = o.id === valor;
        return (
          <Pressable
            key={o.id}
            onPress={() => onChange(o.id)}
            style={({ pressed }) => [s.seg, activo && { backgroundColor: c.gold, borderColor: c.gold }, presion(pressed, 0.95)]}
            accessibilityRole="button"
          >
            <Text style={[s.segTxt, activo && { color: c.onGold }]}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function FilaAccion({ icono, texto, derecha, onPress }) {
  const Cont = onPress ? Pressable : View;
  return (
    <Cont onPress={onPress} style={onPress ? ({ pressed }) => [s.fila, presion(pressed, 0.985)] : s.fila}>
      <Ico n={icono} s={28} color={c.gold} />
      <Text style={s.filaTxt}>{texto}</Text>
      {derecha}
    </Cont>
  );
}

export function BotonDorado({ texto, icono, onPress, disabled, outline, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [s.boton, outline ? s.botonOutline : { backgroundColor: c.gold }, presion(pressed, 0.96), disabled && { opacity: 0.5 }, style]}
    >
      {!!icono && <Ico n={icono} s={22} color={outline ? c.gold : c.onGold} />}
      <Text style={[s.botonTxt, { color: outline ? c.gold : c.onGold }]}>{texto}</Text>
    </Pressable>
  );
}

export function Footer() {
  return (
    <View style={[{ alignItems: 'center', paddingVertical: 32 }, entrada(200, 8, 600)]}>
      <Logo variante="laetare" width={210} />
      <View style={{ height: 14 }} />
      <Logo variante="ermita" width={120} style={{ opacity: 0.8 }} />
    </View>
  );
}

const s = StyleSheet.create({
  buscador: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.card,
    borderRadius: 16,
    paddingHorizontal: 16,
    height: 54,
    gap: 12,
  },
  input: { flex: 1, color: c.text, fontSize: 18, height: '100%' },
  seg: {
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: c.border,
  },
  segTxt: { color: c.text, fontSize: 16, fontWeight: '600', letterSpacing: 1 },
  fila: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: c.card,
    borderRadius: 18,
    paddingHorizontal: 20,
    paddingVertical: 18,
    gap: 16,
    marginBottom: 12,
  },
  filaTxt: { flex: 1, color: c.text, fontSize: 20 },
  boton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderRadius: 14,
  },
  botonOutline: { borderWidth: 1, borderColor: c.gold },
  botonTxt: { fontSize: 16, fontWeight: '700' },
});
