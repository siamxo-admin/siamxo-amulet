"use client";

const STORAGE_KEY = "siamxo-favorites-v1";
const CHANGE_EVENT = "siamxo-favorites-change";

let cachedIds: Set<string> | null = null;
let serverSynced = false;
let syncPromise: Promise<void> | null = null;

function readStorage(): Set<string> {
  if (typeof window === "undefined") return new Set();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return new Set(parsed.map(String).filter(Boolean));
    }
  } catch {
    // ignore corrupt localStorage
  }
  return new Set();
}

function writeStorage(ids: Set<string>) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(ids)));
  } catch {
    // ignore quota errors
  }
}

function emitChange() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
}

export function getFavoriteIdsLocal(): string[] {
  if (cachedIds === null) {
    cachedIds = readStorage();
  }
  return Array.from(cachedIds);
}

export function isFavoriteLocal(listingId: string): boolean {
  if (cachedIds === null) {
    cachedIds = readStorage();
  }
  return cachedIds.has(listingId);
}

export function subscribeFavorites(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onChange = () => listener();
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cachedIds = readStorage();
      listener();
    }
  };
  window.addEventListener(CHANGE_EVENT, onChange);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CHANGE_EVENT, onChange);
    window.removeEventListener("storage", onStorage);
  };
}

/**
 * Fetches server-persisted favorites once per page lifecycle and merges with localStorage.
 */
export async function syncFavoritesFromServer(force = false): Promise<string[]> {
  if (typeof window === "undefined") return [];
  if (serverSynced && !force) return getFavoriteIdsLocal();
  if (syncPromise && !force) {
    await syncPromise;
    return getFavoriteIdsLocal();
  }

  syncPromise = (async () => {
    try {
      const res = await fetch("/api/favorites?mode=ids");
      if (!res.ok) return;
      const data = (await res.json()) as {
        authenticated?: boolean;
        ids?: string[];
      };
      if (data.authenticated && Array.isArray(data.ids)) {
        const merged = new Set<string>([...readStorage(), ...data.ids.map(String)]);
        cachedIds = merged;
        writeStorage(merged);
        emitChange();
      }
      serverSynced = true;
    } catch {
      // ignore network error
    } finally {
      syncPromise = null;
    }
  })();

  await syncPromise;
  return getFavoriteIdsLocal();
}

export async function toggleFavorite(listingId: string): Promise<boolean> {
  if (cachedIds === null) {
    cachedIds = readStorage();
  }
  const next = new Set(cachedIds);
  const willSave = !next.has(listingId);
  if (willSave) next.add(listingId);
  else next.delete(listingId);

  cachedIds = next;
  writeStorage(next);
  emitChange();

  try {
    await fetch("/api/favorites", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        listingId,
        action: willSave ? "add" : "remove",
      }),
    });
  } catch {
    // keep optimistic local state if offline or guest
  }

  return willSave;
}
