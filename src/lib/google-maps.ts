/**
 * Safe Google Maps URL helper for Pro / Premium storefronts.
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
      host === "goo.gl" ||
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

export function buildGoogleMapsEmbedUrl(
  rawUrl: string,
  fallbackQuery: string
): string | null {
  if (!isAllowedGoogleMapsUrl(rawUrl)) return null;

  try {
    const u = new URL(rawUrl.trim());
    // 1. Coordinates in path: /@13.8565,100.5422,17z
    const coordMatch = u.pathname.match(/@(-?\d+\.\d+),(-?\d+\.\d+)/);
    if (coordMatch) {
      return `https://maps.google.com/maps?q=${coordMatch[1]},${coordMatch[2]}&z=16&output=embed`;
    }

    // 2. Explicit ?q= or ?query= parameter
    const qParam = u.searchParams.get("q") || u.searchParams.get("query");
    if (qParam) {
      return `https://maps.google.com/maps?q=${encodeURIComponent(qParam)}&z=16&output=embed`;
    }

    // 3. Place segment: /maps/place/<Name>/...
    const placeMatch = u.pathname.match(/\/maps\/place\/([^/]+)/);
    if (placeMatch && placeMatch[1]) {
      const decoded = decodeURIComponent(placeMatch[1].replace(/\+/g, " "));
      return `https://maps.google.com/maps?q=${encodeURIComponent(decoded)}&z=15&output=embed`;
    }
  } catch {
    // fallback below
  }

  // 4. Short URL (maps.app.goo.gl): show area preview + direct link opens exact pin in new tab
  const fallback = fallbackQuery.trim() || "Thailand";
  return `https://maps.google.com/maps?q=${encodeURIComponent(fallback)}&z=13&output=embed`;
}
