import { db } from "./db";
import { Problem } from "./errors";
import {
  destinationFields,
  identifier,
  productFields,
  shopFields,
} from "./forms";
import { z } from "zod";
import { requireUser } from "./auth";

export async function apply(raw: unknown) {
  const user = await requireUser(),
    data = shopFields.parse(raw);
  if (user.role !== "TOURIST" && user.role !== "SELLER")
    throw new Problem(403, "Seller applications are not available to this account.");
  const previous = await db.shop.findUnique({ where: { ownerId: user.id } });
  if (previous) {
    const changed = await db.shop.updateMany({
      where: { id: previous.id, status: "REJECTED" },
      data: { ...data, status: "PENDING", feedback: null },
    });
    if (!changed.count)
      throw new Problem(409, "Your application is already on file.");
  } else await db.shop.create({ data: { ...data, ownerId: user.id } });
}
export async function sellerAction(action: string, raw: unknown) {
  const u = await requireUser("SELLER"),
    shop = await db.shop.findFirst({
      where: { ownerId: u.id, status: "APPROVED" },
    });
  if (!shop) throw new Problem(403, "An approved shop is required.");
  if (action === "stock") {
    const { id, expectedStock, stock } = z
      .object({
        id: identifier,
        expectedStock: z.number().int().nonnegative(),
        stock: productFields.shape.stock,
      })
      .parse(raw);
    const result = await db.product.updateMany({
      where: { id, shopId: shop.id, stock: expectedStock },
      data: { stock },
    });
    if (!result.count)
      throw new Problem(
        409,
        "Stock changed or product unavailable. Refresh the inventory.",
      );
    return;
  }
  if (action === "shop") {
    await db.shop.update({
      where: { id: shop.id },
      data: shopFields.parse(raw),
    });
    return;
  }
  if (action === "delete-product") {
    const { id } = z.object({ id: identifier }).parse(raw);
    const removed = await db.product.deleteMany({
      where: { id, shopId: shop.id, items: { none: {} }, cart: { none: {} } },
    });
    if (!removed.count)
      throw new Problem(
        409,
        "Product unavailable or in a cart or order. Archive the listing to end sales.",
      );
    return;
  }
  if (action !== "product") throw new Problem(404, "Action unavailable.");
  const { id, expectedStock } = z
      .object({
        id: identifier.optional(),
        expectedStock: z.number().int().nonnegative().optional(),
      })
      .parse(raw),
    data = productFields.parse(raw);
  const write = { ...data, image: data.image || null, feedback: null };
  if (!id) {
    await db.product.create({
      data: { ...write, createdAt: new Date(), shopId: shop.id },
    });
    return;
  }
  const changed = await db.product.updateMany({
    where: { id, shopId: shop.id, stock: expectedStock },
    data: write,
  });
  if (!changed.count) {
    if (
      expectedStock !== undefined &&
      (await db.product.count({ where: { id, shopId: shop.id } }))
    )
      throw new Problem(
        409,
        "Stock changed. Refresh this listing before saving.",
      );
    throw new Problem(404, "Product unavailable.");
  }
}
export async function adminAction(action: string, raw: unknown) {
  const admin = await requireUser("ADMIN");
  if (action === "category") {
    const data = z
      .object({
        id: identifier.optional(),
        name: z.string().trim().min(1).max(160),
        description: z.string().trim().max(1000).optional(),
        image: z.string().max(1800).optional(),
      })
      .parse(raw);
    if (data.id) {
      await db.category.update({
        where: { id: data.id },
        data: { name: data.name, description: data.description || "", image: data.image || null },
      });
    } else {
      await db.category.create({
        data: { name: data.name, description: data.description || "", image: data.image || null },
      });
    }
    return;
  }
  if (action === "delete-product") {
    const { id } = z.object({ id: identifier }).parse(raw);
    const removed = await db.product.deleteMany({
      where: { id, items: { none: {} }, cart: { none: {} } },
    });
    if (!removed.count)
      throw new Problem(
        409,
        "Product unavailable or in a cart or order. Archive the listing to end sales.",
      );
    return;
  }
  if (action === "archive-listing" || action === "delete-destination") {
    const { id } = z.object({ id: identifier }).parse(raw);
    if (action === "archive-listing")
      await db.product.update({ where: { id }, data: { status: "ARCHIVED" } });
    else await db.destination.delete({ where: { id } });
    return;
  }
  if (action === "history") {
    const { id, ...content } = z
      .object({
        id: identifier,
        history: z.string().trim().min(5).max(8000),
        culture: z.string().trim().min(5).max(8000),
        source: z.string().url().startsWith("https://").max(2000),
      })
      .parse(raw);
    await db.destination.update({
      where: { id },
      data: { ...content, status: "DRAFT" },
    });
    return;
  }
  if (action === "edit-product") {
    const data = z
      .object({
        id: identifier,
        name: productFields.shape.name,
        description: productFields.shape.description,
        category: productFields.shape.category,
        price: productFields.shape.price,
      })
      .parse(raw);
    const { id, ...fields } = data;
    await db.product.update({ where: { id }, data: fields });
    return;
  }
  if (action === "destination") {
    const { id } = z.object({ id: identifier.optional() }).parse(raw),
      data = destinationFields.parse(raw);
    if (id) await db.destination.update({ where: { id }, data });
    else await db.destination.create({ data });
    return;
  }
  if (action === "account") {
    const { id, active } = z
      .object({ id: identifier, active: z.boolean() })
      .parse(raw);
    if (id === admin.id)
      throw new Problem(409, "You cannot suspend your own account.");
    await db.user.update({
      where: { id },
      data: { active, version: { increment: 1 } },
    });
    return;
  }
  const { id, status, feedback } = z
    .object({
      id: identifier,
      status: z.enum(["APPROVED", "REJECTED"]),
      feedback: z.string().trim().max(2000).default(""),
    })
    .parse(raw);
  if (status === "REJECTED" && !feedback)
    throw new Problem(422, "Add feedback explaining the requested change.");
  if (!["application", "listing", "heritage"].includes(action))
    throw new Problem(404, "Endpoint unavailable.");
  await db.$transaction(async (tx) => {
    let title: string;
    if (action === "application") {
      const changed = await tx.shop.updateMany({
        where: { id, status: "PENDING" },
        data: { status, feedback },
      });
      if (!changed.count)
        throw new Problem(409, "Application already reviewed.");
      const shop = await tx.shop.findUniqueOrThrow({ where: { id } });
      title = shop.name;
      if (status === "APPROVED")
        await tx.user.update({
          where: { id: shop.ownerId },
          data: { role: "SELLER" },
        });
    } else if (action === "listing") {
      const changed = await tx.product.updateMany({
        where: { id, status: "PENDING" },
        data: { status, feedback },
      });
      if (!changed.count) throw new Problem(409, "Listing already reviewed.");
      title = (await tx.product.findUniqueOrThrow({ where: { id } })).name;
    } else {
      const changed = await tx.destination.updateMany({
        where: { id, status: "DRAFT" },
        data: { status: status === "APPROVED" ? "PUBLISHED" : "ARCHIVED" },
      });
      if (!changed.count)
        throw new Problem(409, "This content is no longer in draft review.");
      title = (await tx.destination.findUniqueOrThrow({ where: { id } })).name;
    }
    await tx.moderationDecision.create({
      data: {
        kind: action,
        subjectId: id,
        title,
        status,
        feedback,
        reviewerId: admin.id,
      },
    });
  });
}
