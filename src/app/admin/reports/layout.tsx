import { redirect } from "next/navigation";
import { getCurrentSession } from "@/lib/auth/session";
import { isAdminSession } from "@/lib/auth/admin";

export default async function AdminReportsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login?next=/admin/reports");
  }
  if (!isAdminSession(session)) {
    redirect("/dashboard");
  }
  return <>{children}</>;
}
