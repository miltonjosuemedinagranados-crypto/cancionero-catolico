import React, { useCallback, useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text, TextInput } from '../components/Texto';
import Ico from '../components/Ico';
import { BotonDorado } from '../components/Piezas';
import { useAuth } from '../auth';
import { verIdentificador } from '../nube';
import { useRouter } from '../router';
import { useStore } from '../store';
import { c, serif, pagina } from '../theme';
import { entrada } from '../movimiento';

export default function Equipo() {
  const { grupo, grupos, sesion, miembros, quitar, nuevoCodigo, salir, elegirGrupo, crearGrupo, unirse } = useAuth();
  const [modo, setModo] = useState(null);
  const [nombreG, setNombreG] = useState('');
  const [codigoG, setCodigoG] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const { volver } = useRouter();
  const { ajustes, setAjuste } = useStore();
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
  const agregarGrupo = async () => {
    setMsg('');
    setOcupado(true);
    try {
      if (modo === 'crear') {
        if (!nombreG.trim()) throw new Error('Escribe el nombre del grupo.');
        await crearGrupo(nombreG, grupo.miNombre);
      } else {
        if (!codigoG.trim()) throw new Error('Escribe el código de invitación.');
        await unirse(codigoG, grupo.miNombre);
      }
      setModo(null); setNombreG(''); setCodigoG('');
    } catch (e) {
      setMsg(e.message);
    }
    setOcupado(false);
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
        <Text style={s.et}>Código para invitar a otros a «{grupo.nombre}»</Text>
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

      <Text style={[s.et, { marginTop: 26 }]}>Mis grupos</Text>
      {grupos.map((g) => (
        <Pressable key={g.id} onPress={() => elegirGrupo(g.id)} style={[s.miembro, g.id === grupo.id && { borderWidth: 1.5, borderColor: c.gold }]}>
          <View style={{ flex: 1 }}>
            <Text style={s.nombre}>{g.nombre}</Text>
            <Text style={s.rol}>{g.id === grupo.id ? 'Grupo actual' : 'Toca para cambiar a este grupo'}</Text>
          </View>
          {g.id === grupo.id && <Ico n="check-circle" s={24} color={c.gold} />}
        </Pressable>
      ))}
      {modo ? (
        <View style={[s.caja, { marginTop: 10 }]}>
          {modo === 'crear' ? (
            <TextInput value={nombreG} onChangeText={setNombreG} placeholder="Nombre del grupo nuevo" placeholderTextColor={c.muted} style={s.input} />
          ) : (
            <TextInput value={codigoG} onChangeText={(t) => setCodigoG(t.toUpperCase())} placeholder="Código de invitación" placeholderTextColor={c.muted} style={s.input} autoCapitalize="characters" />
          )}
          <View style={s.fila}>
            <BotonDorado texto={ocupado ? 'Un momento…' : modo === 'crear' ? 'Crear grupo' : 'Unirme'} onPress={agregarGrupo} disabled={ocupado} />
            <BotonDorado texto="Cancelar" outline onPress={() => setModo(null)} />
          </View>
        </View>
      ) : (
        <View style={[s.fila, { marginTop: 10 }]}>
          <BotonDorado texto="Crear otro grupo" icono="plus" outline onPress={() => setModo('crear')} />
          <BotonDorado texto="Unirme con código" icono="key" outline onPress={() => setModo('unirse')} />
        </View>
      )}

      <View style={{ marginTop: 28 }}>
        <Pressable onPress={() => setAjuste('animaciones', !ajustes.animaciones)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderRadius: 12, padding: 14 }} accessibilityLabel="Animaciones">
          <Ico n={ajustes.animaciones ? 'toggle-switch' : 'toggle-switch-off-outline'} s={34} color={ajustes.animaciones ? c.gold : c.muted} />
          <View style={{ flex: 1 }}>
            <Text style={{ color: c.text, fontSize: 15, fontWeight: '600' }}>Animaciones</Text>
            <Text style={{ color: c.muted, fontSize: 12, marginTop: 2 }}>Logo, transiciones y efectos. Funcionan aunque el teléfono tenga las animaciones reducidas.</Text>
          </View>
        </Pressable>
      </View>

      <View style={{ marginTop: 20 }}>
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
  input: { backgroundColor: c.bg, color: c.text, borderRadius: 12, padding: 12, fontSize: 16, borderWidth: 1, borderColor: c.border, marginBottom: 12 },
  miembro: { flexDirection: 'row', alignItems: 'center', backgroundColor: c.card, borderRadius: 14, padding: 14, marginTop: 8 },
  nombre: { color: c.text, fontSize: 17 },
  rol: { color: c.muted, fontSize: 13, marginTop: 2 },
});
