import type { SupabaseClient } from "@supabase/supabase-js";

function escapeIlike(value: string): string {
  return value.replace(/[\\%_]/g, (m) => `\\${m}`);
}

export async function isDisplayNameTaken(
  admin: SupabaseClient,
  displayName: string,
  excludeUserId?: string
): Promise<boolean> {
  const normalized = displayName.trim();
  if (!normalized) return false;

  const { data } = await admin
    .from("profiles")
    .select("id, display_name")
    .ilike("display_name", escapeIlike(normalized))
    .limit(10);

  if (!data || data.length === 0) return false;
  const target = normalized.toLowerCase();
  return data.some(
    (row) =>
      row.id !== excludeUserId &&
      String(row.display_name ?? "").trim().toLowerCase() === target
  );
}

/**
 * Ensures first-time LINE / Google signup never collides with an existing shop name
 * while keeping the display_name column globally unique (case-insensitive).
 */
export async function pickUniqueInitialDisplayName(
  admin: SupabaseClient,
  rawName: string,
  suffixSeed: string
): Promise<string> {
  const base = rawName.trim().slice(0, 68) || "ร้านค้า SiamXO";
  if (!(await isDisplayNameTaken(admin, base))) {
    return base;
  }

  const shortSeed = suffixSeed.replace(/[^a-zA-Z0-9]/g, "").slice(-4).toLowerCase() || "1001";
  const candidate = `${base} (${shortSeed})`.slice(0, 80);
  if (!(await isDisplayNameTaken(admin, candidate))) {
    return candidate;
  }

  for (let i = 2; i <= 20; i++) {
    const next = `${base} (${shortSeed}-${i})`.slice(0, 80);
    if (!(await isDisplayNameTaken(admin, next))) {
      return next;
    }
  }
  return `${base}-${Date.now().toString(36).slice(-5)}`.slice(0, 80);
}
