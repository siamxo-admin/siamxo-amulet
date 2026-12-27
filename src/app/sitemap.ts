import type { MetadataRoute } from "next";
import { getActiveVertical } from "@/config/verticals";
import { MOCK_KNOWLEDGE_ARTICLES } from "@/data/mock-knowledge";
import { fetchListingsWithFallback } from "@/lib/supabase/data";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://siamxo.com";
  const vertical = getActiveVertical();
  const now = new Date();
  const { listings, sellers } = await fetchListingsWithFallback();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${siteUrl}${vertical.routeBase}`, lastModified: now, changeFrequency: "hourly", priority: 0.95 },
    { url: `${siteUrl}/scan`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/match`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${siteUrl}/sell`, lastModified: now, changeFrequency: "weekly", priority: 0.85 },
    { url: `${siteUrl}/knowledge`, lastModified: now, changeFrequency: "weekly", priority: 0.8 },
    { url: `${siteUrl}/report`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${siteUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
    { url: `${siteUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.3 },
  ];

  const entityRoutes: MetadataRoute.Sitemap = vertical.entities.map((e) => ({
    url: `${siteUrl}${vertical.routeBase}/${e.slug}`,
    lastModified: now,
    changeFrequency: "daily",
    priority: 0.9,
  }));

  const listingRoutes: MetadataRoute.Sitemap = listings.map((l) => ({
    url: `${siteUrl}/item/${l.id}`,
    lastModified: new Date(l.lastBumpedAt),
    changeFrequency: l.status === "sold" ? "monthly" : "weekly",
    priority: l.status === "sold" ? 0.5 : 0.8,
  }));

  const shopRoutes: MetadataRoute.Sitemap = sellers.map((s) => ({
    url: `${siteUrl}/shop/${s.shopSlug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.75,
  }));

  const knowledgeRoutes: MetadataRoute.Sitemap = MOCK_KNOWLEDGE_ARTICLES.map((a) => ({
    url: `${siteUrl}/knowledge/${a.slug}`,
    lastModified: new Date(a.publishedAt),
    changeFrequency: "monthly",
    priority: 0.75,
  }));

  return [
    ...staticRoutes,
    ...entityRoutes,
    ...shopRoutes,
    ...listingRoutes,
    ...knowledgeRoutes,
  ];
}
