/**
 * Safe Google Maps URL helper for Pro / Premium / Admin storefronts.
 * Validates Google Maps links and derives an embeddable preview iframe URL without needing a paid Maps API key.
 */

export function isAllowedGoogleMapsUrl(raw: string): boolean {
  if (!raw) return false;
  try {
    const u = new URL(raw.trim());
    if (u.protocol !== "https:" && u.protocol !== "http:") return false;
    const host = u.hostname.toLowerCase();
    return (
      host === "maps.app.goo.gl" ||
      (host === "goo.gl" && u.pathname.startsWith("/maps")) ||
      host === "maps.google.com" ||
      host === "maps.google.co.th" ||
      ((host === "www.google.com" ||
        host === "google.com" ||
        host === "www.google.co.th") &&
        u.pathname.startsWith("/maps"))
    );
  } catch {
    return false;
  }
}

function isShortGoogleMapsUrl(raw: string): boolean {
  try {
    const host = new URL(raw.trim()).hostname.toLowerCase();
    return host === "maps.app.goo.gl" || host === "goo.gl";
  } catch {
    return false;
  }
}

function extractEmbedFromFullUrl(u: URL): string | null {
  // 1. Exact pin coordinates inside !3d<lat>!4d<lng> (most accurate for /maps/place/ URLs!)
  const dataPinMatch = u.href.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
  if (dataPinMatch) {
    return `https://maps.google.com/maps?q=${dataPinMatch[1]},${dataPinMatch[2]}&z=16&output=embed`;
  }

  // 2. Viewport/center coordinates in path: /@13.8565,100.5422,17z
  const coordMatch = u.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
  if (coordMatch) {
    return `https://maps.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&z=16&output=embed`;
  }

  // 3. Explicit ?q= or ?query= parameter
  const qParam = u.searchParams.get("q") || u.searchParams.get("query");
  if (qParam) {
    return `https://maps.google.com/maps?q=${encodeURIComponent(qParam)}&z=16&output=embed`;
  }

  // 4. Place segment: /maps/place/<Name>/...
  const placeMatch = u.pathname.match(/\/maps\/place\/([^/]+)/);
  if (placeMatch && placeMatch[1]) {
    const decoded = decodeURIComponent(placeMatch[1].replace(/\+/g, " "));
    return `https://maps.google.com/maps?q=${encodeURIComponent(decoded)}&z=16&output=embed`;
  }

  return null;
}

export function buildGoogleMapsEmbedUrl(
  rawUrl: string,
  fallbackQuery: string
): string | null {
  if (!isAllowedGoogleMapsUrl(rawUrl)) return null;

  try {
    const direct = extractEmbedFromFullUrl(new URL(rawUrl.trim()));
    if (direct) return direct;
  } catch {
    // fallback below
  }

  // Short URL (maps.app.goo.gl): fallback preview if redirect resolution isn't available
  const fallback = fallbackQuery.trim() || "Thailand";
  return `https://maps.google.com/maps?q=${encodeURIComponent(fallback)}&z=13&output=embed`;
}

/**
 * Resolves `maps.app.goo.gl` / `goo.gl` short links server-side (up to 3 safe Google-only hops)
 * so the embedded iframe displays the EXACT store pin instead of only the province center.
 */
export async function resolveGoogleMapsEmbedUrl(
  rawUrl: string,
  fallbackQuery: string
): Promise<string | null> {
  if (!isAllowedGoogleMapsUrl(rawUrl)) return null;

  if (!isShortGoogleMapsUrl(rawUrl)) {
    return buildGoogleMapsEmbedUrl(rawUrl, fallbackQuery);
  }

  let current = rawUrl.trim();
  for (let hop = 0; hop < 3; hop++) {
    if (!isAllowedGoogleMapsUrl(current)) break;
    try {
      const res = await fetch(current, {
        method: "GET",
        redirect: "manual",
        signal: AbortSignal.timeout(4000),
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; SiamXO-MapResolver/1.0)",
        },
        next: { revalidate: 86400 },
      });

      const location = res.headers.get("location");
      if (location) {
        const nextUrl = new URL(location, current).href;
        if (!isAllowedGoogleMapsUrl(nextUrl)) break;
        const embedded = extractEmbedFromFullUrl(new URL(nextUrl));
        if (embedded) return embedded;
        current = nextUrl;
        continue;
      }

      if (res.url) {
        const embedded = extractEmbedFromFullUrl(new URL(res.url));
        if (embedded) return embedded;
      }
      break;
    } catch {
      break;
    }
  }

  return buildGoogleMapsEmbedUrl(rawUrl, fallbackQuery);
}
