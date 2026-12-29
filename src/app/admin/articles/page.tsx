import { BookOpen } from "lucide-react";
import { AdminArticlesClient } from "@/components/AdminArticlesClient";

export const dynamic = "force-dynamic";

export default function AdminArticlesPage() {
  return (
    <div className="space-y-5">
      <div className="card-float px-5 py-3.5 sm:px-6 space-y-0.5">
        <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-ink flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-brand shrink-0" />
          จัดการบทความ CMS (/knowledge)
        </h1>
        <p className="text-[13.5px] text-[#666662]">
          เขียน แก้ไข ใส่รูปปก ตั้ง SEO และ FAQ Rich Snippet ได้เองจากหน้าเว็บโดยไม่ต้องแก้โค้ด
        </p>
      </div>
      <AdminArticlesClient />
    </div>
  );
}
