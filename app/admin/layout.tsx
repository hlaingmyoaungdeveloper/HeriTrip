import { DashboardShell } from "@/components/dashboard-shell";
import { pageUser } from "@/lib/auth";
import { db } from "@/lib/db";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [user, pendingApplications] = await Promise.all([
    pageUser("/admin/dashboard", "ADMIN"),
    db.shop.count({ where: { status: "PENDING" } }),
  ]);
  return (
    <DashboardShell
      area="admin"
      adminName={user.name}
      pendingApplications={pendingApplications}
    >
      {children}
    </DashboardShell>
  );
}
