import { SellerWorkspace } from "@/components/seller-workspace";
import { dateFilter } from "@/components/analytics";
export default async function Seller({
  searchParams,
}: {
  searchParams: Promise<{ since?: string }>;
}) {
  return <SellerWorkspace since={dateFilter((await searchParams).since)} />;
}
