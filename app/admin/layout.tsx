"use client";
import { DashboardShell } from "@/components/dashboard-shell";
import { DemoRoleGuard } from "@/components/demo-dashboard";
import { useDemoAuth } from "@/components/demo-auth-provider";
export default function Layout({ children }: { children: React.ReactNode }) {
  const { user } = useDemoAuth();
  return <DemoRoleGuard role="ADMIN"><DashboardShell area="admin" adminName={user?.name}>{children}</DashboardShell></DemoRoleGuard>;
}
