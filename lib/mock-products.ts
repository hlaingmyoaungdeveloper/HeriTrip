import type { Product, Shop } from "@prisma/client";

export type MockSellerProduct = Pick<
  Product,
  | "id"
  | "name"
  | "category"
  | "description"
  | "image"
  | "price"
  | "stock"
  | "status"
> & {
  shop: Pick<Shop, "id" | "name" | "region" | "demo">;
};

const sampleShop = {
  id: "sample-shop",
  name: "Sample Heritage Workshop",
  region: "Mandalay",
  demo: true,
} as const;

export const mockSellerProducts: readonly MockSellerProduct[] = [
  {
    id: "sample-lacquer-tea-box",
    name: "Hand-painted lacquer tea box",
    category: "Lacquerware",
    description: "Traditional layered lacquer with hand-etched floral details.",
    image: "/crafts/lacquer-bowl.jpg",
    price: 38000,
    stock: 14,
    status: "APPROVED",
    shop: sampleShop,
  },
  {
    id: "sample-lotus-scarf",
    name: "Lotus and cotton woven scarf",
    category: "Textiles",
    description: "A lightweight handwoven scarf finished with knotted fringe.",
    image: "/crafts/cotton-scarf.jpg",
    price: 29500,
    stock: 7,
    status: "PENDING",
    shop: sampleShop,
  },
  {
    id: "sample-bamboo-serving-basket",
    name: "Woven bamboo serving basket",
    category: "Basketry",
    description: "Split-bamboo basket woven for serving and everyday storage.",
    image: "/crafts/bamboo-basket.jpg",
    price: 22000,
    stock: 3,
    status: "DRAFT",
    shop: sampleShop,
  },
];
