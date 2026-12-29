import { NextRequest, NextResponse } from "next/server";
import { authorizeAdminOrApiKey } from "@/lib/auth/admin-api";
import { logAuditEvent } from "@/lib/audit";
import { isUuidString } from "@/lib/listing-utils";
import { createSupabaseAdminClient } from "@/lib/supabase/server";

function sanitizeSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120);
}

export async function GET(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const { data, error } = await admin
    .from("articles")
    .select(
      "id, slug, title, excerpt, cover_url, entity_slug, read_time_minutes, sections, faqs, seo_title, seo_description, status, published_at, created_at, updated_at"
    )
    .order("updated_at", { ascending: false })
    .limit(100);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    articles: (data ?? []).map((r) => ({
      id: String(r.id),
      slug: String(r.slug),
      title: String(r.title),
      excerpt: String(r.excerpt ?? ""),
      coverUrl: r.cover_url ? String(r.cover_url) : "",
      entitySlug: String(r.entity_slug ?? "phra-somdej"),
      readTimeMinutes: Number(r.read_time_minutes ?? 3),
      sections: Array.isArray(r.sections) ? r.sections : [],
      faqs: Array.isArray(r.faqs) ? r.faqs : [],
      seoTitle: r.seo_title ? String(r.seo_title) : "",
      seoDescription: r.seo_description ? String(r.seo_description) : "",
      status: r.status === "published" ? "published" : "draft",
      publishedAt: r.published_at ? String(r.published_at) : null,
      updatedAt: String(r.updated_at),
    })),
  });
}

interface ArticleInput {
  id?: string;
  slug?: string;
  title?: string;
  excerpt?: string;
  coverUrl?: string;
  entitySlug?: string;
  readTimeMinutes?: number;
  sections?: { heading: string; body: string }[];
  faqs?: { question: string; answer: string }[];
  seoTitle?: string;
  seoDescription?: string;
  status?: "draft" | "published";
}

function normalizeArticlePayload(body: ArticleInput) {
  const slug = sanitizeSlug(body.slug || "");
  const title = String(body.title ?? "").trim().slice(0, 200);
  const excerpt = String(body.excerpt ?? "").trim().slice(0, 600);
  const coverUrl = String(body.coverUrl ?? "").trim() || null;
  const entitySlug = String(body.entitySlug ?? "phra-somdej").trim();
  const readTimeMinutes = Math.min(60, Math.max(1, Number(body.readTimeMinutes ?? 3)));
  const sections = Array.isArray(body.sections)
    ? body.sections
        .map((s) => ({
          heading: String(s.heading ?? "").trim(),
          body: String(s.body ?? "").trim(),
        }))
        .filter((s) => s.heading || s.body)
    : [];
  const faqs = Array.isArray(body.faqs)
    ? body.faqs
        .map((f) => ({
          question: String(f.question ?? "").trim(),
          answer: String(f.answer ?? "").trim(),
        }))
        .filter((f) => f.question && f.answer)
    : [];
  const seoTitle = String(body.seoTitle ?? "").trim().slice(0, 160) || null;
  const seoDescription = String(body.seoDescription ?? "").trim().slice(0, 320) || null;
  const status = body.status === "published" ? "published" : "draft";
  return {
    slug,
    title,
    excerpt,
    cover_url: coverUrl,
    entity_slug: entitySlug,
    read_time_minutes: readTimeMinutes,
    sections,
    faqs,
    seo_title: seoTitle,
    seo_description: seoDescription,
    status,
  };
}

export async function POST(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as ArticleInput;
  const payload = normalizeArticlePayload(body);
  if (!payload.slug || !payload.title) {
    return NextResponse.json(
      { error: "กรุณากรอก URL Slug (ภาษาอังกฤษ/ตัวเลข/ขีด) และหัวข้อบทความ" },
      { status: 400 }
    );
  }

  const nowIso = new Date().toISOString();
  const { data, error } = await admin
    .from("articles")
    .insert({
      ...payload,
      published_at: payload.status === "published" ? nowIso : null,
      author_id: auth.actorId && isUuidString(auth.actorId) ? auth.actorId : null,
      updated_at: nowIso,
    })
    .select("id, slug")
    .single();

  if (error) {
    return NextResponse.json(
      { error: error.code === "23505" ? "Slug นี้ถูกใช้แล้ว" : error.message },
      { status: 400 }
    );
  }

  void logAuditEvent(req, {
    actorId: auth.actorId,
    eventType: "admin.article_create",
    targetType: "article",
    targetId: String(data.slug),
    meta: { status: payload.status, via: auth.via },
  });

  return NextResponse.json({ ok: true, id: data.id, slug: data.slug }, { status: 201 });
}

export async function PATCH(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const body = (await req.json().catch(() => ({}))) as ArticleInput;
  const id = String(body.id ?? "").trim();
  if (!isUuidString(id)) {
    return NextResponse.json({ error: "รหัสบทความไม่ถูกต้อง" }, { status: 400 });
  }

  const payload = normalizeArticlePayload(body);
  if (!payload.slug || !payload.title) {
    return NextResponse.json(
      { error: "กรุณากรอก Slug และหัวข้อบทความ" },
      { status: 400 }
    );
  }

  const { data: existing } = await admin
    .from("articles")
    .select("published_at")
    .eq("id", id)
    .maybeSingle();

  const nowIso = new Date().toISOString();
  const { error } = await admin
    .from("articles")
    .update({
      ...payload,
      published_at:
        payload.status === "published"
          ? existing?.published_at || nowIso
          : existing?.published_at ?? null,
      updated_at: nowIso,
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  void logAuditEvent(req, {
    actorId: auth.actorId,
    eventType: "admin.article_update",
    targetType: "article",
    targetId: payload.slug,
    meta: { status: payload.status, via: auth.via },
  });

  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await authorizeAdminOrApiKey(req);
  if (!auth.authorized) {
    return NextResponse.json(
      { error: "เฉพาะผู้ดูแลระบบหรือ API Key ที่ได้รับอนุญาตเท่านั้น" },
      { status: 403 }
    );
  }
  const admin = createSupabaseAdminClient();
  if (!admin) {
    return NextResponse.json({ error: "ยังไม่ได้ตั้งค่าฐานข้อมูล" }, { status: 503 });
  }

  const id = req.nextUrl.searchParams.get("id") ?? "";
  if (!isUuidString(id)) {
    return NextResponse.json({ error: "รหัสบทความไม่ถูกต้อง" }, { status: 400 });
  }

  const { error } = await admin.from("articles").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  void logAuditEvent(req, {
    actorId: auth.actorId,
    eventType: "admin.article_delete",
    targetType: "article",
    targetId: id,
    meta: { via: auth.via },
  });

  return NextResponse.json({ ok: true });
}
