import type { VerticalConfig } from "@/types/collectible";
import { amuletVerticalConfig } from "./amulet";

const VERTICAL_REGISTRY: Record<string, VerticalConfig> = {
  amulet: amuletVerticalConfig,
  // Future cloneable verticals plug in here with zero changes to core engine:
  // watch: watchVerticalConfig,
  // card: cardVerticalConfig,
  // toy: toyVerticalConfig,
};

export function getActiveVertical(): VerticalConfig {
  const slug = process.env.NEXT_PUBLIC_ACTIVE_VERTICAL || "amulet";
  return VERTICAL_REGISTRY[slug] ?? amuletVerticalConfig;
}

export function getVerticalBySlug(slug: string): VerticalConfig | undefined {
  return VERTICAL_REGISTRY[slug];
}

export function getAllVerticals(): VerticalConfig[] {
  return Object.values(VERTICAL_REGISTRY);
}
