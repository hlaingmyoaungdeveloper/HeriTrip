export type ModeratorChartDatum = [label: string, value: number];

export type ModeratorDashboardChartData = {
  monthlyOrders: ModeratorChartDatum[];
  orderStatuses: ModeratorChartDatum[];
};

export function moderatorDashboardMockData(
  now = new Date(),
): ModeratorDashboardChartData {
  const volumes = [18, 24, 21, 32, 38, 46];
  const monthlyOrders = volumes.map((value, index) => {
    const month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1),
    );
    return [month.toISOString().slice(0, 7), value] as ModeratorChartDatum;
  });
  return {
    monthlyOrders,
    orderStatuses: [
      ["PENDING", 8],
      ["PROCESSING", 12],
      ["SHIPPED", 9],
      ["DELIVERED", 34],
    ],
  };
}
