import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cantosBase } from './data/cantos';
import { momentosPorTipo } from './data/secciones';
import { dbFotos } from './db';
import { useAuth } from './auth';
import { rest, subirFoto, bajarFoto, borrarFotos } from './nube';

const ls = {
  leer(k, def) {
    try {
      if (typeof localStorage === 'undefined') return def;
      const v = localStorage.getItem(k);
      return v == null ? def : JSON.parse(v);
    } catch (e) {
      return def;
    }
  },
  guardar(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
  },
};

export const normTexto = (t) =>
  (t || '').toString().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

const normalizar = (c) => ({
  ...c,
  titulo: c.titulo || 'Sin título',
  autor: c.autor || '',
  tono: c.tono || '',
  letra: c.letra || '',
  secciones: Array.isArray(c.secciones) ? c.secciones : [],
  partitura: Array.isArray(c.partitura) ? c.partitura : c.partitura ? [c.partitura] : [],
});

const uid = (p) => p + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const Ctx = createContext(null);

const upsert = { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates,return=minimal' };

export function StoreProvider({ children }) {
  const { grupo } = useAuth();
  const gid = grupo.id;
  const [propios, setPropios] = useState([]);
  const [errorNube, setErrorNube] = useState('');
  const [cargado, setCargado] = useState(false);
  const [favs, setFavs] = useState(() => ls.leer('cc_favs', []));
  const [esquemas, setEsquemas] = useState([]);
  const [ajustes, setAjustes] = useState(() => ({ notacion: 'latino', fuente: 17, ...ls.leer('cc_ajustes', {}) }));

  // Cantos y esquemas del grupo: se cargan al abrir, al volver a la app y cada 30 s.
  const sincronizar = useCallback(async () => {
    try {
      const [cs, es] = await Promise.all([
        rest('/cantos?select=datos&grupo_id=eq.' + gid),
        rest('/esquemas?select=datos&grupo_id=eq.' + gid),
      ]);
      setPropios(cs.map((x) => x.datos));
      setEsquemas(es.map((x) => x.datos));
      setErrorNube('');
    } catch (e) {
      setErrorNube(e.message || 'Sin conexión');
    }
    setCargado(true);
  }, [gid]);

  useEffect(() => {
    sincronizar();
    const id = setInterval(sincronizar, 30000);
    const vis = () => document.visibilityState === 'visible' && sincronizar();
    document.addEventListener('visibilitychange', vis);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', vis);
    };
  }, [sincronizar]);

  const cantos = useMemo(() => {
    const mapa = new Map(cantosBase.map((c) => [c.id, c]));
    propios.forEach((p) => mapa.set(p.id, p));
    return Array.from(mapa.values())
      .map(normalizar)
      .sort((a, b) => a.titulo.localeCompare(b.titulo, 'es', { sensitivity: 'base' }));
  }, [propios]);

  const porId = useCallback((id) => cantos.find((c) => c.id === id), [cantos]);
  const esBase = useCallback((id) => cantosBase.some((c) => c.id === id), []);

  // ---- ajustes
  const setAjuste = useCallback((clave, valor) => {
    setAjustes((prev) => {
      const n = { ...prev, [clave]: valor };
      ls.guardar('cc_ajustes', n);
      return n;
    });
  }, []);

  // ---- favoritos
  const toggleFav = useCallback((id) => {
    setFavs((prev) => {
      const n = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      ls.guardar('cc_favs', n);
      return n;
    });
  }, []);

  // ---- cantos propios / editados
  const guardarCanto = useCallback(
    async (canto) => {
      await rest('/cantos', { metodo: 'POST', cabeceras: upsert, cuerpo: { id: canto.id, grupo_id: gid, datos: canto, actualizado: new Date().toISOString() } });
      setPropios((prev) => [...prev.filter((p) => p.id !== canto.id), canto]);
    },
    [gid]
  );

  const eliminarCanto = useCallback(
    async (id) => {
      const actual = propios.find((p) => p.id === id);
      await rest('/cantos?id=eq.' + encodeURIComponent(id) + '&grupo_id=eq.' + gid, { metodo: 'DELETE' });
      if (actual) {
        const fotos = (actual.partitura || []).filter((p) => p.tipo === 'foto');
        for (const p of fotos) dbFotos.borrar(p.id).catch(() => {});
        borrarFotos(fotos.map((p) => gid + '/' + p.id)).catch(() => {});
      }
      setPropios((prev) => prev.filter((p) => p.id !== id));
      setFavs((prev) => {
        const n = prev.filter((x) => x !== id);
        ls.guardar('cc_favs', n);
        return n;
      });
    },
    [propios, gid]
  );

  const guardarFoto = useCallback(
    async (blob) => {
      const id = uid('foto_');
      await subirFoto(gid + '/' + id, blob);
      await dbFotos.guardar(id, blob).catch(() => {});
      return id;
    },
    [gid]
  );

  const borrarFoto = useCallback(
    (id) => {
      dbFotos.borrar(id).catch(() => {});
      return borrarFotos([gid + '/' + id]).catch(() => {});
    },
    [gid]
  );
  const nuevoId = useCallback(() => uid('c_'), []);

  // ---- esquemas
  const esquemasRef = React.useRef([]);
  esquemasRef.current = esquemas;
  const cambiarEsquemas = useCallback(
    (fn) => {
      const prev = esquemasRef.current;
      const n = fn(prev);
      esquemasRef.current = n;
      setEsquemas(n);
      const antes = new Map(prev.map((e) => [e.id, JSON.stringify(e)]));
      const cambiados = n.filter((e) => antes.get(e.id) !== JSON.stringify(e));
      const borrados = prev.filter((e) => !n.some((x) => x.id === e.id));
      const fallo = (e) => setErrorNube('No se pudo guardar el esquema: ' + (e.message || e));
      cambiados.forEach((e) =>
        rest('/esquemas', { metodo: 'POST', cabeceras: upsert, cuerpo: { id: e.id, grupo_id: gid, datos: e, actualizado: new Date().toISOString() } }).catch(fallo)
      );
      borrados.forEach((e) => rest('/esquemas?id=eq.' + encodeURIComponent(e.id) + '&grupo_id=eq.' + gid, { metodo: 'DELETE' }).catch(fallo));
    },
    [gid]
  );

  const crearEsquema = useCallback(
    (tipo, nombre) => {
      const e = {
        id: uid('e_'),
        tipo,
        nombre,
        momentos: (momentosPorTipo[tipo] || momentosPorTipo.otro).map((m) => ({ nombre: m, cantoIds: [] })),
      };
      cambiarEsquemas((prev) => [e, ...prev]);
      return e.id;
    },
    [cambiarEsquemas]
  );

  const borrarEsquema = useCallback((id) => cambiarEsquemas((prev) => prev.filter((e) => e.id !== id)), [cambiarEsquemas]);
  const renombrarEsquema = useCallback(
    (id, nombre) => cambiarEsquemas((prev) => prev.map((e) => (e.id === id ? { ...e, nombre } : e))),
    [cambiarEsquemas]
  );
  const agregarAMomento = useCallback(
    (eid, mi, cid) =>
      cambiarEsquemas((prev) =>
        prev.map((e) =>
          e.id !== eid
            ? e
            : {
                ...e,
                momentos: e.momentos.map((m, i) =>
                  i === mi && !m.cantoIds.includes(cid) ? { ...m, cantoIds: [...m.cantoIds, cid] } : m
                ),
              }
        )
      ),
    [cambiarEsquemas]
  );
  const quitarDeMomento = useCallback(
    (eid, mi, cid) =>
      cambiarEsquemas((prev) =>
        prev.map((e) =>
          e.id !== eid
            ? e
            : {
                ...e,
                momentos: e.momentos.map((m, i) => (i === mi ? { ...m, cantoIds: m.cantoIds.filter((x) => x !== cid) } : m)),
              }
        )
      ),
    [cambiarEsquemas]
  );

  const valor = {
    cargado, errorNube, sincronizar, cantos, porId, esBase, ajustes, setAjuste, favs, toggleFav,
    guardarCanto, eliminarCanto, guardarFoto, borrarFoto, nuevoId,
    esquemas, crearEsquema, borrarEsquema, renombrarEsquema, agregarAMomento, quitarDeMomento,
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

// URL temporal de una foto: primero la copia guardada en este dispositivo; si no, se baja de la nube.
export function useFotoUrl(id) {
  const { grupo } = useAuth();
  const gid = grupo && grupo.id;
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u = null;
    let vivo = true;
    const mostrar = (b) => {
      if (b && vivo) {
        u = URL.createObjectURL(b);
        setUrl(u);
      }
    };
    dbFotos
      .obtener(id)
      .catch(() => null)
      .then(async (b) => {
        if (b) return mostrar(b);
        if (!gid) return;
        const nb = await bajarFoto(gid + '/' + id);
        dbFotos.guardar(id, nb).catch(() => {});
        mostrar(nb);
      })
      .catch(() => {});
    return () => {
      vivo = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [id, gid]);
  return url;
}
