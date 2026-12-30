import React from 'react';
import { View, ScrollView, StyleSheet } from 'react-native';
import { Pressable } from '../components/Pres';
import { Text } from '../components/Texto';
import Ico from '../components/Ico';
import { Segmented, BotonDorado } from '../components/Piezas';
import { useStore } from '../store';
import { useAuth } from '../auth';
import { useRouter } from '../router';
import { verIdentificador } from '../nube';
import { c, serif, pagina } from '../theme';

function Fila({ icono, titulo, detalle, children, onPress }) {
  const Cont = onPress ? Pressable : View;
  return (
    <Cont onPress={onPress} style={s.fila}>
      <Ico n={icono} s={26} color={c.gold} />
      <View style={{ flex: 1 }}>
        <Text style={s.tit}>{titulo}</Text>
        {!!detalle && <Text style={s.det}>{detalle}</Text>}
      </View>
      {children}
    </Cont>
  );
}

export default function Ajustes() {
  const { ajustes, setAjuste } = useStore();
  const { grupo, sesion, salir } = useAuth();
  const { navegar } = useRouter();
  const tam = ajustes.fuente || 17;
  return (
    <ScrollView style={{ flex: 1 }} contentContainerStyle={[pagina, { padding: 16, paddingBottom: 140 }]}>
      <Text style={s.cab}>Ajustes</Text>

      <Text style={s.sec}>Lectura</Text>
      <Fila icono="guitar-acoustic" titulo="Notación de acordes" detalle="Cómo se escriben los acordes">
        <Segmented opciones={[{ id: 'americano', label: 'A B C' }, { id: 'latino', label: 'Do Re Mi' }]} valor={ajustes.notacion} onChange={(v) => setAjuste('notacion', v)} />
      </Fila>
      <Fila icono="format-size" titulo="Tamaño de letra" detalle={tam + ' px'}>
        <View style={s.paso}>
          <Pressable onPress={() => setAjuste('fuente', Math.max(12, tam - 1))} style={s.mas} accessibilityLabel="Letra más pequeña"><Ico n="minus" s={22} color={c.gold} /></Pressable>
          <Pressable onPress={() => setAjuste('fuente', Math.min(30, tam + 1))} style={s.mas} accessibilityLabel="Letra más grande"><Ico n="plus" s={22} color={c.gold} /></Pressable>
        </View>
      </Fila>
      <Text style={[s.ej, { fontSize: tam }]}>Ejemplo: Ave María, llena eres de gracia</Text>

      <Text style={s.sec}>Apariencia</Text>
      <Fila icono="animation-play-outline" titulo="Animaciones" detalle="Logo, transiciones y efectos. Funcionan aunque el teléfono las tenga reducidas.">
        <Pressable onPress={() => setAjuste('animaciones', !ajustes.animaciones)} accessibilityLabel="Animaciones">
          <Ico n={ajustes.animaciones ? 'toggle-switch' : 'toggle-switch-off-outline'} s={40} color={ajustes.animaciones ? c.gold : c.muted} />
        </Pressable>
      </Fila>

      <Text style={s.sec}>Herramientas</Text>
      <Fila icono="music-note-plus" titulo="Compositor de partituras" onPress={() => navegar('/componer')}><Ico n="chevron-right" s={24} color={c.muted} /></Fila>
      <Fila icono="swap-vertical-bold" titulo="Transponer partitura" detalle="Desde foto, .abc o MusicXML" onPress={() => navegar('/transponer')}><Ico n="chevron-right" s={24} color={c.muted} /></Fila>

      <Text style={s.sec}>Cuenta y grupo</Text>
      <Fila icono="account-circle-outline" titulo={sesion ? verIdentificador(sesion.user.email) : 'Sin sesión'} detalle={grupo ? 'Grupo: ' + grupo.nombre : ''} />
      <Fila icono="account-group" titulo="Mi grupo e invitaciones" onPress={() => navegar('/equipo')}><Ico n="chevron-right" s={24} color={c.muted} /></Fila>
      <View style={{ marginTop: 10 }}><BotonDorado texto="Cerrar sesión" icono="logout" outline onPress={salir} /></View>

      <Text style={s.sec}>Instalar y acerca de</Text>
      <Text style={s.det}>Para instalarla como app: menú de Chrome (⋮) → «Instalar app» o «Añadir a pantalla de inicio». Los cantos ya abiertos se pueden leer sin internet.</Text>
      <Text style={[s.det, { marginTop: 10 }]}>Cantorial · Coro Laetare</Text>
    </ScrollView>
  );
}

const s = StyleSheet.create({
  cab: { color: c.text, fontSize: 32, fontFamily: serif, marginBottom: 6 },
  sec: { color: c.gold, fontSize: 13, fontWeight: '700', letterSpacing: 0.6, marginTop: 22, marginBottom: 8, textTransform: 'uppercase' },
  fila: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: c.card, borderRadius: 12, padding: 14, marginBottom: 8 },
  tit: { color: c.text, fontSize: 15, fontWeight: '600' },
  det: { color: c.muted, fontSize: 12, lineHeight: 18, marginTop: 2 },
  ej: { color: c.text, backgroundColor: c.card, borderRadius: 12, padding: 14, marginTop: 2 },
  paso: { flexDirection: 'row', gap: 8 },
  mas: { width: 42, height: 42, borderRadius: 21, borderWidth: 1.5, borderColor: c.gold, alignItems: 'center', justifyContent: 'center' },
});
