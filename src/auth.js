import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { alCambiarSesion, sesionActual, rest, rpc, registrar, entrar, salir } from './nube';

const Ctx = createContext(null);

// estado: 'cargando' | 'sinsesion' | 'singrupo' | 'listo'
export function AuthProvider({ children }) {
  const [sesion, setSesion] = useState(sesionActual());
  const guardado = (() => {
    try {
      const u = sesionActual();
      return u ? JSON.parse(localStorage.getItem('cc_grupo_' + u.user.id) || 'null') : null;
    } catch (e) {
      return null;
    }
  })();
  const [grupo, setGrupo] = useState(guardado);
  const [estado, setEstado] = useState(sesionActual() ? (guardado ? 'listo' : 'cargando') : 'sinsesion');

  useEffect(() => alCambiarSesion(setSesion), []);

  const cargarGrupo = useCallback(async () => {
    try {
      const f = await rest('/miembros?select=grupo_id,rol,nombre,grupos(id,nombre,codigo)&limit=1');
      if (f && f.length && f[0].grupos) {
        const g = f[0];
        const nuevo = { id: g.grupo_id, nombre: g.grupos.nombre, codigo: g.grupos.codigo, rol: g.rol, miNombre: g.nombre };
        setGrupo(nuevo);
        setEstado('listo');
        try {
          localStorage.setItem('cc_grupo_' + sesionActual().user.id, JSON.stringify(nuevo));
        } catch (e) {}
      } else {
        try {
          localStorage.removeItem('cc_grupo_' + sesionActual().user.id);
        } catch (e) {}
        setGrupo(null);
        setEstado('singrupo');
      }
    } catch (e) {
      if (!sesionActual()) setEstado('sinsesion');
      else setEstado((x) => (x === 'cargando' ? 'singrupo' : x)); // sin conexión: se conserva el grupo guardado
    }
  }, []);

  useEffect(() => {
    if (!sesion) {
      setGrupo(null);
      setEstado('sinsesion');
    } else {
      cargarGrupo();
    }
  }, [sesion && sesion.user.id]);

  const valor = {
    estado, sesion, grupo, recargarGrupo: cargarGrupo,
    registrar, entrar, salir,
    crearGrupo: async (nombre, miNombre) => {
      await rpc('crear_grupo', { p_nombre: nombre.trim(), p_mi_nombre: miNombre.trim() });
      await cargarGrupo();
    },
    unirse: async (codigo, miNombre) => {
      await rpc('unirse_a_grupo', { p_codigo: codigo.trim(), p_mi_nombre: miNombre.trim() });
      await cargarGrupo();
    },
    miembros: () => rest('/miembros?select=user_id,nombre,rol&grupo_id=eq.' + grupo.id + '&order=rol.asc'),
    quitar: (uid) => rest('/miembros?grupo_id=eq.' + grupo.id + '&user_id=eq.' + uid, { metodo: 'DELETE' }),
    nuevoCodigo: async () => {
      await rpc('nuevo_codigo', { p_grupo: grupo.id });
      await cargarGrupo();
    },
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useAuth = () => useContext(Ctx);
