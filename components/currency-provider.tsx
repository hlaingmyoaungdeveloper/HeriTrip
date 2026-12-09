"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { displayExchangeRate, mmkToDisplayUsd, usd } from "@/lib/display-price";
import { mmk } from "@/lib/catalog";

export type Currency = "MMK" | "USD";

const STORAGE_KEY = "heritrip-currency";
const COOKIE_NAME = "heritrip-currency";

type CurrencyContextValue = {
  currency: Currency;
  setCurrency: (currency: Currency) => void;
  format: (amountInMmk: number) => string;
};

const CurrencyContext = createContext<CurrencyContextValue | null>(null);

export function CurrencyProvider({
  initialCurrency,
  children,
}: {
  initialCurrency: Currency;
  children: React.ReactNode;
}) {
  const [currency, setCurrency] = useState<Currency>(initialCurrency);
  const rate = displayExchangeRate(process.env.NEXT_PUBLIC_MMK_PER_USD);

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored === "MMK" || stored === "USD") setCurrency(stored);
  }, []);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, currency);
    document.cookie = `${COOKIE_NAME}=${currency}; path=/; max-age=31536000; samesite=lax`;
  }, [currency]);

  const value = useMemo(
    () => ({
      currency,
      setCurrency,
      format: (amountInMmk: number) =>
        currency === "MMK" ? mmk(amountInMmk) : usd(mmkToDisplayUsd(amountInMmk, rate)),
    }),
    [currency, rate],
  );

  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

export function useCurrency() {
  const context = useContext(CurrencyContext);
  if (!context) throw new Error("useCurrency must be used inside CurrencyProvider.");
  return context;
}

export function CurrencySwitcher({ compact = false }: { compact?: boolean }) {
  const { currency, setCurrency } = useCurrency();
  return (
    <div
      className={`language-switcher currency-switcher${compact ? " is-compact" : ""}`}
      role="group"
      aria-label="Currency"
    >
      <button type="button" aria-pressed={currency === "MMK"} onClick={() => setCurrency("MMK")}>MMK</button>
      <span aria-hidden="true">|</span>
      <button type="button" aria-pressed={currency === "USD"} onClick={() => setCurrency("USD")}>USD</button>
    </div>
  );
}

export function Money({ amount }: { amount: number | string | { toString(): string } }) {
  const { format } = useCurrency();
  return <>{format(Number(amount))}</>;
}

export function MoneyTitle({
  amount,
  prefix = "",
}: {
  amount: number | string | { toString(): string };
  prefix?: string;
}) {
  const { format } = useCurrency();
  return <title>{prefix + format(Number(amount))}</title>;
}

export function MoneyCompact({ amount }: { amount: number }) {
  const { currency } = useCurrency();
  const rate = displayExchangeRate(process.env.NEXT_PUBLIC_MMK_PER_USD);
  const value = currency === "MMK" ? amount : mmkToDisplayUsd(amount, rate);
  return <>{new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(value)}</>;
}

export function CurrencyCode() {
  return <>{useCurrency().currency}</>;
}
