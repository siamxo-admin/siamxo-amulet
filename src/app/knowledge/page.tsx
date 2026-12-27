import type { Metadata } from "next";
import Link from "next/link";
import { BookOpen } from "lucide-react";
import { MOCK_KNOWLEDGE_ARTICLES } from "@/data/mock-knowledge";

export const metadata: Metadata = {
  title: "คลังความรู้พระเครื่อง & เช็กราคากลาง",
  description: "รวมบทความวิธีดูเบื้องต้น ช่วงราคากลาง และเช็กลิสต์เช่าพระออนไลน์ให้ปลอดภัยโดย SiamXO",
  alternates: { canonical: "/knowledge" },
};

export default function KnowledgeIndexPage() {
  return (
    <div className="mx-auto max-w-[1320px] px-4 pt-4 pb-12 sm:px-6 sm:pt-5 space-y-6">
      <div className="border-b border-[#E5E5E0] pb-4">
        <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-[#D4472C]">
          <BookOpen className="h-4 w-4" />
          SiamXO Knowledge Hub
        </span>
        <h1 className="mt-1 text-2xl sm:text-[28px] font-bold text-[#141413]">
          คลังความรู้พระเครื่อง & คู่มือการเช่าบูชา
        </h1>
        <p className="mt-1 text-[15px] text-[#4B4B47]">
          บทความคุณภาพเพื่อช่วยให้นักสะสมมือใหม่และสายตรงเช็กข้อมูลก่อนตัดสินใจเช่าบูชา
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {MOCK_KNOWLEDGE_ARTICLES.map((article) => (
          <Link
            key={article.slug}
            href={`/knowledge/${article.slug}`}
            className="group rounded-3xl border border-[#E9E4DA] bg-white p-6 transition hover:border-[#C84B31]/50 hover:shadow-sm"
          >
            <div className="text-xs text-[#78716C]">
              อ่าน {article.readTimeMinutes} นาที • เผยแพร่ {article.publishedAt}
            </div>
            <h2 className="mt-2 text-lg font-bold text-[#1A1A1A] leading-snug group-hover:text-[#C84B31] transition">
              {article.title}
            </h2>
            <p className="mt-2 text-sm text-[#57534E] leading-relaxed">{article.excerpt}</p>
          </Link>
        ))}
      </div>
    </div>
  );
}
