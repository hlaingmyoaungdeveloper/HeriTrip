"use client";

import { Search, X } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

export function SearchBar({
  action,
  name = "q",
  label = "Search",
  placeholder,
  defaultValue = "",
  showClear = false,
  clearParams,
  children,
}: {
  action: string;
  name?: string;
  label?: string;
  placeholder: string;
  defaultValue?: string;
  showClear?: boolean;
  clearParams?: Record<string, string>;
  children?: React.ReactNode;
}) {
  const router = useRouter();
  const clearVisible = showClear;
  const [value, setValue] = useState(defaultValue);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const params = new URLSearchParams();
    for (const [key, entry] of form.entries()) {
      const text = String(entry);
      if (text) params.set(key, text);
    }
    params.set("searchApplied", "1");
    router.push(action + "?" + params.toString());
  }

  const params = new URLSearchParams(clearParams);
  const clearHref = action + (params.size ? "?" + params.toString() : "");

  return (
    <form className="filters search-bar" onSubmit={submit}>
      <label>
        {label}
        <span className="search-input">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            name={name}
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder={placeholder}
          />
        </span>
      </label>
      {children}
      <button type="submit" className="button">
        <Search size={16} />
        Search
      </button>
      {clearVisible && (
        <Link className="clear-search" href={clearHref}>
          <X size={16} />
          Clear
        </Link>
      )}
    </form>
  );
}
