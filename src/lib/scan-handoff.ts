import type { AiScanResult } from "@/types/collectible";

export interface ScanHandoffPayload {
  result: AiScanResult;
  files: File[];
}

const STORAGE_KEY = "siamxo-scan-handoff-meta";

// In-memory store preserves real File objects across Next.js client navigation (/scan -> /sell)
let inMemoryPayload: ScanHandoffPayload | null = null;

export function saveScanHandoff(payload: ScanHandoffPayload) {
  inMemoryPayload = payload;
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(payload.result));
    } catch {
      // Ignore storage quota errors
    }
  }
}

export function consumeScanHandoff(): ScanHandoffPayload | null {
  if (inMemoryPayload) {
    const data = inMemoryPayload;
    inMemoryPayload = null;
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(STORAGE_KEY);
      } catch {
        // Ignore
      }
    }
    return data;
  }

  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem(STORAGE_KEY);
      if (raw) {
        window.sessionStorage.removeItem(STORAGE_KEY);
        return {
          result: JSON.parse(raw) as AiScanResult,
          files: [],
        };
      }
    } catch {
      // Ignore
    }
  }

  return null;
}
