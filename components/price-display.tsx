"use client";

import { mmk } from "@/lib/catalog";
import { displayExchangeRate, mmkToDisplayUsd, usd } from "@/lib/display-price";
import { useCurrency } from "./currency-provider";

export function PriceDisplay({
  price,
  compact = false,
}: {
  price: number;
  compact?: boolean;
}) {
  const { currency } = useCurrency();
  const rate = displayExchangeRate(process.env.NEXT_PUBLIC_MMK_PER_USD);
  const prices = {
    MMK: mmk(price),
    USD: usd(mmkToDisplayUsd(price, rate)),
  } as const;
  const secondary = currency === "MMK" ? "USD" : "MMK";

  return (
    <div className={`price-display${compact ? " is-compact" : ""}`}>
      <span className="price-display-values" aria-live="polite">
        <strong>{prices[currency]}</strong>
        <small>≈ {prices[secondary]}</small>
      </span>
    </div>
  );
}
