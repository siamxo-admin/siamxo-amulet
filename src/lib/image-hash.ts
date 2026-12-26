/**
 * Client-side perceptual difference hash (dHash, 64-bit hex) for detecting
 * duplicate / stolen amulet photos right in the browser before upload.
 * Zero external dependencies, works offline, matches `listing_media.phash` in Supabase.
 */
export async function computeImageDHash(file: File): Promise<string> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("Image decode failed"));
      img.src = objectUrl;
    });

    const canvas = document.createElement("canvas");
    const width = 9;
    const height = 8;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return "";

    ctx.drawImage(img, 0, 0, width, height);
    const { data } = ctx.getImageData(0, 0, width, height);

    const gray: number[] = [];
    for (let i = 0; i < data.length; i += 4) {
      gray.push(0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2]);
    }

    let bits = "";
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < height; x++) {
        const left = gray[y * width + x];
        const right = gray[y * width + x + 1];
        bits += left < right ? "1" : "0";
      }
    }

    let hex = "";
    for (let i = 0; i < 64; i += 4) {
      hex += parseInt(bits.slice(i, i + 4), 2).toString(16);
    }
    return hex;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export function hammingDistanceHex(hashA: string, hashB: string): number {
  if (hashA.length !== hashB.length) return 64;
  let dist = 0;
  for (let i = 0; i < hashA.length; i++) {
    let xor = parseInt(hashA[i], 16) ^ parseInt(hashB[i], 16);
    while (xor > 0) {
      dist += xor & 1;
      xor >>= 1;
    }
  }
  return dist;
}

export interface DuplicateMatch {
  index: number;
  otherIndex: number;
  distance: number;
  similarityPct: number;
}

export function findDuplicateHashes(
  hashes: { label: string; hash: string }[],
  maxDistance = 8
): { index: number; label: string; duplicateOfLabel: string; distance: number }[] {
  const duplicates: { index: number; label: string; duplicateOfLabel: string; distance: number }[] = [];
  for (let i = 0; i < hashes.length; i++) {
    if (!hashes[i].hash) continue;
    for (let j = 0; j < i; j++) {
      if (!hashes[j].hash) continue;
      const d = hammingDistanceHex(hashes[i].hash, hashes[j].hash);
      if (d <= maxDistance) {
        duplicates.push({
          index: i,
          label: hashes[i].label,
          duplicateOfLabel: hashes[j].label,
          distance: d,
        });
        break;
      }
    }
  }
  return duplicates;
}
