// IndexedDB: guarda los cantos agregados/editados y las fotos (blobs) en este navegador.
const NOMBRE = 'cancionero-db';
let promesa = null;

function abrir() {
  if (promesa) return promesa;
  promesa = new Promise((res, rej) => {
    if (typeof indexedDB === 'undefined') return rej(new Error('IndexedDB no disponible'));
    const r = indexedDB.open(NOMBRE, 1);
    r.onupgradeneeded = () => {
      const d = r.result;
      d.createObjectStore('cantos', { keyPath: 'id' });
      d.createObjectStore('fotos');
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
  return promesa;
}

function tx(store, modo, fn) {
  return abrir().then(
    (db) =>
      new Promise((res, rej) => {
        const t = db.transaction(store, modo);
        const req = fn(t.objectStore(store));
        t.oncomplete = () => res(req ? req.result : undefined);
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error);
      })
  );
}

export const dbCantos = {
  todos: () => tx('cantos', 'readonly', (s) => s.getAll()),
  guardar: (canto) => tx('cantos', 'readwrite', (s) => s.put(canto)),
  borrar: (id) => tx('cantos', 'readwrite', (s) => s.delete(id)),
};

export const dbFotos = {
  guardar: (id, blob) => tx('fotos', 'readwrite', (s) => s.put(blob, id)),
  obtener: (id) => tx('fotos', 'readonly', (s) => s.get(id)),
  borrar: (id) => tx('fotos', 'readwrite', (s) => s.delete(id)),
};
