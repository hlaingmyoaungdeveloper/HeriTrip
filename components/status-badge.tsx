import type { OrderStatus } from "@prisma/client";

export function StatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`status-badge status-${status.toLowerCase()}`}>{status}</span>;
}
