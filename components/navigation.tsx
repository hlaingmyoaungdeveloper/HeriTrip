"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { Menu, X, ShoppingBag, UserRound, Bookmark } from "lucide-react";
import { useEffect, useState } from "react";
import type { Role } from "@prisma/client";
import { Brand } from "./brand";
const links = [
  ["/", "Home"],
  ["/explore", "Explore"],
  ["/marketplace", "Marketplace"],
  ["/guide", "AI Guide"],
  ["/translation", "Translation"],
];
export function Navigation({
  name,
  role,
  initialCartCount = 0,
}: {
  name?: string;
  role?: Role;
  initialCartCount?: number;
}) {
  const path = usePathname(),
    [open, setOpen] = useState(false),
    [cartCount, setCartCount] = useState(initialCartCount);
  useEffect(() => {
    function change(event: Event) {
      const detail = (event as CustomEvent<{ amount?: number; count?: number }>).detail;
      setCartCount((count) =>
        typeof detail?.count === "number"
          ? detail.count
          : count + (detail?.amount ?? 0),
      );
    }
    window.addEventListener("cart-count-change", change);
    return () => window.removeEventListener("cart-count-change", change);
  }, []);
  useEffect(() => setCartCount(initialCartCount), [initialCartCount]);
  if (
    (role === "SELLER" && path.startsWith("/seller")) ||
    (role === "ADMIN" && path.startsWith("/admin"))
  ) {
    return null;
  }
  return (
    <header className="mast">
      <div className="wrap mast-inner">
        <Brand />
        <nav aria-label="Main navigation" className={open ? "nav open" : "nav"}>
          {links.map(([href, label]) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              aria-current={
                (href === "/" ? path === "/" : path.startsWith(href))
                  ? "page"
                  : undefined
              }
            >
              {label}
            </Link>
          ))}
          {role === "TOURIST" && (
            <Link
              href="/orders"
              onClick={() => setOpen(false)}
              aria-current={path.startsWith("/orders") ? "page" : undefined}
            >
              My Orders
            </Link>
          )}
        </nav>
        <div className="account-tools">
          <Link
            href="/saved"
            className="icon-link saved-nav"
            aria-label="Saved places"
          >
            <Bookmark size={19} />
          </Link>
          <Link
            href="/cart"
            className="icon-link"
            aria-label={`Shopping cart${cartCount ? `, ${cartCount} ${cartCount === 1 ? "item" : "items"}` : ""}`}
          >
            <ShoppingBag size={19} />
            {cartCount > 0 && (
              <span className="cart-count" aria-hidden="true">
                {cartCount}
              </span>
            )}
          </Link>
          <Link
            href={name ? "/profile" : "/sign-in"}
            className="button compact"
          >
            <UserRound size={15} />
            {name ? "Profile" : "Sign in"}
          </Link>
          <button
            type="button"
            className="mobile-menu icon-link"
            onClick={() => setOpen(!open)}
            aria-label={open ? "Close navigation" : "Open navigation"}
            aria-expanded={open}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  );
}
