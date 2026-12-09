import { randomUUID } from "node:crypto";
import { z } from "zod";
import { db } from "./db";
import { requireUser } from "./auth";
import { identifier } from "./forms";
import { Problem } from "./errors";

export async function completePosSale(raw: unknown) {
  const seller = await requireUser("SELLER");
  const shop = await db.shop.findFirst({
    where: { ownerId: seller.id, status: "APPROVED" },
  });
  if (!shop) throw new Problem(403, "An approved shop is required.");

  const data = z
    .object({
      key: z.string().trim().min(1).max(160).optional(),
      paymentMethod: z.literal("CASH"),
      items: z
        .array(
          z.object({
            productId: identifier,
            quantity: z.number().int().min(1).max(50),
          }),
        )
        .min(1)
        .max(50),
    })
    .parse(raw);
  if (new Set(data.items.map((item) => item.productId)).size !== data.items.length)
    throw new Problem(422, "Each product can only appear once.");

  const key = data.key || randomUUID();
  return db.$transaction(async (tx) => {
    const existing = await tx.checkout.findUnique({
      where: { userId_key: { userId: seller.id, key } },
      include: { orders: { include: { items: true } } },
    });
    if (existing) {
      const posOrder = existing.orders.find((order) => order.shopId === shop.id);
      if (posOrder) return posOrder;
    }

    let total = 0;
    const saleItems: Array<{ productId: string; name: string; price: number; quantity: number }> = [];
    for (const item of data.items) {
      const product = await tx.product.findFirst({
        where: { id: item.productId, shopId: shop.id, status: "APPROVED" },
      });
      if (!product)
        throw new Problem(409, "A selected product is unavailable.");
      if (product.stock < item.quantity)
        throw new Problem(
          409,
          `${product.name} has only ${product.stock} units available.`,
        );
      const changed = await tx.product.updateMany({
        where: { id: product.id, shopId: shop.id, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (!changed.count)
        throw new Problem(409, "Stock changed. Review the sale and try again.");
      await tx.inventoryEvent.create({
        data: {
          productId: product.id,
          previous: product.stock,
          stock: product.stock - item.quantity,
        },
      });
      total += product.price * item.quantity;
      saleItems.push({
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: item.quantity,
      });
    }

    const checkout = await tx.checkout.upsert({
      where: { userId_key: { userId: seller.id, key } },
      create: { userId: seller.id, key },
      update: {},
    });
    return tx.order.create({
      data: {
        checkoutId: checkout.id,
        userId: seller.id,
        shopId: shop.id,
        recipient: "Walk-in customer",
        phone: "",
        address: "Point of sale",
        total,
        status: "DELIVERED",
        items: { create: saleItems },
        history: { create: { status: "DELIVERED" } },
      },
      include: { items: true, shop: true },
    });
  });
}
