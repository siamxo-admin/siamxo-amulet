import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { fetchPublishedArticles } from "@/lib/supabase/articles";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "คลังความรู้พระเครื่อง & เช็กราคากลาง",
  description:
    "รวมบทความวิธีดูเบื้องต้น ช่วงราคากลาง และเช็กลิสต์เช่าพระออนไลน์ให้ปลอดภัยโดย SiamXO",
  alternates: { canonical: "/knowledge" },
};

export default async function KnowledgeIndexPage() {
  const articles = await fetchPublishedArticles();

  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-12 sm:px-6 space-y-4">
      <div className="card-float px-5 py-3.5 sm:px-6 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <h1 className="text-xl sm:text-2xl font-bold text-[#141413] inline-flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[#D4472C] shrink-0" />
            <span>คลังความรู้พระเครื่อง &amp; คู่มือการเช่าบูชา</span>
          </h1>
          <p className="text-[13.5px] sm:text-[14px] text-[#555550]">
            บทความช่วยนักสะสมมือใหม่และสายตรงเช็กข้อมูลก่อนตัดสินใจเช่าบูชา
          </p>
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {articles.map((article) => (
          <Link
            key={article.slug}
            href={`/knowledge/${article.slug}`}
            className="group rounded-3xl border border-[#E9E4DA] bg-white overflow-hidden transition hover:border-[#C84B31]/50 hover:shadow-sm flex flex-col"
          >
            {article.coverUrl ? (
              <div className="h-44 w-full overflow-hidden bg-[#F3F3F0]">
                <img
                  src={article.coverUrl}
                  alt={article.title}
                  className="h-full w-full object-cover group-hover:scale-105 transition duration-200"
                />
              </div>
            ) : null}
            <div className="p-6 flex-1">
              <div className="text-xs text-[#78716C]">
                อ่าน {article.readTimeMinutes} นาที • เผยแพร่ {article.publishedAt}
              </div>
              <h2 className="mt-2 text-lg font-bold text-[#1A1A1A] leading-snug group-hover:text-[#C84B31] transition">
                {article.title}
              </h2>
              <p className="mt-2 text-sm text-[#57534E] leading-relaxed">
                {article.excerpt}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
