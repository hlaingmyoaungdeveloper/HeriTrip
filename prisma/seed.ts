import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";
import { existsSync } from "node:fs";

const db = new PrismaClient();
async function seed() {
  const databaseUrl = process.env.DATABASE_URL || "";
  if (
    process.env.NODE_ENV === "production" ||
    !["file:./index.db", "file:./test.db"].includes(databaseUrl)
  ) {
    throw Error(
      "Seed requires an explicit SQLite development or test database path.",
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
    ["seller", "Daw Hnin", "SELLER"],
    ["weaver", "Ko Min", "SELLER"],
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
    ])
      await tx.product.upsert({
        where: { id: p.id },
        update: {},
        create: {
          ...p,
          originId: p.id === "lacquer-bowl" ? bagan?.id : undefined,
          createdAt: new Date(),
          image: "/crafts/" + p.id + ".jpg",
          status: "APPROVED",
        },
      });
  });
  console.log("Demo users, shops, crafts and destinations ready.");
}
seed()
  .catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
