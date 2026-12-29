import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text, TextInput } from '../components/Texto';
import LogoDibujado from '../components/LogoDibujado';
import { BotonDorado } from '../components/Piezas';
import { useAuth } from '../auth';
import { verIdentificador } from '../nube';
import { c, serif } from '../theme';
import { zoomEntrada, entrada } from '../movimiento';

// Pantalla para quien aún no pertenece a un grupo: unirse con código o crear uno.
export default function Grupo() {
  const { crearGrupo, unirse, usarSolo, salir, sesion } = useAuth();
  const [modo, setModo] = useState('unirse');
  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [nombreGrupo, setNombreGrupo] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async () => {
    setError('');
    if (!nombre.trim()) return setError('Escribe tu nombre.');
    if (modo === 'unirse' && !codigo.trim()) return setError('Escribe el código de invitación.');
    if (modo === 'crear' && !nombreGrupo.trim()) return setError('Escribe el nombre del grupo.');
    setOcupado(true);
    try {
      if (modo === 'unirse') await unirse(codigo, nombre);
      else await crearGrupo(nombreGrupo, nombre);
    } catch (e) {
      setError(e.message);
      setOcupado(false);
    }
  };

  const solo = async () => {
    setError('');
    setOcupado(true);
    try {
      await usarSolo(nombre);
    } catch (e) {
      setError(e.message);
      setOcupado(false);
    }
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={s.cont} keyboardShouldPersistTaps="handled">
      <LogoDibujado width={200} />
      <Text style={[s.titulo, entrada(150)]}>Tu grupo</Text>
      <Text style={s.sub}>Sesión: {sesion && verIdentificador(sesion.user.email)}</Text>
      <View style={s.pestanas}>
        {[['unirse', 'Tengo un código'], ['crear', 'Crear grupo']].map(([id, et]) => (
          <Pressable key={id} onPress={() => { setModo(id); setError(''); }} style={[s.pest, modo === id && { backgroundColor: c.gold }]}>
            <Text style={[s.pestTxt, modo === id && { color: c.onGold }]}>{et}</Text>
          </Pressable>
        ))}
      </View>
      <TextInput value={nombre} onChangeText={setNombre} placeholder="Tu nombre (lo verá el equipo)" placeholderTextColor={c.muted} style={s.input} />
      {modo === 'unirse' ? (
        <TextInput value={codigo} onChangeText={(t) => setCodigo(t.toUpperCase())} placeholder="Código de invitación" placeholderTextColor={c.muted} style={s.input} autoCapitalize="characters" />
      ) : (
        <TextInput value={nombreGrupo} onChangeText={setNombreGrupo} placeholder="Nombre del grupo (p. ej. Coro Laetare)" placeholderTextColor={c.muted} style={s.input} />
      )}
      {!!error && <Text style={s.error}>{error}</Text>}
      <View style={{ width: '100%', marginTop: 8 }}>
        <BotonDorado texto={ocupado ? 'Un momento…' : modo === 'unirse' ? 'Unirme al grupo' : 'Crear grupo'} onPress={enviar} disabled={ocupado} />
      </View>
      <View style={{ width: '100%', marginTop: 14 }}>
        <BotonDorado texto="Usar la app solo (sin grupo)" icono="account" outline onPress={solo} disabled={ocupado} />
        <Text style={{ color: c.muted, fontSize: 13, marginTop: 8, textAlign: 'center' }}>
          Tendrás tu propio cantorial. Más adelante puedes invitar a otros o unirte a un grupo desde la pestaña Grupo.
        </Text>
      </View>
      <Pressable onPress={salir} style={{ marginTop: 20 }}><Text style={s.enlace}>Cerrar sesión</Text></Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cont: { alignItems: 'center', padding: 24, paddingTop: 50, maxWidth: 480, width: '100%', alignSelf: 'center' },
  titulo: { color: c.text, fontSize: 32, fontFamily: serif, marginTop: 18 },
  sub: { color: c.muted, fontSize: 14, marginBottom: 18, marginTop: 4 },
  pestanas: { flexDirection: 'row', gap: 8, marginBottom: 14, width: '100%' },
  pest: { flex: 1, borderWidth: 1, borderColor: c.border, borderRadius: 14, paddingVertical: 12, alignItems: 'center', backgroundColor: c.card },
  pestTxt: { color: c.text, fontWeight: '600', fontSize: 15 },
  input: { width: '100%', backgroundColor: c.card, color: c.text, borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: c.border, marginBottom: 12 },
  error: { color: c.danger, fontSize: 15, alignSelf: 'flex-start' },
  enlace: { color: c.gold, fontSize: 16 },
});
