import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { fetchPublishedArticleBySlug } from "@/lib/supabase/articles";
import { fetchListingsWithFallback } from "@/lib/supabase/data";
import { ListingCard } from "@/components/ListingCard";
import { AdSlot } from "@/components/AdSlot";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const article = await fetchPublishedArticleBySlug(slug);
  if (!article) return {};
  const title = article.seoTitle || article.title;
  const description = article.seoDescription || article.excerpt;
  const ogImage = article.coverUrl || "/images/hero-scan-v2.jpg";
  return {
    title,
    description,
    alternates: { canonical: `/knowledge/${article.slug}` },
    openGraph: {
      type: "article",
      locale: "th_TH",
      siteName: "SiamXO",
      title: `${title} | SiamXO`,
      description,
      images: [{ url: ogImage, alt: article.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | SiamXO`,
      description,
      images: [ogImage],
    },
  };
}

export default async function KnowledgeArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = await fetchPublishedArticleBySlug(slug);
  if (!article) notFound();

  const vertical = getActiveVertical();
  const relatedEntity = vertical.entities.find((e) => e.slug === article.entitySlug);
  const pool = await fetchListingsWithFallback();
  const sellerMap = new Map(pool.sellers.map((s) => [s.id, s]));
  const relatedListings = pool.listings
    .filter((l) => l.status === "active" && l.entitySlug === article.entitySlug)
    .slice(0, 4);

  const faqLd =
    article.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: article.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }
      : null;

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-3 pb-10 sm:px-6 sm:pt-4 space-y-4">
      {faqLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
        />
      ) : null}

      <nav className="flex items-center gap-1.5 text-sm text-[#666662]">
        <Link href="/" className="hover:text-[#D4472C]">หน้าแรก</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <Link href="/knowledge" className="hover:text-[#D4472C]">คลังความรู้</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <span className="truncate max-w-[300px] text-[#141413] font-medium">
          {article.title}
        </span>
      </nav>

      <article className="rounded-3xl border border-[#E9E4DA] bg-white overflow-hidden">
        {article.coverUrl ? (
          <div className="h-56 sm:h-80 w-full bg-[#F3F3F0]">
            <img
              src={article.coverUrl}
              alt={article.title}
              className="h-full w-full object-cover"
            />
          </div>
        ) : null}

        <div className="p-6 sm:p-10 space-y-6">
          <div>
            <div className="text-xs text-[#78716C]">
              อ่าน {article.readTimeMinutes} นาที • เผยแพร่ {article.publishedAt}
            </div>
            <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold text-[#1A1A1A] leading-tight">
              {article.title}
            </h1>
            <p className="mt-3 text-sm sm:text-base text-[#57534E] leading-relaxed">
              {article.excerpt}
            </p>
          </div>

          <div className="space-y-6 border-t border-[#F1EDE4] pt-6">
            {article.sections.map((section, idx) => (
              <section key={idx} className="space-y-2">
                <h2 className="text-lg font-bold text-[#1A1A1A]">{section.heading}</h2>
                <p className="text-sm sm:text-base text-[#44403C] leading-relaxed whitespace-pre-line">
                  {section.body}
                </p>
              </section>
            ))}
          </div>

          {article.faqs.length > 0 ? (
            <div className="border-t border-[#F1EDE4] pt-6 space-y-3">
              <h2 className="text-base font-bold text-[#1A1A1A]">คำถามที่พบบ่อย</h2>
              {article.faqs.map((faq, idx) => (
                <details
                  key={idx}
                  className="rounded-xl border border-[#EFECE4] bg-[#FAF8F3] px-4 py-3 text-sm"
                >
                  <summary className="cursor-pointer font-semibold text-[#1A1A1A]">
                    {faq.question}
                  </summary>
                  <p className="mt-2 text-[#57534E]">{faq.answer}</p>
                </details>
              ))}
            </div>
          ) : null}
        </div>
      </article>

      <AdSlot placement="knowledge_bottom" />

      {relatedListings.length > 0 ? (
        <section>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className="text-xl font-bold text-[#1A1A1A]">
              รายการ{relatedEntity?.nameTh ?? "ใกล้เคียง"}ที่เปิดเช่าอยู่ตอนนี้
            </h2>
            {relatedEntity ? (
              <Link
                href={`${vertical.routeBase}/${relatedEntity.slug}`}
                className="text-sm font-semibold text-[#C84B31] hover:underline"
              >
                ดูทั้งหมด →
              </Link>
            ) : null}
          </div>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {relatedListings.map((item) => {
              const seller = sellerMap.get(item.sellerId) ?? pool.sellers[0];
              if (!seller) return null;
              return <ListingCard key={item.id} listing={item} seller={seller} />;
            })}
          </div>
        </section>
      ) : null}
    </div>
  );
}
