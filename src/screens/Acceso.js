import React, { useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text, TextInput } from '../components/Texto';
import LogoDibujado from '../components/LogoDibujado';
import { BotonDorado } from '../components/Piezas';
import { useAuth } from '../auth';
import { c, serif } from '../theme';
import { zoomEntrada, entrada } from '../movimiento';

export default function Acceso() {
  const { entrar, registrar, unirse } = useAuth();
  const [nombre, setNombre] = useState('');
  const [codigo, setCodigo] = useState('');
  const [modo, setModo] = useState('entrar');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);

  const enviar = async () => {
    setError('');
    if (!email.trim() || !pass) return setError('Escribe tu correo, teléfono o usuario y tu contraseña.');
    if (modo === 'registro' && codigo.trim() && !nombre.trim()) return setError('Escribe tu nombre para unirte al grupo.');
    setOcupado(true);
    try {
      if (modo === 'entrar') await entrar(email.trim(), pass);
      else {
        await registrar(email.trim(), pass);
        // Cuenta + grupo en un solo paso si te dieron un código de invitación.
        if (codigo.trim()) await unirse(codigo, nombre).catch(() => {});
      }
    } catch (e) {
      setError(e.message);
    }
    setOcupado(false);
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.bg }} contentContainerStyle={s.cont} keyboardShouldPersistTaps="handled">
      <LogoDibujado width={230} />
      <Text style={[s.titulo, entrada(150)]}>{modo === 'entrar' ? 'Iniciar sesión' : 'Crear cuenta'}</Text>
      <TextInput value={email} onChangeText={setEmail} placeholder="Teléfono, correo o usuario" placeholderTextColor={c.muted} style={s.input} autoCapitalize="none" autoComplete="username" />
      <TextInput value={pass} onChangeText={setPass} placeholder="Contraseña (mínimo 6 caracteres)" placeholderTextColor={c.muted} style={s.input} secureTextEntry autoComplete="password" onSubmitEditing={enviar} />
      {modo === 'registro' && (
        <>
          <TextInput value={nombre} onChangeText={setNombre} placeholder="Tu nombre (lo verá el equipo)" placeholderTextColor={c.muted} style={s.input} />
          <TextInput value={codigo} onChangeText={(t) => setCodigo(t.toUpperCase())} placeholder="Código de invitación (opcional)" placeholderTextColor={c.muted} style={s.input} autoCapitalize="characters" />
        </>
      )}
      {!!error && <Text style={s.error}>{error}</Text>}
      <View style={{ width: '100%', marginTop: 8 }}>
        <BotonDorado texto={ocupado ? 'Un momento…' : modo === 'entrar' ? 'Entrar' : 'Crear cuenta'} onPress={enviar} disabled={ocupado} />
      </View>
      <Pressable onPress={() => { setError(''); setModo(modo === 'entrar' ? 'registro' : 'entrar'); }} style={{ marginTop: 18 }}>
        <Text style={s.enlace}>{modo === 'entrar' ? '¿Primera vez? Crear una cuenta' : 'Ya tengo cuenta: iniciar sesión'}</Text>
      </Pressable>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cont: { alignItems: 'center', padding: 24, paddingTop: 60, maxWidth: 480, width: '100%', alignSelf: 'center' },
  titulo: { color: c.text, fontSize: 32, fontFamily: serif, marginVertical: 22 },
  input: { width: '100%', backgroundColor: c.card, color: c.text, borderRadius: 12, padding: 14, fontSize: 16, borderWidth: 1, borderColor: c.border, marginBottom: 12 },
  error: { color: c.danger, fontSize: 15, alignSelf: 'flex-start', marginBottom: 4 },
  enlace: { color: c.gold, fontSize: 16 },
});
