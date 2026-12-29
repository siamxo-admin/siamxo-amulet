/**
 * Lightweight IndexedDB draft store for `/sell`.
 * Preserves BOTH form values AND real `File[]` photos across full-page
 * LINE Login OAuth redirects so sellers never lose work!
 */

const DB_NAME = "siamxo-sell-draft-db";
const STORE_NAME = "drafts";
const DRAFT_KEY = "pending-sell";

export interface PendingSellDraft {
  fields: Record<string, unknown>;
  files: File[];
  certFiles?: File[];
  savedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveSellDraft(draft: Omit<PendingSellDraft, "savedAt">): Promise<void> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return;
  const db = await openDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put({ ...draft, savedAt: Date.now() }, DRAFT_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function consumeSellDraft(): Promise<PendingSellDraft | null> {
  if (typeof window === "undefined" || !("indexedDB" in window)) return null;
  try {
    const db = await openDb();
    const record = await new Promise<PendingSellDraft | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      const store = tx.objectStore(STORE_NAME);
      const getReq = store.get(DRAFT_KEY);
      getReq.onsuccess = () => {
        const val = (getReq.result as PendingSellDraft | undefined) ?? null;
        if (val) store.delete(DRAFT_KEY);
        resolve(val);
      };
      getReq.onerror = () => reject(getReq.error);
    });
    db.close();
    // Ignore stale drafts older than 30 minutes
    if (record && Date.now() - record.savedAt > 30 * 60 * 1000) return null;
    return record;
  } catch {
    return null;
  }
}
