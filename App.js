import React, { useEffect } from 'react';
import { View, Text, Pressable, StatusBar, Platform } from 'react-native';
import { RouterProvider, useRouter } from './src/router';
import { StoreProvider } from './src/store';
import { AuthProvider, useAuth } from './src/auth';
import Acceso from './src/screens/Acceso';
import Ajustes from './src/screens/Ajustes';
import Transponer from './src/screens/Transponer';
import GrupoPantalla from './src/screens/Grupo';
import Equipo from './src/screens/Equipo';
import Splash from './src/components/Splash';
import TabBar from './src/components/TabBar';
import Inicio from './src/screens/Inicio';
import Seccion from './src/screens/Seccion';
import Favoritos from './src/screens/Favoritos';
import Esquemas from './src/screens/Esquemas';
import Cancion from './src/screens/Cancion';
import EditarCanto from './src/screens/EditarCanto';
import Componer from './src/screens/Componer';
import { c } from './src/theme';
import { Aparecer, fijarAnimaciones } from './src/movimiento';
import { useLayout } from './src/layout';
import { useStore } from './src/store';

const RUTAS_CON_TABS = ['/', '/esquemas', '/favoritos', '/equipo', '/ajustes'];

function Pantalla() {
  const { path } = useRouter();
  const p = path.split('/').filter(Boolean);
  switch (p[0]) {
    case 'seccion': return <Seccion key={p[1]} id={p[1]} />;
    case 'cancion': return <Cancion key={p[1]} id={p[1]} />;
    case 'transponer': return <Transponer key={'tr' + (p[1] || '')} cantoId={p[1]} />;
    case 'ajustes': return <Ajustes />;
    case 'equipo': return <Equipo />;
    case 'componer': return <Componer key={'componer' + (p[1] || '')} cantoId={p[1]} />;
    case 'agregar': return <EditarCanto key="nuevo" />;
    case 'editar': return <EditarCanto key={p[1]} id={p[1]} />;
    case 'esquemas': return <Esquemas />;
    case 'favoritos': return <Favoritos />;
    default: return <Inicio />;
  }
}

function Raiz() {
  const { path } = useRouter();
  const { ajustes } = useStore();
  const { celularHorizontal } = useLayout();
  fijarAnimaciones(ajustes.animaciones);
  const tabs = RUTAS_CON_TABS.includes(path);
  return (
    <View style={{ flex: 1, backgroundColor: c.bg, flexDirection: celularHorizontal ? 'row-reverse' : 'column' }}>
      <Aparecer key={path} y={10} dur={320} style={{ flex: 1 }}>
        <Pantalla />
      </Aparecer>
      {tabs && <TabBar />}
    </View>
  );
}

function Puerta() {
  const { estado, grupo } = useAuth();
  if (estado === 'cargando') return <View style={{ flex: 1, backgroundColor: c.bg }} />;
  if (estado === 'sinsesion') return <Acceso />;
  if (estado === 'singrupo') return <GrupoPantalla />;
  return (
    <StoreProvider key={grupo.id}>
      <Raiz />
      <Splash />
    </StoreProvider>
  );
}

class Seguro extends React.Component {
  constructor(p) { super(p); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <View style={{ flex: 1, backgroundColor: c.bg, padding: 24, justifyContent: 'center' }}>
        <Text style={{ color: c.text, fontSize: 22, marginBottom: 10 }}>Algo salió mal</Text>
        <Text style={{ color: c.muted, fontSize: 13, marginBottom: 20 }}>{String(this.state.error && this.state.error.message ? this.state.error.message : this.state.error)}</Text>
        <Pressable onPress={() => window.location.reload()} style={{ backgroundColor: c.gold, padding: 14, borderRadius: 12, alignItems: 'center' }}>
          <Text style={{ color: c.onGold, fontWeight: '700' }}>Recargar</Text>
        </Pressable>
      </View>
    );
  }
}

export default function App() {
  useEffect(() => {
    if (Platform.OS === 'web') {
      document.title = 'Cancionero Católico';
      // Instalable como app (PWA): manifiesto, color del sistema, icono de iOS y service worker.
      const meta = (tag, attrs) => {
        const k = attrs.rel || attrs.name;
        if (document.head.querySelector(tag + '[' + (attrs.rel ? 'rel' : 'name') + '="' + k + '"]')) return;
        const el = document.createElement(tag);
        Object.keys(attrs).forEach((a) => el.setAttribute(a, attrs[a]));
        document.head.appendChild(el);
      };
      meta('link', { rel: 'manifest', href: '/manifest.json' });
      meta('link', { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' });
      meta('meta', { name: 'theme-color', content: '#142B45' });
      meta('meta', { name: 'apple-mobile-web-app-capable', content: 'yes' });
      meta('meta', { name: 'mobile-web-app-capable', content: 'yes' });
      meta('meta', { name: 'apple-mobile-web-app-title', content: 'Cancionero' });
      meta('meta', { name: 'apple-mobile-web-app-status-bar-style', content: 'black-translucent' });
      if ('serviceWorker' in navigator && window.location.protocol === 'https:') {
        navigator.serviceWorker.register('/sw.js').catch(() => {});
      }
      if (!document.getElementById('fuentes-laetare')) {
        const l = document.createElement('link');
        l.id = 'fuentes-laetare';
        l.rel = 'stylesheet';
        l.href = 'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:wght@500;600;700&family=Montserrat:wght@400;500;600;700&display=swap';
        document.head.appendChild(l);
      }
      document.body.style.backgroundColor = c.bg;
    }
  }, []);
  return (
    <Seguro>
      <RouterProvider>
        <AuthProvider>
          <StatusBar barStyle="light-content" backgroundColor={c.bg} />
          <Seguro><Puerta /></Seguro>
        </AuthProvider>
      </RouterProvider>
    </Seguro>
  );
}
