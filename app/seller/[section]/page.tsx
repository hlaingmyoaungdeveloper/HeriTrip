import { notFound } from "next/navigation";
import { SellerWorkspace } from "@/components/seller-workspace";
import { dateFilter } from "@/components/analytics";
export default async function SellerPage({
  params,
  searchParams,
}: {
  params: Promise<{ section: string }>;
  searchParams: Promise<{ since?: string; q?: string; availability?: string; searchApplied?: string }>;
}) {
  const { section } = await params;
  if (
    ![
      "dashboard",
      "shop",
      "inventory",
      "products",
      "sales",
      "analytics",
      "pos",
    ].includes(section)
  )
    notFound();
  const q = await searchParams;
  return (
    <SellerWorkspace
      section={section}
      since={dateFilter(q.since)}
      query={typeof q.q === "string" ? q.q.slice(0, 160) : ""}
      stockFilter={q.availability}
      searchApplied={q.searchApplied === "1"}
    />
  );
}
