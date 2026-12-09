import { DashboardShell } from "@/components/dashboard-shell";
import { pageUser } from "@/lib/auth";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await pageUser("/admin/dashboard", "ADMIN");
  return <DashboardShell area="admin">{children}</DashboardShell>;
}
