// Archivio dei documenti nel browser (IndexedDB). Nulla lascia il computer.
// Conservazione scelta dall'utente (minimizzazione, art. 5 GDPR): 30 giorni, 7 giorni
// o nessuna (i documenti si cancellano alla chiusura / alla riapertura del sito).

export const KEEP_CHOICES = [30, 7, 0];
export function keepDays() {
  try {
    const v = Number(localStorage.getItem('keepDays'));
    return KEEP_CHOICES.includes(v) && localStorage.getItem('keepDays') !== null ? v : 30;
  } catch { return 30; }
}
export function setKeepDays(v) { try { localStorage.setItem('keepDays', String(v)); } catch { /* facoltativo */ } }
const DAY = 24 * 60 * 60 * 1000;
let dbp = null;

function db() {
  if (!dbp) {
    dbp = new Promise((res, rej) => {
      // nome storico dell'archivio: resta così per non perdere i documenti già salvati
      const r = indexedDB.open('relazioni', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('docs', { keyPath: 'id' });
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
  }
  return dbp;
}

async function tx(mode, fn) {
  const d = await db();
  return new Promise((res, rej) => {
    const t = d.transaction('docs', mode);
    const out = fn(t.objectStore('docs'));
    t.oncomplete = () => res(out && 'result' in out ? out.result : undefined);
    t.onerror = () => rej(t.error);
    t.onabort = () => rej(t.error);
  });
}

export const saveDoc = (doc) => tx('readwrite', (s) => s.put(doc));
export const getDoc = (id) => tx('readonly', (s) => s.get(id));
export const deleteDoc = (id) => tx('readwrite', (s) => s.delete(id));
export const allDocs = () => tx('readonly', (s) => s.getAll());

export function daysLeft(doc) {
  return Math.max(0, Math.ceil((doc.lastOpened + keepDays() * DAY - Date.now()) / DAY));
}

// Elimina i documenti scaduti; con conservazione 0 elimina tutti tranne quello aperto adesso.
export async function cleanup(keepId = null) {
  const docs = await allDocs();
  const k = keepDays();
  for (const d of docs) {
    if (d.id === keepId) continue;
    if (k === 0 || Date.now() - d.lastOpened > k * DAY) await deleteDoc(d.id);
  }
}

export async function askPersistence() {
  try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch { /* facoltativo */ }
}
