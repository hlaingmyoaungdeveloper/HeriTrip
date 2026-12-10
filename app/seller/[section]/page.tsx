import { DemoSellerDashboard } from "@/components/demo-dashboard";
export default async function SellerSection({ params }: { params: Promise<{ section: string }> }) { return <DemoSellerDashboard section={(await params).section} />; }
