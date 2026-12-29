export function guessRegionFromProvince(province: string): string {
  if (["เชียงใหม่", "เชียงราย", "ลำพูน", "ลำปาง", "พะเยา", "แพร่", "น่าน", "แม่ฮ่องสอน", "อุตรดิตถ์"].includes(province)) {
    return "ภาคเหนือ";
  }
  if (["สงขลา", "ภูเก็ต", "สุราษฎร์ธานี", "นครศรีธรรมราช", "ปัตตานี", "ยะลา", "นราธิวาส", "กระบี่", "พังงา", "ตรัง", "พัทลุง", "สตูล", "ชุมพร", "ระนอง"].includes(province)) {
    return "ภาคใต้";
  }
  if (["นครราชสีมา", "ขอนแก่น", "อุบลราชธานี", "อุดรธานี", "บุรีรัมย์", "สุรินทร์", "ศรีสะเกษ", "ร้อยเอ็ด", "มหาสารคาม", "กาฬสินธุ์", "สกลนคร", "นครพนม", "มุกดาหาร", "ยโสธร", "อำนาจเจริญ", "ชัยภูมิ", "เลย", "หนองคาย", "หนองบัวลำภู", "บึงกาฬ"].includes(province)) {
    return "ภาคอีสาน";
  }
  if (["ชลบุรี", "ระยอง", "จันทบุรี", "ตราด", "ฉะเชิงเทรา", "ปราจีนบุรี", "สระแก้ว"].includes(province)) {
    return "ภาคตะวันออก";
  }
  if (["กาญจนบุรี", "ราชบุรี", "เพชรบุรี", "ประจวบคีรีขันธ์", "ตาก"].includes(province)) {
    return "ภาคตะวันตก";
  }
  return "ภาคกลาง";
}

export function isUuidString(value: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value);
}

/**
 * Loads an image safely for HTMLCanvas drawing (avoiding tainted canvas errors).
 * Tries CORS-enabled Image() first, then falls back to fetch() -> Blob URL.
 */
export async function loadImageForCanvas(url: string): Promise<HTMLImageElement | null> {
  if (!url) return null;

  const tryDirect = () =>
    new Promise<HTMLImageElement | null>((resolve) => {
      const img = new Image();
      if (/^https?:\/\//i.test(url)) {
        img.crossOrigin = "anonymous";
      }
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const direct = await tryDirect();
  if (direct) return direct;

  if (!/^https?:\/\//i.test(url)) return null;

  try {
    const res = await fetch(url, { mode: "cors" });
    if (!res.ok) return null;
    const blob = await res.blob();
    const objUrl = URL.createObjectURL(blob);
    const img = await new Promise<HTMLImageElement | null>((resolve) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => resolve(null);
      el.src = objUrl;
    });
    // Note: keep objUrl alive until caller finishes drawing, or caller handles cleanup.
    // On small share cards, let the browser reclaim on page unload if needed.
    return img;
  } catch {
    return null;
  }
}

export function drawCoverOrContainImage(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  mode: "contain" | "cover" = "contain",
  bg = "#F5F5F3"
) {
  ctx.fillStyle = bg;
  ctx.fillRect(x, y, w, h);
  const iw = img.naturalWidth || img.width;
  const ih = img.naturalHeight || img.height;
  if (!iw || !ih) return;
  const scale = mode === "cover" ? Math.max(w / iw, h / ih) : Math.min(w / iw, h / ih);
  const dw = iw * scale;
  const dh = ih * scale;
  ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh);
}
