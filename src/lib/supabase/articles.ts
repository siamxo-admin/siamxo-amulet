import { MOCK_KNOWLEDGE_ARTICLES } from "@/data/mock-knowledge";
import { createSupabaseAdminClient } from "@/lib/supabase/server";
import type { KnowledgeArticle } from "@/types/collectible";

export interface CmsArticle extends KnowledgeArticle {
  id?: string;
  coverUrl?: string;
  seoTitle?: string;
  seoDescription?: string;
  status: "draft" | "published";
}

function mapRow(r: Record<string, unknown>): CmsArticle {
  const sections = Array.isArray(r.sections)
    ? (r.sections as { heading?: string; body?: string }[]).map((s) => ({
        heading: String(s.heading ?? ""),
        body: String(s.body ?? ""),
      }))
    : [];
  const faqs = Array.isArray(r.faqs)
    ? (r.faqs as { question?: string; answer?: string }[]).map((f) => ({
        question: String(f.question ?? ""),
        answer: String(f.answer ?? ""),
      }))
    : [];

  return {
    id: r.id ? String(r.id) : undefined,
    slug: String(r.slug ?? ""),
    title: String(r.title ?? ""),
    excerpt: String(r.excerpt ?? ""),
    coverUrl: r.cover_url ? String(r.cover_url) : undefined,
    entitySlug: String(r.entity_slug ?? "phra-somdej"),
    readTimeMinutes: Number(r.read_time_minutes ?? 3),
    publishedAt: String(r.published_at ?? r.created_at ?? new Date().toISOString()).slice(0, 10),
    sections,
    faqs,
    seoTitle: r.seo_title ? String(r.seo_title) : undefined,
    seoDescription: r.seo_description ? String(r.seo_description) : undefined,
    status: r.status === "draft" ? "draft" : "published",
  };
}

export async function fetchPublishedArticles(): Promise<CmsArticle[]> {
  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      const { data, error } = await admin
        .from("articles")
        .select(
          "id, slug, title, excerpt, cover_url, entity_slug, read_time_minutes, sections, faqs, seo_title, seo_description, status, published_at, created_at"
        )
        .eq("status", "published")
        .order("published_at", { ascending: false })
        .limit(100);
      if (!error && Array.isArray(data) && data.length > 0) {
        return data.map((r) => mapRow(r as Record<string, unknown>));
      }
    } catch {
      // fall through to mock fallback
    }
  }
  return MOCK_KNOWLEDGE_ARTICLES.map((a) => ({ ...a, status: "published" as const }));
}

export async function fetchPublishedArticleBySlug(
  slug: string
): Promise<CmsArticle | null> {
  const admin = createSupabaseAdminClient();
  if (admin) {
    try {
      const { data, error } = await admin
        .from("articles")
        .select(
          "id, slug, title, excerpt, cover_url, entity_slug, read_time_minutes, sections, faqs, seo_title, seo_description, status, published_at, created_at"
        )
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();
      if (!error && data) {
        return mapRow(data as Record<string, unknown>);
      }
    } catch {
      // fall through
    }
  }
  const fallback = MOCK_KNOWLEDGE_ARTICLES.find((a) => a.slug === slug);
  return fallback ? { ...fallback, status: "published" } : null;
}
