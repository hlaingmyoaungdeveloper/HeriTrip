import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import { translate, complete } from "../lib/ai";
import { transitions } from "../lib/orders";
import { destinationFields, productFields } from "../lib/forms";
const originalKey = process.env.AI_API_KEY;
afterEach(() => {
  if (originalKey === undefined) delete process.env.AI_API_KEY;
  else process.env.AI_API_KEY = originalKey;
});
test("demo phrases translate in both directions", async () => {
  delete process.env.AI_API_KEY;
  const result = await translate({ from: "en", to: "my", text: "Thank you!" });
  assert.deepEqual(result, { text: "ကျေးဇူးတင်ပါတယ်", demo: true });
  assert.equal(
    (await translate({ from: "my", to: "en", text: result.text })).text,
    "Thank you",
  );
  await assert.rejects(
    translate({ from: "en", to: "my", text: "an unsupported phrase" }),
    /unavailable/,
  );
  await assert.rejects(
    translate({ from: "en", to: "en", text: "Hello" }),
    /different languages/,
  );
  await assert.rejects(
    translate({ from: "en", to: "my", text: "a".repeat(1001) }),
  );
});
test("provider failure returns a safe service error", async (t) => {
  t.mock.method(
    globalThis,
    "fetch",
    async () => new Response("private upstream detail", { status: 503 }),
  );
  await assert.rejects(
    complete("Translate", "Hello"),
    (e: Error & { status?: number }) =>
      e.status === 503 &&
      e.message.includes("unavailable") &&
      !e.message.includes("private"),
  );
});
test("provider response is validated", async (t) => {
  t.mock.method(globalThis, "fetch", async () =>
    Response.json({ choices: [] }),
  );
  await assert.rejects(complete("Translate", "Hello"), /unavailable/);
});
test("cancellation eligibility ends at shipment", () => {
  assert.deepEqual(transitions.SHIPPED, ["DELIVERED"]);
  assert.deepEqual(transitions.CANCELLED, []);
  assert.deepEqual(transitions.DELIVERED, []);
  for (const state of ["PENDING", "CONFIRMED", "PROCESSING"] as const)
    assert.ok(transitions[state].includes("CANCELLED"));
});
test("whole MMK prices and credited photos are enforced", () => {
  const product = {
    name: "Basket",
    category: "Basketry",
    price: 1.5,
    stock: 1,
    description: "Woven bamboo",
    status: "PENDING",
  };
  assert.equal(productFields.safeParse(product).success, false);
  assert.equal(
    productFields.safeParse({ ...product, price: 1000 }).success,
    true,
  );
  assert.equal(
    productFields.safeParse({ ...product, price: 1000, status: "APPROVED" })
      .success,
    false,
  );
  const place = {
    name: "Bagan",
    slug: "bagan",
    region: "Mandalay",
    category: "Ancient city",
    summary: "Temple fields",
    history: "Recorded history",
    culture: "Living heritage",
    source: "https://whc.unesco.org/en/list/1588/",
    image: "https://example.com/photo.jpg",
    status: "DRAFT",
  };
  assert.equal(destinationFields.safeParse(place).success, false);
  assert.equal(
    destinationFields.safeParse({
      ...place,
      alt: "Temple",
      credit: "Author · CC0",
      creditUrl: "https://example.com/license",
    }).success,
    true,
  );
});
