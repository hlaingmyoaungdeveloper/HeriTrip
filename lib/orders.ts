import { createHash } from "node:crypto";
import { OrderStatus, Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "./db";
import { liveProduct } from "./catalog";
import { delivery, identifier } from "./forms";
import { Problem } from "./errors";
import type { Viewer } from "./auth";

const cartInclude = {
  product: {
    include: {
      shop: {
        select: {
          id: true,
          name: true,
          status: true,
          owner: { select: { active: true, role: true } },
        },
      },
    },
  },
} as const;
export function readCart(
  userId: string,
  client: Prisma.TransactionClient = db,
) {
  return client.cartItem.findMany({
    where: { userId },
    include: cartInclude,
    orderBy: { productId: "asc" },
  });
}
export type CartRows = Awaited<ReturnType<typeof readCart>>;
export function cartQuote(rows: CartRows) {
  return createHash("sha256")
    .update(
      JSON.stringify(
        rows.map((r) => [
          r.productId,
          r.quantity,
          r.product.price,
          r.product.shopId,
        ]),
      ),
    )
    .digest("hex");
}
export function available(r: CartRows[number]) {
  return (
    r.product.status === "APPROVED" &&
    r.product.shop.status === "APPROVED" &&
    r.product.shop.owner.active &&
    r.product.shop.owner.role === "SELLER" &&
    r.quantity <= r.product.stock
  );
}
async function transaction<T>(
  work: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await db.$transaction(work, { timeout: 15000 });
    } catch (e) {
      if (
        !(e instanceof Prisma.PrismaClientKnownRequestError) ||
        e.code !== "P2034" ||
        attempt >= 2
      )
        throw e;
    }
  }
}
export async function changeCart(userId: string, body: unknown) {
  const { productId, quantity, mode } = z
    .object({
      productId: identifier,
      quantity: z.coerce.number().int().min(0).max(50),
      mode: z.enum(["add", "set"]).default("set"),
    })
    .parse(body);
  await transaction(async (tx) => {
    const where = { userId_productId: { userId, productId } };
    if (!quantity && mode === "set") {
      await tx.cartItem.deleteMany({ where: { userId, productId } });
      return;
    }
    const p = await tx.product.findFirst({
      where: { id: productId, ...liveProduct },
    });
    if (!p) throw new Problem(409, "This product is no longer available.");
    const previous = await tx.cartItem.findUnique({ where });
    const count = quantity + (mode === "add" ? previous?.quantity || 0 : 0);
    if (count < 1 || count > p.stock || count > 50)
      throw new Problem(
        409,
        "Choose an available quantity, up to 50 per item.",
      );
    await tx.cartItem.upsert({
      where,
      create: { userId, productId, quantity: count },
      update: { quantity: count },
    });
  });
}
export async function changeCartBatch(userId: string, body: unknown) {
  const { items } = z
    .object({
      items: z
        .array(
          z.object({
            productId: identifier,
            quantity: z.number().int().min(1).max(50),
            expectedPrice: z.number().int().positive(),
          }),
        )
        .min(1)
        .max(50),
    })
    .parse(body);
  if (new Set(items.map((item) => item.productId)).size !== items.length)
    throw new Problem(422, "Each product can only appear once.");

  await transaction(async (tx) => {
    for (const item of items) {
      const product = await tx.product.findFirst({
        where: { id: item.productId, ...liveProduct },
      });
      if (!product)
        throw new Problem(409, "A selected product is no longer available.");
      if (product.price !== item.expectedPrice)
        throw new Problem(
          409,
          `${product.name}'s price changed. Review the updated price and try again.`,
        );
      const existing = await tx.cartItem.findUnique({
        where: {
          userId_productId: { userId, productId: item.productId },
        },
      });
      const quantity = (existing?.quantity || 0) + item.quantity;
      if (quantity > product.stock || quantity > 50)
        throw new Problem(
          409,
          `Choose an available quantity for ${product.name}, up to 50 per item.`,
        );
      await tx.cartItem.upsert({
        where: {
          userId_productId: { userId, productId: item.productId },
        },
        create: { userId, productId: item.productId, quantity },
        update: { quantity },
      });
    }
  });
  const count = await db.cartItem.aggregate({
    where: { userId },
    _sum: { quantity: true },
  });
  return count._sum.quantity ?? 0;
}
export async function checkout(userId: string, raw: unknown) {
  const data = delivery.parse(raw);
  return transaction(async (tx) => {
    const prior = await tx.checkout.findUnique({
      where: { userId_key: { userId, key: data.key } },
    });
    if (prior) return prior.id;
    const rows = await readCart(userId, tx);
    if (!rows.length) throw new Problem(409, "Your cart is empty.");
    if (cartQuote(rows) !== data.quote)
      throw new Problem(
        409,
        "Your cart or prices changed. Review the updated total and place your order again.",
      );
    const batch = await tx.checkout.create({ data: { userId, key: data.key } });
    const groups = new Map<string, CartRows>();
    for (const row of rows) {
      if (!available(row))
        throw new Problem(
          409,
          row.product.name + " is no longer available in that quantity.",
        );
      const changed = await tx.product.updateMany({
        where: {
          id: row.productId,
          ...liveProduct,
          price: row.product.price,
          stock: { gte: row.quantity },
        },
        data: { stock: { decrement: row.quantity } },
      });
      if (!changed.count)
        throw new Problem(
          409,
          "Availability or price changed. Review the cart and try again.",
        );
      const group = groups.get(row.product.shopId) ?? [];
      group.push(row);
      groups.set(row.product.shopId, group);
    }
    for (const [shopId, items] of groups) {
      await tx.order.create({
        data: {
          checkoutId: batch.id,
          userId,
          shopId,
          recipient: data.recipient,
          phone: data.phone,
          address: data.address,
          total: items.reduce(
            (sum, r) => sum + r.quantity * r.product.price,
            0,
          ),
          items: {
            create: items.map((r) => ({
              productId: r.productId,
              name: r.product.name,
              price: r.product.price,
              quantity: r.quantity,
            })),
          },
          history: { create: { status: "PENDING" } },
        },
      });
    }
    await tx.cartItem.deleteMany({
      where: { userId, productId: { in: rows.map((r) => r.productId) } },
    });
    return batch.id;
  });
}
export const transitions: Record<OrderStatus, OrderStatus[]> = {
  PENDING: ["CONFIRMED", "CANCELLED"],
  CONFIRMED: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["SHIPPED", "CANCELLED"],
  SHIPPED: ["DELIVERED"],
  DELIVERED: [],
  CANCELLED: [],
};
export async function transition(
  user: Viewer,
  id: string,
  status: OrderStatus,
  asSeller: boolean,
  adminCancellation = false,
) {
  await transaction(async (tx) => {
    const scope = asSeller
      ? { shop: { ownerId: user.id, status: "APPROVED" as const } }
      : adminCancellation && user.role === "ADMIN"
        ? {}
        : { userId: user.id };
    const order = await tx.order.findFirst({
      where: { id, ...scope },
      include: { items: { orderBy: { productId: "asc" } } },
    });
    if (!order) throw new Problem(404, "Order unavailable.");
    if (
      (!asSeller && status !== "CANCELLED") ||
      !transitions[order.status].includes(status)
    )
      throw new Problem(409, "This order cannot move to that status.");
    const updated = await tx.order.updateMany({
      where: { id, status: order.status, ...scope },
      data: { status },
    });
    if (!updated.count)
      throw new Problem(409, "The status changed. Refresh the order.");
    if (status === "CANCELLED")
      for (const item of order.items)
        await tx.product.update({
          where: { id: item.productId },
          data: { stock: { increment: item.quantity } },
        });
    await tx.statusChange.create({ data: { orderId: id, status } });
  });
}
