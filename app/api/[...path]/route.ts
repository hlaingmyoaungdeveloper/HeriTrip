import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { compare, hash } from "bcryptjs";
import { OrderStatus } from "@prisma/client";
import { db } from "@/lib/db";
import { requireUser, credentials } from "@/lib/auth";
import { Problem, failure } from "@/lib/errors";
import { clientKey, limit } from "@/lib/rate";
import { apply, adminAction, sellerAction } from "@/lib/manage";
import { changeCart, changeCartBatch, checkout, transition } from "@/lib/orders";
import { guide, translate } from "@/lib/ai";
import { identifier } from "@/lib/forms";
import { completePosSale } from "@/lib/pos";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
) {
  try {
    const origin = req.headers.get("origin");
    if (
      origin &&
      origin !== new URL(process.env.NEXTAUTH_URL || req.url).origin
    )
      throw new Problem(403, "Request origin is not allowed.");
    if (!req.headers.get("content-type")?.startsWith("application/json"))
      throw new Problem(415, "Send JSON data.");
    const reader = req.body?.getReader();
    if (!reader) throw new Problem(400, "Request body required.");
    const chunks: Uint8Array[] = [];
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 32768) {
        await reader.cancel();
        throw new Problem(413, "Request is too large.");
      }
      chunks.push(value);
    }
    let body: unknown;
    try {
      body = JSON.parse(Buffer.concat(chunks).toString());
    } catch {
      throw new Problem(400, "Invalid JSON.");
    }
    const path = (await params).path.join("/"),
      key = clientKey(req.headers);
    switch (path) {
      case "register": {
        await limit(path, key, 12);
        const data = credentials
          .extend({ name: z.string().trim().min(1).max(160) })
          .parse(body);
        const registration = z
          .object({
            confirmPassword: z.string().optional(),
            accountType: z.enum(["tourist", "seller"]).optional(),
          })
          .parse(body);
        if (
          registration.confirmPassword !== undefined &&
          registration.confirmPassword !== data.password
        )
          throw new Problem(422, "Passwords must match.");
        const business =
          registration.accountType === "seller"
            ? z
                .object({
                  region: z.string().trim().max(120).optional(),
                  shopName: z.string().trim().min(1).max(160),
                  phone: z.string().regex(/^[+0-9() -]{6,30}$/),
                  businessCategory: z.string().trim().min(1).max(120),
                  address: z.string().trim().min(1).max(300),
                  description: z.string().trim().min(5).max(4000),
                })
                .parse(body)
            : null;
        await db.user.create({
          data: {
            role: business ? "SELLER" : "TOURIST",
            shop: business
              ? {
                  create: {
                    name: business.shopName,
                    contact: business.phone,
                    region: business.region,
                    address: business.address,
                    businessCategory: business.businessCategory,
                    description: business.description,
                  },
                }
              : undefined,
            name: data.name,
            email: data.email,
            hash: await hash(data.password, 12),
          },
        });
        return NextResponse.json({
          ok: true,
          to:
            registration.accountType === "seller"
              ? "/become-a-seller"
              : undefined,
        });
      }
      case "profile": {
        const u = await requireUser();
        await db.user.update({
          where: { id: u.id },
          data: z
            .object({
              name: z.string().trim().min(1).max(160),
              phone: z.string().trim().max(30).optional().nullable(),
              address: z.string().trim().max(300).optional().nullable(),
              marketingOptIn: z.boolean().optional(),
            })
            .parse(body),
        });
        break;
      }
      case "profile/password": {
        const u = await db.user.findUniqueOrThrow({
          where: { id: (await requireUser()).id },
        });
        const data = z
          .object({
            currentPassword: z
              .string()
              .min(1)
              .max(72)
              .refine((v) => Buffer.byteLength(v) <= 72),
            newPassword: z
              .string()
              .min(10)
              .max(72)
              .refine((v) => Buffer.byteLength(v) <= 72),
            confirmPassword: z.string(),
          })
          .parse(body);
        if (data.newPassword !== data.confirmPassword)
          throw new Problem(422, "New passwords must match.");
        if (!(await compare(data.currentPassword, u.hash)))
          throw new Problem(422, "Current password is incorrect.");
        await db.user.update({
          where: { id: u.id },
          data: {
            hash: await hash(data.newPassword, 12),
            version: { increment: 1 },
          },
        });
        break;
      }
      case "product-favorite": {
        const u = await requireUser(),
          { productId, save } = z
            .object({ productId: identifier, save: z.boolean() })
            .parse(body);
        if (
          save &&
          !(await db.product.count({
            where: { id: productId, status: "APPROVED" },
          }))
        )
          throw new Problem(404, "Product unavailable.");
        if (save) {
          await db.productFavorite.upsert({
            where: { userId_productId: { userId: u.id, productId } },
            create: { userId: u.id, productId },
            update: {},
          });
        } else {
          await db.productFavorite.deleteMany({
            where: { userId: u.id, productId },
          });
        }
        break;
      }
      case "apply":
        await limit(path, key, 20);
        await apply(body);
        break;
      case "favorite": {
        const u = await requireUser(),
          { destinationId, save } = z
            .object({ destinationId: identifier, save: z.boolean() })
            .parse(body);
        if (save) {
          if (
            !(await db.destination.count({
              where: { id: destinationId, status: "PUBLISHED" },
            }))
          )
            throw new Problem(404, "Destination unavailable.");
          await db.favorite.upsert({
            where: { userId_destinationId: { userId: u.id, destinationId } },
            create: { userId: u.id, destinationId },
            update: {},
          });
        } else
          await db.favorite.deleteMany({
            where: { userId: u.id, destinationId },
          });
        break;
      }
      case "cart": {
        const u = await requireUser();
        await changeCart(u.id, body);
        const count = await db.cartItem.aggregate({
          where: { userId: u.id },
          _sum: { quantity: true },
        });
        return NextResponse.json({ ok: true, count: count._sum.quantity ?? 0 });
      }
      case "cart/batch": {
        const count = await changeCartBatch((await requireUser()).id, body);
        return NextResponse.json({ ok: true, count });
      }
      case "checkout": {
        const id = await checkout((await requireUser()).id, body);
        return NextResponse.json({ id, to: "/order-confirmation/" + id });
      }
      case "admin/cancel-order": {
        const u = await requireUser("ADMIN");
        const { id } = z.object({ id: identifier }).parse(body);
        await transition(u, id, "CANCELLED", false, true);
        break;
      }
      case "order/status":
      case "seller/order": {
        const seller = path === "seller/order",
          u = await requireUser(seller ? "SELLER" : undefined);
        const { id, status } = z
          .object({ id: identifier, status: z.nativeEnum(OrderStatus) })
          .parse(body);
        await transition(u, id, status, seller);
        break;
      }
      case "seller/pos": {
        const order = await completePosSale(body);
        return NextResponse.json({
          ok: true,
          id: order.id,
          total: Number(order.total),
          items: order.items,
          createdAt: order.createdAt,
        });
      }
      case "guide/chat":
        await limit(path, key, 30);
        return NextResponse.json(await guide(body));
      case "translate":
        await limit(path, key, 40);
        return NextResponse.json(await translate(body));
      default:
        if (path.startsWith("admin/")) await adminAction(path.slice(6), body);
        else if (path.startsWith("seller/"))
          await sellerAction(path.slice(7), body);
        else throw new Problem(404, "Endpoint unavailable.");
    }
    return NextResponse.json({ ok: true });
  } catch (e) {
    return failure(e);
  }
}
