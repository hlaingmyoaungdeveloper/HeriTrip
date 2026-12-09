export const DEFAULT_MMK_PER_USD = 4200;

export function displayExchangeRate(value?: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_MMK_PER_USD;
}

export function mmkToDisplayUsd(price: number, rate = DEFAULT_MMK_PER_USD): number {
  return price / rate;
}

export function usd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
