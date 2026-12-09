import { createHash } from "node:crypto";
import { db } from "./db";
import { Problem } from "./errors";

export async function limit(
  scope: string,
  identity: string,
  max: number,
  minutes = 10,
) {
  const period = minutes * 60000;
  const window = Math.floor(Date.now() / period);
  const id = createHash("sha256")
    .update([scope, identity, window].join("|"))
    .digest("hex");
  const expiresAt = new Date((window + 1) * period);
  const bucket = await db.rateBucket.upsert({
    where: { id },
    create: { id, hits: 1, expiresAt },
    update: { hits: { increment: 1 } },
  });
  if (bucket && bucket.hits > max)
    throw new Problem(429, "Too many requests. Please try again later.");
  if (Math.random() < 0.02)
    await db.rateBucket.deleteMany({
      where: { expiresAt: { lt: new Date() } },
    });
}
export function clientKey(headers: Headers) {
  return process.env.TRUST_PROXY === "1"
    ? headers.get("x-real-ip") || "shared"
    : "shared";
}
