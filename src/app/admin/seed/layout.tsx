import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { isAdminSession } from "@/lib/auth/admin";

export default async function AdminSeedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/admin/seed");
  }
  if (!isAdminSession(session)) {
    redirect("/dashboard");
  }
  return <>{children}</>;
}
