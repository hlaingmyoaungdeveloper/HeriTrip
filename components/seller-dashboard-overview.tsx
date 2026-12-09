import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Text } from "./language-provider";
import type { TranslationKey } from "@/lib/i18n";

export type SellerDashboardMetric = {
  label: string;
  labelKey: TranslationKey;
  value: ReactNode;
  href: string;
  icon: LucideIcon;
};

export function SellerDashboardOverview({
  shopName,
  metrics,
}: {
  shopName: string;
  metrics: SellerDashboardMetric[];
}) {
  return (
    <>
      <div className="dashboard-header seller-dashboard-header">
        <div>
          <span className="eyebrow"><Text id="seller.workspace" /></span>
          <h1><Text id="seller.overview" /></h1>
          <p><Text id="seller.track" /> <span className="sr-only">{shopName}</span></p>
        </div>
        <span className="dashboard-date">
          {new Date().toLocaleDateString("en-MM", {
            year: "numeric",
            month: "short",
            day: "numeric",
          })}
        </span>
      </div>
      <div className="grid cards dashboard-stats seller-stat-cards">
        {metrics.map(({ label, labelKey, value, href, icon: Icon }) => (
          <Link className="panel seller-stat" href={href} key={label}>
            <span className="stat-icon">
              <Icon size={18} aria-hidden="true" />
            </span>
            <span className="seller-stat-label"><Text id={labelKey} /></span>
            <strong>{value}</strong>
          </Link>
        ))}
      </div>
    </>
  );
}
