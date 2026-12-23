import { type Doc, validateDoc } from './model';
function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const r = indexedDB.open('hinditype-documents', 2);
    r.onupgradeneeded = () => {
      for (const key of ['documents', 'versions'])
        if (!r.result.objectStoreNames.contains(key))
          r.result.createObjectStore(key, { keyPath: 'id' });
    };
    r.onsuccess = () => {
      r.result.onversionchange = () => r.result.close();
      resolve(r.result);
    };
    r.onerror = () => reject(r.error);
    r.onblocked = () => reject(Error('Close older HindiType tabs and retry'));
  });
}
async function transact<T>(
  work: (
    docs: IDBObjectStore,
    history: IDBObjectStore,
    finish: (result: T) => void,
  ) => void,
  write = false,
): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(
      ['documents', 'versions'],
      write ? 'readwrite' : 'readonly',
    );
    let value: T;
    tx.oncomplete = () => {
      db.close();
      resolve(value);
    };
    tx.onabort = () => {
      db.close();
      reject(
        tx.error ??
          Error(
            'Revision conflict. Reopen the current document or save a copy.',
          ),
      );
    };
    work(tx.objectStore('documents'), tx.objectStore('versions'), (result) => {
      value = result;
    });
  });
}
export async function list() {
  const all = await transact<Doc[]>((d, _, done) => {
    const r = d.getAll();
    r.onsuccess = () => done(r.result);
  });
  return all.map(validateDoc);
}
export function historyFor(id: string) {
  return transact<Doc[]>((_, h, done) => {
    const r = h.get(id);
    r.onsuccess = () => done(r.result?.items ?? []);
  });
}
export function save(doc: Doc) {
  validateDoc(doc);
  return transact<Doc>((d, h, done) => {
    const r = d.get(doc.id);
    r.onsuccess = () => {
      if ((r.result?.revision ?? 0) !== doc.revision) {
        d.transaction.abort();
        return;
      }
      if (r.result) {
        const old = h.get(doc.id);
        old.onsuccess = () =>
          h.put({
            id: doc.id,
            items: [r.result, ...(old.result?.items ?? [])].slice(0, 5),
          });
      }
      const next = {
        ...doc,
        revision: doc.revision + 1,
        updatedAt: new Date().toISOString(),
      };
      d.put(next);
      done(next);
    };
  }, true);
}
export function snapshot() {
  return transact<{
    documents: Doc[];
    versions: { id: string; items: Doc[] }[];
  }>((d, h, done) => {
    const a = d.getAll(),
      b = h.getAll();
    b.onsuccess = () => done({ documents: a.result, versions: b.result });
  });
}
export function importCopies(
  docs: Doc[],
  versions: { id: string; items: Doc[] }[] = [],
) {
  const map = new Map(versions.map((v) => [v.id, v.items.map(validateDoc)]));
  const copies = docs.map(validateDoc);
  return transact<void>((d, h, done) => {
    for (const doc of copies) {
      const id = crypto.randomUUID();
      d.add({ ...doc, id, revision: 1 });
      const items = map.get(doc.id);
      if (items)
        h.add({ id, items: items.slice(0, 5).map((v) => ({ ...v, id })) });
    }
    done();
  }, true);
}
