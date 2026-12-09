import { DashboardShell } from "@/components/dashboard-shell";
import { pageUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { redirect } from "next/navigation";
export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await pageUser("/seller/dashboard", "SELLER");
  const approvedShop = await db.shop.findFirst({
    where: { ownerId: user.id, status: "APPROVED" },
    select: { id: true },
  });
  if (!approvedShop) redirect("/become-a-seller");
  return <DashboardShell area="seller">{children}</DashboardShell>;
}
