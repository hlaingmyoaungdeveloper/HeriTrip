"use client";

import { param, type Query } from "@/lib/catalog";
import { SearchBar } from "./search-bar";
import { useLanguage } from "./language-provider";
export function Filters({
  children,
  query,
  action,
  regions,
  categories,
  placeholder,
}: {
  children?: React.ReactNode;
  query: Query;
  action: string;
  regions?: string[];
  categories: string[];
  placeholder: string;
}) {
  const market = action === "/marketplace";
  const showClear = param(query, "searchApplied") === "1";
  const { t } = useLanguage();
  return (
    <SearchBar
      key={JSON.stringify(query)}
      action={action}
      placeholder={placeholder}
      defaultValue={param(query, "q")}
      showClear={showClear}
    >
      {regions && (
        <label>
          {t("search.region")}
          <select name="region" defaultValue={param(query, "region")}>
            <option value="">{t("search.allRegions")}</option>
            {regions.map((r) => (
              <option key={r}>{r}</option>
            ))}
          </select>
        </label>
      )}
      <label>
        {t("search.category")}
        <select name="category" defaultValue={param(query, "category")}>
          <option value="">{t("search.allCategories")}</option>
          {categories.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
      </label>
      {children}
      {market && (
        <label>
          {t("search.sort")}
          <select name="sort" defaultValue={param(query, "sort")}>
            <option value="">{t("search.recommended")}</option>
            <option value="name">Name A–Z</option>
            <option value="reverse">Name Z–A</option>
            <option value="cheap">Price low to high</option>
            <option value="expensive">Price high to low</option>
            <option value="new">Newest</option>
          </select>
        </label>
      )}
    </SearchBar>
  );
}
