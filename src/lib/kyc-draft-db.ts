const DB_NAME = "siamxo-kyc-draft-v1";
const STORE_NAME = "drafts";
const DRAFT_KEY = "current";

export interface KycDraftPayload {
  step: 1 | 2 | 3;
  legalName: string;
  idCardNumber: string;
  bankName: string;
  consent: boolean;
  selfieFile: File | null;
  idCardFile: File | null;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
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

export async function saveKycDraft(draft: KycDraftPayload): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).put(draft, DRAFT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage quota or private-browsing IndexedDB restrictions
  }
}

export async function loadKycDraft(): Promise<KycDraftPayload | null> {
  try {
    const db = await openDb();
    const result = await new Promise<KycDraftPayload | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).get(DRAFT_KEY);
      req.onsuccess = () => resolve((req.result as KycDraftPayload | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    // Auto-expire drafts older than 24 hours for privacy
    if (result && Date.now() - result.updatedAt > 24 * 60 * 60 * 1000) {
      await clearKycDraft();
      return null;
    }
    return result;
  } catch {
    return null;
  }
}

export async function clearKycDraft(): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readwrite");
      tx.objectStore(STORE_NAME).delete(DRAFT_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }
}
