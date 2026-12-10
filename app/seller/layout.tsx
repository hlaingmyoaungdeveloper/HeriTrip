"use client";
import { DashboardShell } from "@/components/dashboard-shell";
import { DemoRoleGuard } from "@/components/demo-dashboard";
export default function Layout({ children }: { children: React.ReactNode }) {
  return <DemoRoleGuard role="SELLER"><DashboardShell area="seller">{children}</DashboardShell></DemoRoleGuard>;
}
