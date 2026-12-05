import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, Pressable } from 'react-native';
import { Text } from '../components/Texto';
import Ico from '../components/Ico';
import { BotonDorado } from '../components/Piezas';
import { useAuth } from '../auth';
import { verIdentificador } from '../nube';
import { useRouter } from '../router';
import { c, serif, pagina } from '../theme';
import { entrada } from '../movimiento';

export default function Equipo() {
  const { grupo, sesion, miembros, quitar, nuevoCodigo, salir } = useAuth();
  const { volver } = useRouter();
  const [lista, setLista] = useState([]);
  const [msg, setMsg] = useState('');
  const esAdmin = grupo.rol === 'admin';

  const cargar = useCallback(() => miembros().then(setLista).catch((e) => setMsg(e.message)), [grupo.id]);
  useEffect(() => { cargar(); }, [cargar]);

  const copiar = async () => {
    const texto = 'Únete a ' + grupo.nombre + ' en el Cancionero con este código: ' + grupo.codigo + ' — ' + window.location.origin;
    try {
      await navigator.clipboard.writeText(texto);
      setMsg('Invitación copiada. Pégala en WhatsApp.');
    } catch (e) {
      setMsg(texto);
    }
  };
  const compartir = () => {
    const texto = 'Únete a ' + grupo.nombre + ' en el Cancionero. Código de invitación: ' + grupo.codigo;
    if (navigator.share) navigator.share({ text: texto, url: window.location.origin }).catch(() => {});
    else copiar();
  };
  const cambiarCodigo = async () => {
    if (!window.confirm('El código anterior dejará de funcionar. ¿Generar uno nuevo?')) return;
    try { await nuevoCodigo(); setMsg('Código nuevo generado.'); } catch (e) { setMsg(e.message); }
  };
  const quitarA = async (m) => {
    if (!window.confirm('¿Quitar a ' + (m.nombre || 'esta persona') + ' del grupo?')) return;
    try { await quitar(m.user_id); await cargar(); } catch (e) { setMsg(e.message); }
  };

  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={[pagina, { padding: 16, paddingBottom: 60 }]}>
      <View style={s.barra}>
        <Pressable onPress={volver} hitSlop={10} accessibilityLabel="Volver"><Ico n="arrow-left" s={30} color={c.gold} /></Pressable>
        <Text style={s.cab}>Equipo</Text>
        <View style={{ width: 30 }} />
      </View>
      <Text style={s.grupo}>{grupo.nombre}</Text>

      <View style={[s.caja, entrada(80)]}>
        <Text style={s.et}>Código de invitación</Text>
        <Text style={s.codigo} selectable>{grupo.codigo}</Text>
        <View style={s.fila}>
          <BotonDorado texto="Compartir invitación" icono="share-variant" onPress={compartir} />
          <BotonDorado texto="Copiar" icono="content-copy" outline onPress={copiar} />
        </View>
        {esAdmin && (
          <Pressable onPress={cambiarCodigo} style={{ marginTop: 12 }}>
            <Text style={s.enlace}>Generar un código nuevo</Text>
          </Pressable>
        )}
      </View>
      {!!msg && <Text style={s.msg}>{msg}</Text>}

      <Text style={[s.et, { marginTop: 22 }]}>Miembros ({lista.length})</Text>
      {lista.map((m) => (
        <View key={m.user_id} style={[s.miembro, entrada(160 + lista.indexOf(m) * 60, 8)]}>
          <View style={{ flex: 1 }}>
            <Text style={s.nombre}>{m.nombre || 'Sin nombre'}{m.user_id === sesion.user.id ? ' (tú)' : ''}</Text>
            <Text style={s.rol}>{m.rol === 'admin' ? 'Administrador' : 'Miembro'}</Text>
          </View>
          {esAdmin && m.user_id !== sesion.user.id && (
            <Pressable onPress={() => quitarA(m)} hitSlop={10} accessibilityLabel="Quitar del grupo">
              <Ico n="account-remove" s={26} color={c.danger} />
            </Pressable>
          )}
        </View>
      ))}

      <View style={{ marginTop: 28 }}>
        <Text style={s.rol}>Sesión: {verIdentificador(sesion.user.email)}</Text>
        <View style={{ marginTop: 10 }}><BotonDorado texto="Cerrar sesión" icono="logout" outline onPress={salir} /></View>
      </View>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  barra: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 8 },
  cab: { color: c.text, fontSize: 30, fontFamily: serif },
  grupo: { color: c.gold, fontSize: 22, fontFamily: serif, marginTop: 8, marginBottom: 14 },
  caja: { backgroundColor: c.card, borderRadius: 16, padding: 16 },
  et: { color: c.muted, fontSize: 14 },
  codigo: { color: c.text, fontSize: 36, fontWeight: '700', letterSpacing: 4, marginVertical: 10 },
  fila: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  enlace: { color: c.gold, fontSize: 15 },
  msg: { color: c.muted, fontSize: 14, marginTop: 10 },
  miembro: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 14, padding: 14, marginTop: 8 },
  nombre: { color: c.text, fontSize: 17 },
  rol: { color: c.muted, fontSize: 13, marginTop: 2 },
});
