import { Chart } from "./analytics";
import type { ModeratorDashboardChartData } from "@/lib/moderator-dashboard-data";

export function ModeratorDashboardCharts({
  data,
  sample = false,
}: {
  data: ModeratorDashboardChartData;
  sample?: boolean;
}) {
  return (
    <section className="moderator-insights" aria-labelledby="moderator-insights-title">
      <div className="section-head">
        <div>
          <span className="eyebrow">Platform activity</span>
          <h2 id="moderator-insights-title">Operational insights</h2>
        </div>
        {sample && <span className="admin-sample-badge">Sample data</span>}
      </div>
      <div className="grid two moderator-chart-grid">
        <Chart
          title="Monthly order volume"
          values={new Map(data.monthlyOrders)}
          kind="line"
        />
        <Chart
          title="Order status overview"
          values={new Map(data.orderStatuses)}
          kind="donut"
        />
      </div>
    </section>
  );
}
