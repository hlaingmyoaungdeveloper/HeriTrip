import { PrismaClient } from "@prisma/client";

const globalDb = globalThis as unknown as { haritrip?: PrismaClient };
export const db = globalDb.haritrip ?? new PrismaClient();
if (process.env.NODE_ENV !== "production") globalDb.haritrip = db;
