import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, TrendingUp } from "lucide-react";
import { getActiveVertical } from "@/config/verticals";
import { MOCK_LISTINGS, MOCK_SELLERS } from "@/data/mock-listings";
import { formatThb } from "@/lib/format";
import { MarketplaceBrowser } from "@/components/MarketplaceBrowser";

export function generateStaticParams() {
  const vertical = getActiveVertical();
  return vertical.entities.map((e) => ({ slug: e.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const vertical = getActiveVertical();
  const entity = vertical.entities.find((e) => e.slug === slug);
  if (!entity) return {};

  const title = vertical.seo.entityTitleTemplate.replace("{entityName}", entity.nameTh);
  const description = vertical.seo.entityDescriptionTemplate.replace("{entityName}", entity.nameTh);

  return {
    title,
    description,
    alternates: { canonical: `${vertical.routeBase}/${entity.slug}` },
    openGraph: { title, description },
  };
}

export default async function EntityLandingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const vertical = getActiveVertical();
  const entity = vertical.entities.find((e) => e.slug === slug);
  if (!entity) notFound();

  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "หน้าแรก", item: "https://siamxo.com/" },
      { "@type": "ListItem", position: 2, name: `ตลาด${vertical.nameTh}`, item: `https://siamxo.com${vertical.routeBase}` },
      { "@type": "ListItem", position: 3, name: entity.nameTh, item: `https://siamxo.com${vertical.routeBase}/${entity.slug}` },
    ],
  };

  const faqLd =
    entity.faqs.length > 0
      ? {
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: entity.faqs.map((faq) => ({
            "@type": "Question",
            name: faq.question,
            acceptedAnswer: { "@type": "Answer", text: faq.answer },
          })),
        }
      : null;

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-3 pb-8 sm:px-6 sm:pt-4 space-y-4">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd) }} />
      {faqLd ? (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }} />
      ) : null}

      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-sm text-[#666662]">
        <Link href="/" className="hover:text-[#D4472C]">หน้าแรก</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <Link href={vertical.routeBase} className="hover:text-[#D4472C]">ตลาด{vertical.nameTh}</Link>
        <ChevronRight className="h-4 w-4 text-[#A8A8A0]" />
        <span className="font-medium text-[#141413]">{entity.nameTh}</span>
      </nav>

      {/* Entity Hero & Median Price Reference */}
      <div className="flex flex-col gap-4 border-b border-[#E5E5E0] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#141413]">
            {entity.nameTh}
          </h1>
          <p className="mt-1 text-sm text-[#666662] max-w-2xl">{entity.seoSummary}</p>
        </div>
        {entity.medianPriceThb && entity.priceRangeThb ? (
          <div className="shrink-0 rounded-lg border border-[#E5E5E0] bg-[#FAFAFA] px-4 py-3">
            <div className="flex items-center gap-1.5 text-[11.5px] font-medium text-[#666662]">
              <TrendingUp className="h-3.5 w-3.5 text-[#D4472C]" />
              ราคากลางอ้างอิงเบื้องต้น
            </div>
            <div className="mt-0.5 text-lg font-semibold tabular-nums text-[#141413]">
              {formatThb(entity.medianPriceThb)}
            </div>
            <div className="text-[11px] tabular-nums text-[#888882]">
              ช่วงตลาด {formatThb(entity.priceRangeThb[0])} – {formatThb(entity.priceRangeThb[1])}
            </div>
          </div>
        ) : null}
      </div>

      {/* Filtered marketplace */}
      <MarketplaceBrowser
        vertical={vertical}
        listings={MOCK_LISTINGS}
        sellers={MOCK_SELLERS}
        activeEntity={entity}
      />

      {/* Long-form SEO Guide + FAQ at bottom (clean UX, strong Google ranking) */}
      <section className="rounded-3xl border border-[#E9E4DA] bg-white p-6 sm:p-8 space-y-5">
        <h2 className="text-lg font-bold text-[#1A1A1A]">ข้อมูลและคำแนะนำในการเช่าบูชา{entity.nameTh}</h2>
        <div className="space-y-3 text-sm text-[#44403C] leading-relaxed">
          {entity.seoGuideParagraphs.map((p, idx) => (
            <p key={idx}>{p}</p>
          ))}
        </div>

        {entity.faqs.length > 0 ? (
          <div className="border-t border-[#F1EDE4] pt-5 space-y-3">
            <h3 className="text-sm font-bold text-[#1A1A1A]">คำถามที่พบบ่อย (FAQ)</h3>
            {entity.faqs.map((faq, idx) => (
              <details
                key={idx}
                className="rounded-xl border border-[#EFECE4] bg-[#FAF8F3] px-4 py-3 text-sm"
              >
                <summary className="cursor-pointer font-semibold text-[#1A1A1A]">
                  {faq.question}
                </summary>
                <p className="mt-2 text-[#57534E] leading-relaxed">{faq.answer}</p>
              </details>
            ))}
          </div>
        ) : null}
      </section>
    </div>
  );
}
