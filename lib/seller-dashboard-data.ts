export type SellerChartDatum = [label: string, value: number];

export type SellerDashboardChartData = {
  sales: SellerChartDatum[];
  orderVolume: SellerChartDatum[];
  products: SellerChartDatum[];
};

export function sellerDashboardMockData(
  now = new Date(),
): SellerDashboardChartData {
  const salesValues = [420000, 510000, 475000, 640000, 720000, 835000];
  const orderValues = [12, 15, 14, 19, 22, 27];
  const months = salesValues.map((_, index) => {
    const month = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5 + index, 1),
    );
    return month.toISOString().slice(0, 7);
  });
  return {
    sales: months.map((month, index) => [month, salesValues[index]]),
    orderVolume: months.map((month, index) => [month, orderValues[index]]),
    products: [
      ["Handwoven cotton scarf", 18],
      ["Bagan lacquerware bowl", 14],
      ["Handmade bamboo basket", 11],
    ],
  };
}
