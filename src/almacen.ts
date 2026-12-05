/**
 * Almacén local (IndexedDB) para los ficheros que NO van al repositorio público:
 * portada, fotos del túnel, carátulas de las canciones y la canción de la Cara B.
 * Se cargan una vez desde Ajustes y siguen ahí al recargar o reabrir el navegador.
 * Si el navegador bloquea IndexedDB, todo sigue funcionando sin los ficheros.
 */
const BD = 'rebobina2026', TABLA = 'ficheros';

function abrir(): Promise<IDBDatabase> {
  return new Promise((ok, mal) => {
    const r = indexedDB.open(BD, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(TABLA);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => mal(r.error);
  });
}

async function tx<T>(modo: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await abrir();
  return new Promise((ok, mal) => {
    const req = fn(db.transaction(TABLA, modo).objectStore(TABLA));
    req.onsuccess = () => ok(req.result);
    req.onerror = () => mal(req.error);
  });
}

export async function guardar(clave: string, dato: Blob | Blob[] | string) {
  try { await tx('readwrite', (s) => s.put(dato, clave)); } catch (e) { console.warn('[almacén] no se pudo guardar', clave, e); }
}
export async function leer<T = Blob>(clave: string): Promise<T | null> {
  try { return ((await tx('readonly', (s) => s.get(clave))) as T) ?? null; } catch { return null; }
}
export async function borrarTodo() {
  try { await tx('readwrite', (s) => s.clear()); } catch { /* nada */ }
}
