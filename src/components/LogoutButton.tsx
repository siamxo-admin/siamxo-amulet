"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={handleLogout}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#DCDCD6] bg-white px-3 text-[13px] font-medium text-[#555550] hover:bg-[#F7F7F5] hover:text-[#141413] transition cursor-pointer"
    >
      <LogOut className="h-3.5 w-3.5" />
      ออกจากระบบ
    </button>
  );
}
