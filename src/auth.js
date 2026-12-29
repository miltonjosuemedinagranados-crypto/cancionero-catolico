import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { alCambiarSesion, sesionActual, rest, rpc, registrar, entrar, salir } from './nube';

const Ctx = createContext(null);

const leer = (k, def) => {
  try {
    const v = localStorage.getItem(k);
    return v ? JSON.parse(v) : def;
  } catch (e) {
    return def;
  }
};
const guardar = (k, v) => {
  try {
    if (v == null) localStorage.removeItem(k);
    else localStorage.setItem(k, JSON.stringify(v));
  } catch (e) {}
};
const uidActual = () => {
  const s = sesionActual();
  return s ? s.user.id : null;
};

// estado: 'cargando' | 'sinsesion' | 'singrupo' | 'listo'
// Una persona puede tener varios grupos (p. ej. "Mi cantorial" personal y el del coro) y cambiar entre ellos.
export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(sesionActual());
  const uid0 = uidActual();
  const lista0 = uid0 ? leer('cc_grupos_' + uid0, []) : [];
  const sel0 = uid0 ? leer('cc_grupo_sel_' + uid0, null) : null;
  const inicial = lista0.find((g) => g.id === sel0) || lista0[0] || null;
  const [grupos, setGrupos] = useState(lista0);
  const [grupo, setGrupo] = useState(inicial);
  const [estado, setEstado] = useState(uid0 ? (inicial ? 'listo' : 'cargando') : 'sinsesion');

  useEffect(() => alCambiarSesion(setSesion), []);

  const aplicar = (lista, preferido) => {
    const uid = uidActual();
    const sel = lista.find((g) => g.id === preferido) || lista.find((g) => g.id === leer('cc_grupo_sel_' + uid, null)) || lista[0] || null;
    setGrupos(lista);
    setGrupo(sel);
    setEstado(sel ? 'listo' : 'singrupo');
    guardar('cc_grupos_' + uid, lista);
    guardar('cc_grupo_sel_' + uid, sel ? sel.id : null);
  };

  const cargarGrupo = useCallback(async (preferido) => {
    try {
      const f = await rest('/miembros?select=grupo_id,rol,nombre,grupos(id,nombre,codigo)');
      const lista = (f || [])
        .filter((x) => x.grupos)
        .map((x) => ({ id: x.grupo_id, nombre: x.grupos.nombre, codigo: x.grupos.codigo, rol: x.rol, miNombre: x.nombre }));
      aplicar(lista, preferido);
    } catch (e) {
      if (!sesionActual()) setEstado('sinsesion');
      else setEstado((x) => (x === 'cargando' ? 'singrupo' : x)); // sin conexión: se conserva lo guardado
    }
  }, []);

  useEffect(() => {
    if (!sesion) {
      setGrupo(null);
      setGrupos([]);
      setEstado('sinsesion');
    } else {
      cargarGrupo();
    }
  }, [sesion && sesion.user.id]);

  const valor = {
    estado, sesion, grupo, grupos, recargarGrupo: cargarGrupo,
    registrar, entrar, salir,
    elegirGrupo: (id) => {
      const g = grupos.find((x) => x.id === id);
      if (!g) return;
      setGrupo(g);
      guardar('cc_grupo_sel_' + uidActual(), id);
    },
    crearGrupo: async (nombre, miNombre) => {
      const g = await rpc('crear_grupo', { p_nombre: nombre.trim(), p_mi_nombre: (miNombre || 'Yo').trim() });
      await cargarGrupo(g && g.id);
    },
    // Usar la app solo: crea un grupo personal de una sola persona (se puede invitar gente más tarde).
    usarSolo: async (miNombre) => {
      const g = await rpc('crear_grupo', { p_nombre: 'Mi cantorial', p_mi_nombre: (miNombre || 'Yo').trim() });
      await cargarGrupo(g && g.id);
    },
    unirse: async (codigo, miNombre) => {
      const g = await rpc('unirse_a_grupo', { p_codigo: codigo.trim(), p_mi_nombre: (miNombre || 'Yo').trim() });
      await cargarGrupo(g && g.id);
    },
    miembros: () => rest('/miembros?select=user_id,nombre,rol&grupo_id=eq.' + grupo.id + '&order=rol.asc'),
    quitar: (uid) => rest('/miembros?grupo_id=eq.' + grupo.id + '&user_id=eq.' + uid, { metodo: 'DELETE' }),
    nuevoCodigo: async () => {
      await rpc('nuevo_codigo', { p_grupo: grupo.id });
      await cargarGrupo(grupo.id);
    },
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
