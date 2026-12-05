import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { cantosBase } from './data/cantos';
import { momentosPorTipo } from './data/secciones';
import { dbCantos, dbFotos } from './db';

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

export function StoreProvider({ children }) {
  const [propios, setPropios] = useState([]);
  const [cargado, setCargado] = useState(false);
  const [favs, setFavs] = useState(() => ls.leer('cc_favs', []));
  const [esquemas, setEsquemas] = useState(() => ls.leer('cc_esquemas', []));
  const [ajustes, setAjustes] = useState(() => ({ notacion: 'latino', fuente: 17, ...ls.leer('cc_ajustes', {}) }));

  useEffect(() => {
    dbCantos
      .todos()
      .then((l) => setPropios(l || []))
      .catch(() => {})
      .then(() => setCargado(true));
  }, []);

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
  const guardarCanto = useCallback(async (canto) => {
    await dbCantos.guardar(canto);
    setPropios((prev) => [...prev.filter((p) => p.id !== canto.id), canto]);
  }, []);

  const eliminarCanto = useCallback(
    async (id) => {
      const actual = propios.find((p) => p.id === id);
      if (actual) {
        for (const p of actual.partitura || []) {
          if (p.tipo === 'foto') await dbFotos.borrar(p.id).catch(() => {});
        }
      }
      await dbCantos.borrar(id);
      setPropios((prev) => prev.filter((p) => p.id !== id));
      setFavs((prev) => {
        const n = prev.filter((x) => x !== id);
        ls.guardar('cc_favs', n);
        return n;
      });
    },
    [propios]
  );

  const guardarFoto = useCallback(async (blob) => {
    const id = uid('foto_');
    await dbFotos.guardar(id, blob);
    return id;
  }, []);

  const borrarFoto = useCallback((id) => dbFotos.borrar(id).catch(() => {}), []);
  const nuevoId = useCallback(() => uid('c_'), []);

  // ---- esquemas
  const cambiarEsquemas = useCallback((fn) => {
    setEsquemas((prev) => {
      const n = fn(prev);
      ls.guardar('cc_esquemas', n);
      return n;
    });
  }, []);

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
    cargado, cantos, porId, esBase, ajustes, setAjuste, favs, toggleFav,
    guardarCanto, eliminarCanto, guardarFoto, borrarFoto, nuevoId,
    esquemas, crearEsquema, borrarEsquema, renombrarEsquema, agregarAMomento, quitarDeMomento,
  };
  return <Ctx.Provider value={valor}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);

// URL temporal para mostrar una foto guardada en IndexedDB
export function useFotoUrl(id) {
  const [url, setUrl] = useState(null);
  useEffect(() => {
    let u = null;
    let vivo = true;
    dbFotos
      .obtener(id)
      .then((b) => {
        if (b && vivo) {
          u = URL.createObjectURL(b);
          setUrl(u);
        }
      })
      .catch(() => {});
    return () => {
      vivo = false;
      if (u) URL.revokeObjectURL(u);
    };
  }, [id]);
  return url;
}
