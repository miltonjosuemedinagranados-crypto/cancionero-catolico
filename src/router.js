import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';

// Router mínimo con URLs reales (/, /esquemas, /favoritos, /seccion/:id, /cancion/:id, /agregar, /editar/:id)
const Ctx = createContext(null);

const leer = () => {
  if (typeof window === 'undefined') return '/';
  try {
    return decodeURIComponent(window.location.pathname) || '/';
  } catch (e) {
    return '/';
  }
};

export function RouterProvider({ children }) {
  const [path, setPath] = useState(leer);

  useEffect(() => {
    const f = () => setPath(leer());
    window.addEventListener('popstate', f);
    return () => window.removeEventListener('popstate', f);
  }, []);

  const navegar = useCallback((to, opciones) => {
    const reemplazar = opciones && opciones.reemplazar;
    try {
      const url = encodeURI(to);
      if (reemplazar) window.history.replaceState({}, '', url);
      else window.history.pushState({}, '', url);
      window.scrollTo(0, 0);
    } catch (e) {}
    setPath(to);
  }, []);

  const volver = useCallback(() => {
    if (typeof window !== 'undefined' && window.history.length > 1) window.history.back();
    else navegar('/', { reemplazar: true });
  }, [navegar]);

  return <Ctx.Provider value={{ path, navegar, volver }}>{children}</Ctx.Provider>;
}

export const useRouter = () => useContext(Ctx);
