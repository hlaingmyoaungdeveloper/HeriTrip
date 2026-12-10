import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { existsSync } from "node:fs";

const db = new PrismaClient();
async function seed() {
  const databaseUrl = process.env.DATABASE_URL || "";
  if (
    process.env.NODE_ENV === "production" ||
    process.env.ALLOW_DEMO_SEED !== "true" ||
    !databaseUrl.startsWith("postgresql://")
  ) {
    throw Error(
      "Seed requires ALLOW_DEMO_SEED=true and a non-production PostgreSQL database.",
    );
  }
  const password = process.env.DEMO_PASSWORD;
  if (
    !password ||
    password.length < 12 ||
    Buffer.byteLength(password) > 72 ||
    password.startsWith("replace-")
  )
    throw Error("Set a unique DEMO_PASSWORD of 12 to 72 bytes.");
  const digest = await hash(password, 12);
  const people = [
    ["tourist", "Maya", "TOURIST"],
    ["traveler", "Thiri Aung", "TOURIST"],
    ["seller", "Daw Hnin", "SELLER"],
    ["weaver", "Ko Min", "SELLER"],
    ["pending-seller", "Ma Nandar", "SELLER"],
    ["admin", "HeriTrip Editor", "ADMIN"],
  ] as const;
  await db.$transaction(async (tx) => {
    for (const [id, name, role] of people) {
      await tx.user.upsert({
        where: { id: "demo-" + id },
        update: {},
        create: {
          id: "demo-" + id,
          email: id + "@haritrip.test",
          name,
          role,
          hash: digest,
        },
      });
    }
    for (const [id, owner, name, description] of [
      [
        "bagan-studio",
        "seller",
        "Bagan Lacquer Studio",
        "Layered lacquer vessels inspired by the workshops of Old Bagan.",
      ],
      [
        "loom-house",
        "weaver",
        "The Loom House",
        "Handwoven cotton and bamboo goods from the Mandalay region.",
      ],
    ]) {
      await tx.shop.upsert({
        where: { id },
        update: {},
        create: {
          id,
          ownerId: "demo-" + owner,
          region: "Mandalay",
          destination: id === "bagan-studio" ? "Bagan" : null,
          name,
          description,
          contact: owner + "@haritrip.test",
          status: "APPROVED",
          demo: true,
        },
      });
    }
    await tx.shop.upsert({
      where: { id: "sample-pending-shop" },
      update: {},
      create: {
        id: "sample-pending-shop",
        ownerId: "demo-pending-seller",
        name: "Inle Lotus Crafts",
        description:
          "Lotus-fiber accessories and handwoven keepsakes made near Inle Lake.",
        contact: "pending-seller@haritrip.test",
        address: "Nyaungshwe Township",
        region: "Shan",
        destination: "Inle Lake",
        businessCategory: "Textiles",
        status: "PENDING",
        demo: true,
      },
    });
    if (
      !(await tx.applicationEvent.findFirst({
        where: { shopId: "sample-pending-shop", status: "PENDING" },
      }))
    ) {
      await tx.applicationEvent.create({
        data: { shopId: "sample-pending-shop", status: "PENDING" },
      });
    }
    for (const category of [
      ["Lacquerware", "Traditional layered and hand-etched lacquer crafts."],
      ["Textiles", "Handwoven cotton, silk and lotus-fiber goods."],
      ["Basketry", "Bamboo and rattan pieces woven for daily use."],
      ["Woodcraft", "Carved decorative and household objects."],
    ] as const) {
      await tx.category.upsert({
        where: { name: category[0] },
        update: {},
        create: {
          name: category[0],
          description: category[1],
        },
      });
    }
    const heritage = [
      {
        slug: "bagan",
        name: "Bagan",
        region: "Mandalay",
        category: "Ancient city",
        summary:
          "Brick spires rise above the tree line on the plains of the Ayeyarwady.",
        history:
          "Bagan flourished between the eleventh and thirteenth centuries as the capital of a regional empire. Its temples, stupas and monasteries preserve a remarkable record of Buddhist art and architecture.",
        culture:
          "Donations made to gain merit shaped this sacred landscape. Worship continues among the monuments that once received the patronage of kings and ordinary households.",
        source: "https://whc.unesco.org/en/list/1588/",
        latitude: 21.1717,
        longitude: 94.8585,
        alt: "Hot-air balloons above the temple spires of Old Bagan",
        credit: "Chinh Le Duc · CC0",
        file: "Temples_and_hot_air_balloons._(Unsplash).jpg",
      },
      {
        slug: "shwedagon",
        name: "Shwedagon Pagoda",
        region: "Yangon",
        category: "Sacred site",
        summary:
          "A gilded stupa crowns Singuttara Hill above the streets of Yangon.",
        history:
          "Shwedagon has a recorded history reaching back to the fourteenth century. Queen Shin Sawbu’s fifteenth-century donation of gold is remembered in the continuing tradition of gilding the stupa.",
        culture:
          "Devotees visit shrines and devotional halls on the terraced hill. Offerings of gold connect generations of worshippers to a shared Buddhist practice of merit-making.",
        source: "https://whc.unesco.org/en/tentativelists/6367/",
        latitude: 16.7983,
        longitude: 96.1496,
        alt: "Golden stupa and shrines on the Shwedagon Pagoda terrace",
        credit: "mydaydream89 · OpenMyanmar · CC0",
        file: "Shwedagon_Pagoda_in_Yangon.jpg",
      },
      {
        slug: "kuthodaw",
        name: "Kuthodaw Pagoda",
        region: "Mandalay",
        category: "Sacred site",
        summary:
          "Rows of white shrines shelter a Buddhist library carved in stone.",
        history:
          "Under King Mindon, monks and craftspeople recorded the Pali canon on 729 marble slabs. Completed in 1868, the inscriptions stand in individual shrines at the foot of Mandalay Hill.",
        culture:
          "The inscriptions preserve a tradition of reciting and studying Theravada Buddhist scripture. Calling the collection the world’s largest book brings its scale into everyday terms.",
        source:
          "https://media.unesco.org/sites/default/files/webform/mow001/myanmar_kuthodaw.pdf",
        latitude: 22.004,
        longitude: 96.1085,
        alt: "White inscription shrines at Kuthodaw Pagoda in Mandalay",
        credit: "Gerd Eichmann · CC BY-SA 4.0",
        file: "Mandalay-Kuthodaw-52-Stupas-gje.jpg",
      },
    ];
    for (const [i, { file, ...place }] of heritage.entries()) {
      const image = existsSync("public/photos/" + place.slug + ".jpg")
        ? "/photos/" + place.slug + ".jpg"
        : null;
      await tx.destination.upsert({
        where: { id: "heritage-" + i },
        update: {},
        create: {
          ...place,
          id: "heritage-" + i,
          gallery:
            place.slug === "bagan" &&
            existsSync("public/photos/dhammayangyi.jpg")
              ? [
                  {
                    src: "/photos/dhammayangyi.jpg",
                    alt: "Dhammayangyi Temple on the Bagan plain",
                    credit: "Justin Vidamo · CC BY 2.0",
                    creditUrl:
                      "https://commons.wikimedia.org/wiki/File:Dhammayangyi_Temple_at_Bagan,Myanmar.jpg",
                  },
                ]
              : [],
          image,
          creditUrl:
            "https://commons.wikimedia.org/wiki/File:" +
            encodeURIComponent(file),
          status: "PUBLISHED",
        },
      });
    }
    const bagan = await tx.destination.findUnique({
      where: { slug: "bagan" },
      select: { id: true },
    });
    for (const p of [
      {
        id: "lacquer-bowl",
        name: "Bagan lacquerware bowl",
        category: "Lacquerware",
        description:
          "A small lacquer bowl with fine incised lines around a deep red interior.",
        price: 32000,
        stock: 18,
        shopId: "bagan-studio",
      },
      {
        id: "cotton-scarf",
        name: "Handwoven cotton scarf",
        category: "Textiles",
        description:
          "A soft cotton scarf with narrow woven stripes and a hand-finished fringe.",
        price: 26000,
        stock: 12,
        shopId: "loom-house",
      },
      {
        id: "bamboo-basket",
        name: "Handmade bamboo basket",
        category: "Basketry",
        description:
          "Split bamboo strips form a light, shallow basket for everyday storage.",
        price: 18500,
        stock: 9,
        shopId: "loom-house",
      },
      {
        id: "lacquer-tea-tray",
        name: "Etched lacquer tea tray",
        category: "Lacquerware",
        description:
          "A round serving tray finished with traditional floral engraving.",
        price: 48000,
        stock: 4,
        shopId: "bagan-studio",
        status: "APPROVED" as const,
      },
      {
        id: "lotus-table-runner",
        name: "Lotus blend table runner",
        category: "Textiles",
        description:
          "A naturally toned table runner woven from lotus fiber and cotton.",
        price: 56000,
        stock: 6,
        shopId: "loom-house",
        status: "PENDING" as const,
      },
      {
        id: "bamboo-lantern-draft",
        name: "Woven bamboo lantern",
        category: "Basketry",
        description:
          "A lightweight woven shade designed for a warm ambient light.",
        price: 24000,
        stock: 2,
        shopId: "loom-house",
        status: "DRAFT" as const,
      },
    ])
      await tx.product.upsert({
        where: { id: p.id },
        update: {},
        create: {
          ...p,
          originId: p.id === "lacquer-bowl" ? bagan?.id : undefined,
          createdAt: new Date(),
          image: "/crafts/" + p.id + ".jpg",
          status: "status" in p ? p.status : "APPROVED",
        },
      });

    const now = new Date();
    const daysAgo = (days: number) =>
      new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    const products = await tx.product.findMany({
      where: {
        id: { in: ["lacquer-bowl", "cotton-scarf", "bamboo-basket", "lacquer-tea-tray"] },
      },
      select: { id: true, name: true, price: true, stock: true, shopId: true },
    });
    const productById = new Map(products.map((product) => [product.id, product]));
    const lacquerBowl = productById.get("lacquer-bowl");
    const cottonScarf = productById.get("cotton-scarf");
    const bambooBasket = productById.get("bamboo-basket");
    const lacquerTray = productById.get("lacquer-tea-tray");

    for (const product of products) {
      if (!(await tx.inventoryEvent.findFirst({ where: { productId: product.id } }))) {
        await tx.inventoryEvent.create({
          data: {
            productId: product.id,
            previous: product.stock + 5,
            stock: product.stock,
            createdAt: daysAgo(12),
          },
        });
      }
    }

    await tx.favorite.upsert({
      where: {
        userId_destinationId: {
          userId: "demo-tourist",
          destinationId: bagan!.id,
        },
      },
      update: {},
      create: { userId: "demo-tourist", destinationId: bagan!.id },
    });
    if (lacquerBowl) {
      await tx.productFavorite.upsert({
        where: {
          userId_productId: {
            userId: "demo-tourist",
            productId: lacquerBowl.id,
          },
        },
        update: {},
        create: { userId: "demo-tourist", productId: lacquerBowl.id },
      });
      await tx.cartItem.upsert({
        where: {
          userId_productId: {
            userId: "demo-traveler",
            productId: lacquerBowl.id,
          },
        },
        update: {},
        create: {
          userId: "demo-traveler",
          productId: lacquerBowl.id,
          quantity: 1,
        },
      });
    }

    const sampleOrders = [
      {
        id: "demo-order-delivered",
        key: "demo-checkout-delivered",
        userId: "demo-tourist",
        shopId: "bagan-studio",
        status: "DELIVERED" as const,
        createdAt: daysAgo(28),
        items: lacquerBowl && lacquerTray
          ? [
              { product: lacquerBowl, quantity: 1 },
              { product: lacquerTray, quantity: 1 },
            ]
          : [],
        history: ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"] as const,
      },
      {
        id: "demo-order-processing",
        key: "demo-checkout-processing",
        userId: "demo-traveler",
        shopId: "loom-house",
        status: "PROCESSING" as const,
        createdAt: daysAgo(8),
        items: cottonScarf ? [{ product: cottonScarf, quantity: 2 }] : [],
        history: ["PENDING", "CONFIRMED", "PROCESSING"] as const,
      },
      {
        id: "demo-order-pending",
        key: "demo-checkout-pending",
        userId: "demo-tourist",
        shopId: "loom-house",
        status: "PENDING" as const,
        createdAt: daysAgo(2),
        items: bambooBasket ? [{ product: bambooBasket, quantity: 1 }] : [],
        history: ["PENDING"] as const,
      },
    ];

    for (const order of sampleOrders) {
      if (!order.items.length) continue;
      const checkout = await tx.checkout.upsert({
        where: { userId_key: { userId: order.userId, key: order.key } },
        update: {},
        create: { userId: order.userId, key: order.key },
      });
      const total = order.items.reduce(
        (sum, item) => sum + item.product.price * item.quantity,
        0,
      );
      await tx.order.upsert({
        where: { id: order.id },
        update: {},
        create: {
          id: order.id,
          checkoutId: checkout.id,
          userId: order.userId,
          shopId: order.shopId,
          recipient: order.userId === "demo-tourist" ? "Maya" : "Thiri Aung",
          phone: "+95 9 420 000 001",
          address: "Sample delivery address, Yangon",
          total,
          status: order.status,
          createdAt: order.createdAt,
          items: {
            create: order.items.map((item, index) => ({
              id: `${order.id}-item-${index + 1}`,
              productId: item.product.id,
              name: item.product.name,
              price: item.product.price,
              quantity: item.quantity,
            })),
          },
          history: {
            create: order.history.map((status, index) => ({
              status,
              createdAt: new Date(
                order.createdAt.getTime() + index * 24 * 60 * 60 * 1000,
              ),
            })),
          },
        },
      });
    }
  });
  console.log("Demo users, shops, destinations, products and orders ready.");
}
seed()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
