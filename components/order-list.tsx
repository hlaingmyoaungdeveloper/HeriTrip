import Link from "next/link";
import type { OrderStatus } from "@prisma/client";
import { Empty } from "./catalog";
import { Money } from "./currency-provider";
import { StatusBadge } from "./status-badge";
export type OrderSummary = {
  id: string;
  status: OrderStatus;
  total: { toString(): string };
  createdAt: Date;
  shop: { name: string };
  user?: { name: string };
  recipient?: string;
  items?: Array<{
    id: string;
    name: string;
    quantity: number;
    price: number | { toString(): string };
  }>;
};
export const summarySelect = {
  id: true,
  status: true,
  total: true,
  createdAt: true,
  shop: { select: { name: true } },
  items: {
    select: {
      id: true,
      name: true,
      quantity: true,
      price: true,
    },
  },
} as const;
export function OrderList({
  rows,
  base = "/orders",
}: {
  rows: OrderSummary[];
  base?: string;
}) {
  if (!rows.length) return <Empty>No orders to show.</Empty>;
  return (
    <div className="stack">
      {rows.map((o) => (
        <Link
          key={o.id}
          className="panel row spread"
          href={base + "/" + o.id}
          prefetch={false}
        >
          <div>
            <h3>{o.shop.name}</h3>
            <small>
              Order {o.id.slice(-8).toUpperCase()} ·{" "}
              {o.createdAt.toISOString().slice(0, 10)}
            </small>
          </div>
          <b><Money amount={o.total} /></b>
          <StatusBadge status={o.status} />
        </Link>
      ))}
    </div>
  );
}
