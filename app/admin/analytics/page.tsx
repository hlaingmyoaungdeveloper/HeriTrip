import { pageUser } from "@/lib/auth";
import { Analytics, dateFilter } from "@/components/analytics";
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ since?: string }>;
}) {
  await pageUser("/admin/analytics", "ADMIN");
  return (
    <section className="wrap page">
      <h1>Analytics</h1>
      <Analytics since={dateFilter((await searchParams).since)} />
    </section>
  );
}
