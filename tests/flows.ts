import "dotenv/config";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { existsSync } from "node:fs";
import { mkdir, rm, unlink } from "node:fs/promises";
import path from "node:path";
import {
  chromium,
  expect,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { db } from "../lib/db";

const base =
  process.env.TEST_BASE_URL ||
  process.env.NEXTAUTH_URL ||
  "http://localhost:3000";
if (
  process.env.NODE_ENV === "production" ||
  !process.env.TEST_DATABASE_URL ||
  process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL ||
  !process.env.DATABASE_URL.startsWith("postgresql://") ||
  !["127.0.0.1", "localhost"].includes(new URL(base).hostname)
)
  throw Error("Use a local HeriTrip demo or test instance.");
const tag = randomUUID().slice(0, 8),
  password = "Travel-" + randomUUID();
const verificationDir = path.join(".local", "verification", "flow-" + tag);
const email = (label: string) => "flow-" + tag + "-" + label + "@haritrip.test";
const emails = ["buyer", "applicant", "second", "seller-ui"].map(email);
const itemName = "Lacquerware bowl " + tag,
  secondName = "Woven scarf " + tag,
  placeSlug = "test-place-" + tag;
const productNames = [itemName, secondName];
const localBrowser = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
].find((p) => p && existsSync(p));
const log = (message: string) => console.log("PASS", message);
async function api(
  ctx: BrowserContext,
  endpoint: string,
  data: unknown,
  status = 200,
) {
  const r = await ctx.request.post(base + "/api/" + endpoint, { data });
  const result = await r.json();
  assert.equal(r.status(), status, endpoint + " " + JSON.stringify(result));
  return result;
}
async function login(ctx: BrowserContext, user: string, pass: string) {
  const csrf = await (await ctx.request.get(base + "/api/auth/csrf")).json();
  const res = await ctx.request.post(base + "/api/auth/callback/credentials", {
    form: {
      csrfToken: csrf.csrfToken,
      email: user,
      password: pass,
      json: "true",
      callbackUrl: base + "/profile",
    },
  });
  assert.equal(res.status(), 200);
  const session = await (
    await ctx.request.get(base + "/api/auth/session")
  ).json();
  assert.equal(session.user?.email, user);
}
async function formLogin(
  page: Page,
  route: string,
  user: string,
  pass: string,
  landing = "/tourist",
) {
  await page.goto(base + route);
  if (route === "/register")
    await page.getByLabel("Your name").fill("Heritage Visitor");
  await page.getByLabel("Email address", { exact: true }).fill(user);
  await page.locator('input[name="password"]').fill(pass);
  if (route === "/register")
    await page.getByLabel("Confirm password").fill(pass);
  await page
    .getByRole("button", {
      name: route === "/register" ? "Create account" : "Sign in",
      exact: true,
    })
    .click();
  try {
    await page.waitForURL(base + landing);
  } catch {
    const alert = await page.locator('[role="alert"]').allTextContents();
    throw Error(
      `Expected auth redirect to ${landing}, got ${page.url()}${alert.length ? ` (${alert.join("; ")})` : ""}`,
    );
  }
}
async function add(ctx: BrowserContext, id: string, quantity = 1) {
  await api(ctx, "cart", { productId: id, quantity, mode: "set" });
}
async function run() {
  const browser = await chromium.launch({
    executablePath: localBrowser || undefined,
    args: [
      "--disable-gpu",
      "--renderer-process-limit=2",
      "--js-flags=--max-old-space-size=96",
    ],
    headless: true,
  });
  const context = () =>
    browser.newContext({
      baseURL: base,
      viewport: { width: 1440, height: 1000 },
    });
  const [buyer, admin, seller, weaver, second] = await Promise.all([
    context(),
    context(),
    context(),
    context(),
    context(),
  ]);
  const page = await buyer.newPage();
  page.setDefaultTimeout(20000);
  let upload = "",
    destinationImage = "";
  try {
    const demo = process.env.DEMO_PASSWORD;
    assert.ok(demo);
    await formLogin(page, "/register", emails[0], password);
    await page.goto(base + "/profile");
    await page.getByRole("button", { name: "Logout" }).click();
    await page.getByRole("dialog", { name: "Confirm logout" }).getByRole(
      "button",
      { name: "Confirm logout" },
    ).click();
    await page.waitForURL(base + "/");
    await formLogin(page, "/sign-in", emails[0], password);
    const sellerSignup = await second.newPage();
    await sellerSignup.goto(base + "/register");
    await sellerSignup.getByLabel("Account type").selectOption("seller");
    await sellerSignup.getByLabel("Owner name").fill("Flow seller");
    await sellerSignup.getByLabel("Email address", { exact: true }).fill(emails[3]);
    await sellerSignup.locator('input[name="password"]').fill(password);
    await sellerSignup.getByLabel("Confirm password").fill(password);
    await sellerSignup.getByLabel("Region").fill("Mandalay");
    await sellerSignup.getByLabel("Phone").fill("0991234567");
    await sellerSignup.getByLabel("Shop name").fill("UI Applicant " + tag);
    await sellerSignup
      .getByLabel("Business category")
      .fill("Handwoven textiles");
    await sellerSignup.getByLabel("Business location").fill("Mandalay");
    await sellerSignup.getByLabel("Shop description").fill("Test workshop");
    await sellerSignup.getByRole("button", { name: "Create account" }).click();
    await sellerSignup.waitForURL(base + "/become-a-seller");
    const uiApplicant = await db.user.findUniqueOrThrow({
      where: { email: emails[3] },
      include: { shop: true },
    });
    assert.equal(uiApplicant.role, "SELLER");
    assert.equal(uiApplicant.shop?.status, "PENDING");
    await sellerSignup.close();
    await page.goto(base + "/explore");
    await page.getByRole("searchbox").fill("Bagan");
    await page.getByRole("button", { name: "Search" }).click();
    await page
      .getByRole("link")
      .filter({
        has: page.getByRole("heading", { name: "Bagan", exact: true }),
      })
      .click();
    await page.getByRole("button", { name: "Save place" }).click();
    await expect(
      page.getByRole("button", { name: "Remove from saved" }),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Remove from saved" }),
    ).toBeVisible();
    await page.getByRole("link", { name: "View map", exact: true }).click();
    const frame = page.locator("iframe");
    const bagan = await db.destination.findUniqueOrThrow({
      where: { slug: "bagan" },
    });
    await expect(frame).toHaveAttribute("title", "Interactive map of Bagan");
    assert.equal(
      new URL((await frame.getAttribute("src"))!).searchParams.get("marker"),
      bagan.latitude + "," + bagan.longitude,
    );
    await page.goto(base + "/saved");
    await expect(page.getByRole("heading", { name: "Bagan" })).toBeVisible();
    log("registration, sign-in, search, destination and persistent favorite");
    await mkdir(verificationDir, { recursive: true });
    const adminView = await admin.newPage(),
      sellerView = await weaver.newPage();
    await formLogin(
      adminView,
      "/sign-in",
      "admin@haritrip.test",
      demo,
      "/admin/dashboard",
    );
    await formLogin(
      sellerView,
      "/sign-in",
      "weaver@haritrip.test",
      demo,
      "/seller/dashboard",
    );
    await expect(
      adminView.getByRole("heading", { name: "Platform overview" }),
    ).toBeVisible();
    await expect(
      sellerView.getByRole("heading", { name: "Shop performance" }),
    ).toBeVisible();
    await expect(
      sellerView.getByRole("img", { name: "Monthly delivered sales" }),
    ).toBeVisible();
    await expect(
      sellerView.getByRole("img", { name: "Orders by status" }),
    ).toBeVisible();
    await expect(
      adminView.getByRole("heading", { name: "Recent Orders" }),
    ).toBeVisible();
    await expect(
      adminView.getByRole("heading", { name: "Recent Registrations" }),
    ).toBeVisible();
    await expect(adminView.locator(".admin-global-search")).toHaveCount(0);
    await expect(
      adminView.getByRole("heading", { name: "Platform analytics" }),
    ).toHaveCount(0);
    await expect(
      adminView.getByText(/Sales show delivered order value/),
    ).toHaveCount(0);
    await adminView.goto(base + "/admin/analytics");
    await expect(
      adminView.getByRole("heading", { name: "Recent orders" }),
    ).toHaveCount(0);
    await expect(
      adminView.getByRole("img", { name: "Monthly delivered sales" }),
    ).toBeVisible();
    await adminView.goto(base + "/admin/applications");
    await expect(adminView.locator(".admin-global-search")).toHaveCount(0);
    await expect(
      adminView.getByRole("heading", { name: "Seller applications" }),
    ).toBeVisible();
    await adminView.goto(base + "/admin/accounts?view=tourists");
    await expect(
      adminView.locator(".admin-data-table thead").getByText("No."),
    ).toBeVisible();
    await expect(
      adminView
        .locator(".admin-data-table tbody tr")
        .first()
        .locator("td")
        .first(),
    ).toHaveText("1");
    await expect(
      adminView.locator(".admin-pagination-controls"),
    ).not.toContainText("0");
    await adminView.goto(base + "/admin/dashboard");
    await adminView.screenshot({
      path: path.join(verificationDir, "admin-dashboard.png"),
    });
    await sellerView.screenshot({
      path: path.join(verificationDir, "seller-dashboard.png"),
    });
    for (const [viewer, url] of [
      [page, "/admin/dashboard"],
      [page, "/seller/dashboard"],
      [sellerView, "/admin/dashboard"],
    ] as const) {
      await viewer.goto(base + url);
      await expect(viewer).toHaveURL(base + "/profile");
    }
    const anonymous = await context();
    await api(anonymous, "admin/edit-product", {}, 401);
    await api(anonymous, "seller/stock", {}, 401);
    await anonymous.close();
    await adminView.goto(
      base + "/admin/accounts?view=tourists&q=" + encodeURIComponent(emails[0]),
    );
    await adminView.getByRole("link", { name: "Heritage Visitor" }).click();
    await expect(
      adminView.getByRole("heading", { name: "Purchase history" }),
    ).toBeVisible();

    for (const [ctx, account] of [
      [seller, emails[1]],
      [second, emails[2]],
    ] as const) {
      const registration = await api(ctx, "register", {
        name: "Flow visitor",
        email: account,
        password,
        role: "ADMIN",
        ...(ctx === second
          ? {
              accountType: "seller",
              shopName: "Pending " + tag,
              phone: "0991234567",
              address: "Mandalay",
              description: "Handmade textiles",
              businessCategory: "Textiles",
            }
          : {}),
      });
      if (ctx === second)
        assert.equal(registration.to, "/become-a-seller");
      await login(ctx, account, password);
    }
    await api(
      seller,
      "admin/account",
      { id: "demo-admin", active: false },
      403,
    );
    const pending = await db.user.findUniqueOrThrow({
      where: { email: emails[2] },
      include: { shop: true },
    });
    assert.equal(pending.role, "SELLER");
    assert.equal(pending.shop?.status, "PENDING");
    await api(admin, "admin/application", {
      id: pending.shop!.id,
      status: "REJECTED",
      feedback: "Please add workshop details.",
    });
    assert.deepEqual(
      (
        await db.applicationEvent.findMany({
          where: { shopId: pending.shop!.id },
          orderBy: { id: "asc" },
        })
      ).map((e) => e.status),
      ["PENDING", "REJECTED"],
    );
    await api(seller, "apply", {
      name: "Test workshop " + tag,
      contact: emails[1],
      description: "Handmade test workshop.",
    });
    const applicant = await db.user.findUniqueOrThrow({
      where: { email: emails[1] },
      include: { shop: true },
    });
    assert.equal(applicant.role, "TOURIST");
    await api(admin, "admin/application", {
      id: applicant.shop!.id,
      status: "APPROVED",
    });
    const product = {
      originId: bagan.id,
      name: itemName,
      description: "An integration fixture for lacquerware.",
      category: "Lacquerware",
      price: 31000,
      stock: 6,
      status: "PENDING",
    };
    const bytes = await import("node:fs/promises").then((fs) =>
      fs.readFile("public/photos/kuthodaw.jpg"),
    );
    const adminUpload = await admin.request.post(base + "/api/upload", {
      data: bytes,
      headers: { "Content-Type": "image/jpeg" },
    });
    assert.equal(adminUpload.status(), 200);
    destinationImage = (await adminUpload.json()).url;
    const imageResponse = await seller.request.post(base + "/api/upload", {
      data: bytes,
      headers: { "Content-Type": "image/jpeg" },
    });
    assert.equal(imageResponse.status(), 200);
    upload = (await imageResponse.json()).url;
    assert.match(upload, /^\/api\/images\//);
    assert.equal((await buyer.request.get(base + upload)).status(), 200);
    await api(seller, "seller/product", { ...product, image: upload });
    await api(weaver, "seller/product", {
      ...product,
      name: secondName,
      category: "Textiles",
      price: 16000,
      stock: 4,
    });
    const p = await db.product.findFirstOrThrow({ where: { name: itemName } }),
      p2 = await db.product.findFirstOrThrow({ where: { name: secondName } });
    assert.equal(
      (await buyer.request.get(base + "/marketplace/" + p.id)).status(),
      404,
    );
    await api(admin, "admin/listing", {
      id: p.id,
      status: "REJECTED",
      feedback: "Please describe the finish.",
    });
    const dashboard = await seller.newPage();
    const otherShopBefore = await db.shop.findUniqueOrThrow({
      where: { id: p2.shopId },
    });
    await api(seller, "seller/shop", {
      id: p2.shopId,
      logo: upload,
      image: upload,
      name: applicant.shop!.name,
      contact: emails[1],
      description: "Handmade test workshop.",
      region: bagan.region,
      latitude: bagan.latitude,
      longitude: bagan.longitude,
    });
    assert.deepEqual(
      await db.shop.findUniqueOrThrow({ where: { id: p2.shopId } }),
      otherShopBefore,
    );
    assert.equal(
      (await db.shop.findUniqueOrThrow({ where: { id: p.shopId } })).logo,
      upload,
    );
    await dashboard.goto(base + "/shops/" + applicant.shop!.id);
    await dashboard.getByRole("link", { name: "View map" }).click();
    await expect(dashboard.locator("iframe")).toHaveAttribute(
      "title",
      "Interactive map of " + applicant.shop!.name,
    );
    await dashboard.goto(base + "/seller");
    await expect(
      dashboard.getByRole("heading", { name: "Daily delivered sales" }),
    ).toBeVisible();
    await api(
      seller,
      "seller/product",
      { ...product, id: p.id, expectedStock: 7 },
      409,
    );
    await api(
      seller,
      "seller/stock",
      { id: p2.id, expectedStock: 4, stock: 99 },
      409,
    );
    await api(seller, "seller/stock", { id: p.id, expectedStock: 6, stock: 7 });
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { id: p.id } })).stock,
      7,
    );
    await api(admin, "admin/edit-product", {
      ...product,
      id: p.id,
      description: "Admin revised listing",
    });
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { id: p.id } })).description,
      "Admin revised listing",
    );
    const draftName = "Draft " + tag;
    productNames.push(draftName);
    await api(seller, "seller/product", {
      ...product,
      name: draftName,
      status: "DRAFT",
    });
    const draft = await db.product.findFirstOrThrow({
      where: { name: draftName },
    });
    await api(seller, "seller/delete-product", { id: draft.id });
    assert.equal(await db.product.count({ where: { id: draft.id } }), 0);
    await expect(
      dashboard.getByText(/Please describe the finish/),
    ).toBeVisible();
    await api(seller, "seller/product", {
      ...product,
      id: p.id,
      image: upload,
      description: "A polished lacquerware finish.",
    });
    for (const id of [p.id, p2.id])
      await api(admin, "admin/listing", { id, status: "APPROVED" });
    const posKey = randomUUID();
    const posSale = await api(weaver, "seller/pos", {
      key: posKey,
      paymentMethod: "CASH",
      items: [{ productId: p2.id, quantity: 1 }],
    });
    const posRetry = await api(weaver, "seller/pos", {
      key: posKey,
      paymentMethod: "CASH",
      items: [{ productId: p2.id, quantity: 1 }],
    });
    assert.equal(posRetry.id, posSale.id);
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { id: p2.id } })).stock,
      3,
    );
    await api(seller, "seller/product", { ...product, id: p2.id }, 404);
    log(
      "seller approval, image upload, rejection feedback, listing approval and product ownership",
    );
    await page.goto(base + "/marketplace");
    await page.locator('select[name="seller"]').selectOption(p.shopId);
    await page.locator('select[name="destination"]').selectOption(bagan.id);
    await page.locator('select[name="region"]').selectOption(bagan.region);
    await page.getByLabel("Availability").selectOption("yes");
    await page.locator('select[name="sort"]').selectOption("cheap");
    await page.getByRole("button", { name: "Search" }).click();
    await expect(page).toHaveURL(/\/marketplace\?.*searchApplied=1/);
    await expect(page.getByRole("heading", { name: itemName })).toBeVisible();
    await expect(page.getByRole("heading", { name: secondName })).toHaveCount(
      0,
    );
    await page.getByRole("link", { name: "Clear", exact: true }).click();
    await expect(page).toHaveURL(base + "/marketplace");
    await expect(page.locator('select[name="seller"]')).toHaveValue("");
    await page.getByRole("searchbox").fill(itemName);
    await page.getByRole("button", { name: "Search" }).click();
    await page
      .locator(".product-card")
      .filter({ hasText: itemName })
      .getByRole("link", { name: itemName, exact: true })
      .click();
    await expect(page).toHaveURL(base + "/marketplace/" + p.id);
    await expect(page.getByRole("complementary")).toHaveCount(0);
    await page.getByRole("button", { name: "Add to cart" }).click();
    await expect(page.getByRole("complementary")).toContainText(itemName);
    await expect(
      page.getByRole("link", { name: "Shopping cart, 1 item" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Keep cart" }).click();
    await page.getByRole("link", { name: "Shopping cart" }).click();
    await expect(page.getByRole("heading", { name: "Shopping cart" })).toBeVisible();
    await expect(page.getByText(itemName, { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Remove", exact: true }).click();
    await expect(page.getByText("Your cart is empty")).toBeVisible();
    await page.getByRole("link", { name: "Marketplace", exact: true }).click();
    await page.getByRole("searchbox").fill(itemName);
    await page.getByRole("button", { name: "Search" }).click();
    await page
      .locator(".product-card")
      .filter({ hasText: itemName })
      .getByRole("link", { name: itemName, exact: true })
      .click();
    await expect(page).toHaveURL(base + "/marketplace/" + p.id);
    await page.getByRole("button", { name: "Add to cart" }).click();
    await page.getByRole("button", { name: "Increase quantity" }).click();
    await page.getByRole("link", { name: "Marketplace", exact: true }).click();
    await page
      .locator(".product-card")
      .filter({ hasText: secondName })
      .getByRole("button", { name: "Add to cart" })
      .click();
    const pendingPanel = page.getByRole("complementary");
    await expect(pendingPanel).toContainText(itemName);
    await expect(pendingPanel).toContainText(secondName);
    await expect(pendingPanel.locator(".drawer-product")).toHaveCount(2);
    await expect(
      page.getByRole("link", { name: "Shopping cart, 3 items" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Confirm & checkout" }).click();
    await page.waitForURL(base + "/checkout");
    await expect(page.getByText(itemName, { exact: true })).toBeVisible();
    await expect(page.getByText(secondName, { exact: true })).toBeVisible();
    await expect(page.getByText("78,000 MMK", { exact: true }).first()).toBeVisible();
    await page.getByRole("link", { name: "Marketplace", exact: true }).click();
    const secondCard = page.locator(".product-card").filter({ hasText: secondName });
    await secondCard.getByRole("button", { name: "Add to cart" }).click();
    await secondCard.getByRole("button", { name: "Add to cart" }).click();
    const drawer = page.getByRole("complementary");
    await expect(drawer.locator(".drawer-product")).toHaveCount(2);
    await expect(drawer).toContainText("5 items");
    const secondDrawerProduct = drawer
      .locator(".drawer-product")
      .filter({ hasText: secondName });
    await secondDrawerProduct
      .getByRole("button", { name: "Decrease quantity" })
      .click();
    await secondDrawerProduct
      .getByRole("button", { name: "Decrease quantity" })
      .click();
    await expect(drawer).toContainText("3 items");
    await page.getByRole("button", { name: "Keep cart" }).click();
    await page.getByRole("link", { name: "Shopping cart" }).click();
    await expect(
      page.getByText("78,000 MMK", { exact: true }).first(),
    ).toBeVisible();
    await page.getByRole("link", { name: "Proceed to checkout" }).click();
    await page.getByLabel("Contact number").fill("0990000000");
    await page
      .getByLabel("Delivery address")
      .fill("Demo delivery address, Mandalay");
    await page.getByRole("button", { name: "Place order" }).click();
    await page.waitForURL("**/order-confirmation/**");
    await expect(page.locator(".cart-count")).toHaveCount(0);
    await expect(
      page.getByText("62,000 MMK", { exact: true }).first(),
    ).toBeVisible();
    await expect(
      page.getByText("16,000 MMK", { exact: true }).first(),
    ).toBeVisible();
    const buyerUser = await db.user.findUniqueOrThrow({
        where: { email: emails[0] },
      }),
      orders = await db.order.findMany({ where: { userId: buyerUser.id } });
    assert.equal(orders.length, 2);
    const order = orders.find((o) => o.shopId === p.shopId)!,
      other = orders.find((o) => o.shopId !== p.shopId)!;
    await api(admin, "admin/delete-product", { id: p.id }, 409);
    assert.ok(await db.product.findUnique({ where: { id: p.id } }));
    await api(
      seller,
      "seller/order",
      { id: other.id, status: "CONFIRMED" },
      404,
    );
    assert.equal(
      (await seller.request.get(base + "/seller/orders/" + other.id)).status(),
      404,
    );
    await dashboard.goto(base + "/seller/orders/" + order.id);
    await dashboard.getByLabel("Next status").selectOption("CONFIRMED");
    await dashboard.getByRole("button", { name: "Update status" }).click();
    await expect(dashboard.getByLabel("Next status")).toHaveValue("PROCESSING");
    await dashboard.close();
    await page.goto(base + "/orders/" + order.id);
    await expect(
      page.getByText("CONFIRMED", { exact: true }).first(),
    ).toBeVisible();
    await api(buyer, "order/status", { id: order.id, status: "SHIPPED" }, 409);
    await api(
      seller,
      "seller/order",
      { id: order.id, status: "DELIVERED" },
      409,
    );
    log(
      "two-shop checkout, MMK totals, order snapshots, status history and seller order isolation",
    );
    const stockBeforeCancel = (
      await db.product.findUniqueOrThrow({ where: { id: p2.id } })
    ).stock;
    await api(admin, "admin/cancel-order", { id: other.id });
    await api(admin, "admin/cancel-order", { id: other.id }, 409);
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { id: p2.id } })).stock,
      stockBeforeCancel + 1,
    );
    const { cartQuote, readCart } = await import("../lib/orders");
    const quote = async (uid: string) => ({
      recipient: "Test shopper",
      phone: "0990000000",
      address: "Demo delivery address",
      key: randomUUID(),
      quote: cartQuote(await readCart(uid)),
    });
    await add(buyer, p.id);
    const stale = await quote(buyerUser.id);
    await page.goto(base + "/checkout");
    await page.getByLabel("Contact number").fill("0990000000");
    await page.getByLabel("Delivery address").fill("Demo delivery address");
    await db.product.update({ where: { id: p.id }, data: { price: 32000 } });
    await page.getByRole("button", { name: "Place order" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "Review the updated total",
    );
    await expect(page.locator(".total")).toContainText("32,000 MMK");
    await api(buyer, "checkout", stale, 409);
    assert.equal(
      await db.cartItem.count({ where: { userId: buyerUser.id } }),
      1,
    );
    const fresh = await quote(buyerUser.id);
    const duplicate = await Promise.all([
      api(buyer, "checkout", fresh),
      api(buyer, "checkout", fresh),
    ]);
    assert.equal(duplicate[0].id, duplicate[1].id);
    const retryOrder = await db.order.findFirstOrThrow({
      where: { checkoutId: duplicate[0].id },
      include: { items: true },
    });
    assert.equal(retryOrder.items[0].price, 32000);
    const before = (await db.product.findUniqueOrThrow({ where: { id: p.id } }))
      .stock;
    const cancels = await Promise.all(
      [1, 2].map(() =>
        buyer.request.post(base + "/api/order/status", {
          data: { id: retryOrder.id, status: "CANCELLED" },
        }),
      ),
    );
    assert.deepEqual(cancels.map((r) => r.status()).sort(), [200, 409]);
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { id: p.id } })).stock,
      before + 1,
    );
    await db.product.update({ where: { id: p.id }, data: { stock: 1 } });
    await Promise.all([add(buyer, p.id), add(second, p.id)]);
    const secondUser = await db.user.findUniqueOrThrow({
      where: { email: emails[2] },
    });
    const [firstData, secondData] = await Promise.all([
      quote(buyerUser.id),
      quote(secondUser.id),
    ]);
    const race = await Promise.all([
      buyer.request.post(base + "/api/checkout", { data: firstData }),
      second.request.post(base + "/api/checkout", { data: secondData }),
    ]);
    assert.deepEqual(race.map((r) => r.status()).sort(), [200, 409]);
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { id: p.id } })).stock,
      0,
    );
    log(
      "fresh quotes, duplicate checkout, concurrent last item and exactly-once stock restoration",
    );
    const d = {
      name: "Test heritage " + tag,
      slug: placeSlug,
      region: "Mandalay",
      category: "Ancient city",
      summary: "Test summary.",
      history: "Test history.",
      culture: "Test culture.",
      source: "https://whc.unesco.org/en/list/1588/",
      status: "DRAFT",
    };
    const photo = await db.destination.findUniqueOrThrow({
      where: { slug: "kuthodaw" },
    });
    await api(admin, "admin/destination", {
      ...d,
      image: destinationImage,
      credit: photo.credit,
      creditUrl: photo.creditUrl,
      alt: photo.alt,
    });
    const place = await db.destination.findUniqueOrThrow({
      where: { slug: placeSlug },
    });
    assert.equal(
      (await buyer.request.get(base + "/explore/" + placeSlug)).status(),
      404,
    );
    await api(admin, "admin/destination", {
      ...d,
      id: place.id,
      status: "PUBLISHED",
    });
    assert.equal(
      (await buyer.request.get(base + "/explore/" + placeSlug)).status(),
      200,
    );
    await api(admin, "admin/destination", {
      ...d,
      id: place.id,
      status: "ARCHIVED",
    });
    assert.equal(
      (await buyer.request.get(base + "/explore/" + placeSlug)).status(),
      404,
    );
    await api(admin, "admin/account", { id: applicant.id, active: false });
    await api(seller, "seller/product", product, 401);
    await api(admin, "admin/account", { id: applicant.id, active: true });
    await api(seller, "seller/product", product, 401);
    await api(admin, "admin/history", {
      id: place.id,
      history: "Revised local history.",
      culture: d.culture,
      source: d.source,
    });
    await api(admin, "admin/heritage", {
      id: place.id,
      status: "REJECTED",
      feedback: "Please revise the source.",
    });
    await api(admin, "admin/history", {
      id: place.id,
      history: "Verified local history.",
      culture: d.culture,
      source: d.source,
    });
    await api(admin, "admin/heritage", { id: place.id, status: "APPROVED" });
    assert.equal(
      (await db.destination.findUniqueOrThrow({ where: { id: place.id } }))
        .status,
      "PUBLISHED",
    );
    await api(admin, "admin/delete-destination", { id: place.id });
    const ap = await admin.newPage();
    await ap.goto(base + "/admin");
    await expect(
      ap.getByRole("heading", { name: "Recent Orders" }),
    ).toBeVisible();
    await expect(
      ap.getByRole("heading", { name: "Recent Registrations" }),
    ).toBeVisible();
    assert.ok(
      await db.inventoryEvent.count({ where: { productId: p.id, stock: 0 } }),
    );
    await ap.goto(
      base + "/admin/orders?shop=" + p.shopId + "&status=CONFIRMED",
    );
    await expect(
      ap.getByText("Order " + order.id.slice(-8).toUpperCase(), {
        exact: false,
      }),
    ).toBeVisible();
    await expect(
      ap.locator(".admin-data-table thead").getByText("No."),
    ).toBeVisible();
    await expect(
      ap
        .locator(".admin-data-table tbody tr")
        .first()
        .locator("td")
        .first(),
    ).toHaveText("1");
    const orderCardsHref = await ap
      .getByRole("link", { name: "Card View" })
      .getAttribute("href");
    assert.ok(orderCardsHref);
    const orderCardsUrl = new URL(orderCardsHref, base);
    assert.equal(orderCardsUrl.searchParams.get("shop"), p.shopId);
    assert.equal(orderCardsUrl.searchParams.get("status"), "CONFIRMED");
    await ap.goto(
      base +
        "/admin/listings?view=cards&q=" +
        encodeURIComponent(itemName) +
        "&status=APPROVED&sort=name",
    );
    await expect(ap.locator(".admin-product-card")).toHaveCount(1);
    await expect(ap.getByRole("heading", { name: itemName })).toBeVisible();
    await expect(
      ap.getByRole("link", { name: "Card View" }),
    ).toHaveText("Card View");
    const tableViewHref = await ap
      .getByRole("link", { name: "Table View" })
      .getAttribute("href");
    assert.ok(tableViewHref);
    const tableViewUrl = new URL(tableViewHref, base);
    assert.equal(tableViewUrl.searchParams.get("q"), itemName);
    assert.equal(tableViewUrl.searchParams.get("status"), "APPROVED");
    assert.equal(tableViewUrl.searchParams.get("sort"), "name");
    await ap.goto(tableViewHref);
    await expect(
      ap.locator(".admin-data-table tbody tr").first().locator("td").first(),
    ).toHaveText("1");
    await login(seller, emails[1], password);
    for (const status of ["PROCESSING", "SHIPPED", "DELIVERED"])
      await api(seller, "seller/order", { id: order.id, status });
    const sellerSalesPage = await seller.newPage();
    await sellerSalesPage.goto(base + "/seller/sales");
    await expect(
      sellerSalesPage.getByRole("link", { name: order.id.slice(-8) }),
    ).toBeVisible();
    await sellerView.goto(base + "/seller/sales");
    await expect(
      sellerView.getByRole("link", { name: order.id.slice(-8) }),
    ).toHaveCount(0);
    await sellerSalesPage.goto(
      base + "/seller/inventory?q=" + encodeURIComponent(itemName),
    );
    await sellerSalesPage.getByLabel("Units available").fill("9");
    await sellerSalesPage.getByRole("button", { name: "Update stock" }).click();
    await expect(sellerSalesPage.getByRole("status")).toContainText("Saved");
    assert.equal(
      (await db.product.findUniqueOrThrow({ where: { id: p.id } })).stock,
      9,
    );
    await sellerSalesPage.goto(base + "/seller/dashboard");
    await expect(
      sellerSalesPage.getByRole("heading", { name: "Shop performance" }),
    ).toBeVisible();
    await sellerSalesPage.screenshot({
      path: ".local/verification/seller-dashboard.png",
    });
    await ap.goto(base + "/admin/dashboard");
    await expect(ap.getByRole("heading", { name: "Recent Orders" })).toBeVisible();
    await expect(
      ap.getByRole("heading", { name: "Recent Registrations" }),
    ).toBeVisible();
    await ap.screenshot({ path: ".local/verification/admin-dashboard.png" });
    for (const v of [sellerSalesPage, ap]) {
      await v.setViewportSize({ width: 390, height: 844 });
      await v.reload();
      assert.ok(
        await v.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
        "Dashboard overflows on mobile",
      );
    }
    log(
      "admin publishing, suspension, session revocation, order cancellation, stock editing, delivered sales and seller isolation",
    );
    await page.goto(base + "/guide");
    await page
      .getByRole("button", { name: "What is the history of Bagan?" })
      .click();
    await expect(page.getByText(/Bagan flourished/)).toBeVisible();
    await page.reload();
    await expect(page.getByText(/Bagan flourished/)).toBeVisible();
    await page.getByLabel("Your question").fill("Unknown question");
    await page.getByRole("button", { name: "Ask guide" }).click();
    await expect(page.getByRole("main").getByRole("alert")).toContainText(
      "unavailable",
    );
    await page.goto(base + "/translation");
    await page.getByRole("button", { name: "Thank you", exact: true }).click();
    await page.getByRole("button", { name: "Translate", exact: true }).click();
    await expect(
      page.getByText("ကျေးဇူးတင်ပါတယ်", { exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Swap languages" }).click();
    await page.getByRole("button", { name: "Translate", exact: true }).click();
    await expect(page.locator(".bubble p")).toHaveText("Thank you");
    log(
      "guide session history, unavailable demo questions and bidirectional Burmese translation",
    );
    await mkdir(verificationDir, { recursive: true });
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      for (const route of [
        "/",
        "/explore",
        "/marketplace",
        "/cart",
        "/guide",
        "/translation",
        "/profile",
        "/sign-in",
        "/register",
      ]) {
        await page.goto(base + route);
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
          route + " overflows at " + width,
        );
      }
      for (const [dashboard, route] of [
        [adminView, "/admin/dashboard"],
        [sellerView, "/seller/dashboard"],
      ] as const) {
        await dashboard.setViewportSize({ width, height: 900 });
        await dashboard.goto(base + route);
        await dashboard
          .getByRole("heading", {
            name:
              route === "/admin/dashboard"
                ? "Platform overview"
                : "Shop performance",
          })
          .waitFor();
        assert.equal(
          await dashboard.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
          true,
          route + " overflows at " + width,
        );
        await expect(dashboard.locator(".mast")).toHaveCount(0);
        await expect(dashboard.locator(".work-area aside")).toBeVisible();
        if (route === "/admin/dashboard") {
          const columns = await dashboard
            .locator(".dashboard-stats")
            .evaluate((element) =>
              getComputedStyle(element).gridTemplateColumns.split(" ").length,
            );
          assert.equal(columns, width === 1440 ? 4 : 2);
          const ordersPanel = await dashboard
            .locator(".admin-activity-panel")
            .nth(0)
            .boundingBox();
          const registrationsPanel = await dashboard
            .locator(".admin-activity-panel")
            .nth(1)
            .boundingBox();
          assert.ok(ordersPanel && registrationsPanel);
          assert.equal(
            width === 390
              ? registrationsPanel.y > ordersPanel.y
              : Math.abs(registrationsPanel.y - ordersPanel.y) < 1 &&
                ordersPanel.x < registrationsPanel.x,
            true,
            "Recent activity panels have the expected responsive order",
          );
        }
      }
      await page.goto(base + "/");
      await page.keyboard.press("Tab");
      await expect(
        page.getByRole("link", { name: "Skip to content" }),
      ).toBeFocused();
      if (width === 390) {
        await page.getByLabel("Open navigation").click();
        await expect(
          page.getByRole("navigation", { name: "Main navigation" }),
        ).toBeVisible();
        await page.getByLabel("Close navigation").click();
      }
      await page.screenshot({
        path: path.join(verificationDir, "home-" + width + ".png"),
      });
    }
    await page.goto(base + "/explore?q=unmatched-" + tag);
    await expect(
      page.getByText("No destinations match your search.", { exact: false }),
    ).toBeVisible();
    await page.goto(base + "/register");
    await page
      .getByRole("button", { name: "Create account", exact: true })
      .click();
    assert.equal((await page.locator("input:invalid").count()) > 0, true);
    log(
      "desktop/mobile core pages, keyboard navigation, empty results and form validation",
    );
  } finally {
    await browser.close();
    const users = await db.user.findMany({
        where: { email: { in: emails } },
        select: { id: true },
      }),
      ids = users.map((u) => u.id);
    const products = await db.product.findMany({
        where: { name: { in: productNames } },
        select: { id: true },
      }),
      pids = products.map((p) => p.id);
    await db.$transaction(async (tx) => {
      const posItems = await tx.orderItem.findMany({
          where: { productId: { in: pids } },
          select: { orderId: true },
        }),
        posOrderIds = posItems.map((item) => item.orderId),
        posCheckouts = await tx.order.findMany({
          where: { id: { in: posOrderIds } },
          select: { checkoutId: true },
        });
      const orders = await tx.order.findMany({
          where: { userId: { in: ids } },
          select: { id: true },
        }),
        owned = {
          orderId: {
            in: [...orders.map((o) => o.id), ...posOrderIds],
          },
        };
      const fixtureShops = await tx.shop.findMany({
        where: { ownerId: { in: ids } },
        select: { id: true },
      });
      await tx.moderationDecision.deleteMany({
        where: {
          OR: [
            { subjectId: { in: [...pids, ...fixtureShops.map((s) => s.id)] } },
            { kind: "heritage", title: "Test heritage " + tag },
          ],
        },
      });
      await tx.statusChange.deleteMany({ where: owned });
      await tx.orderItem.deleteMany({ where: owned });
      await tx.order.deleteMany({
        where: {
          OR: [
            { userId: { in: ids } },
            { id: { in: posOrderIds } },
          ],
        },
      });
      await tx.checkout.deleteMany({
        where: {
          OR: [
            { userId: { in: ids } },
            { id: { in: posCheckouts.map((order) => order.checkoutId) } },
          ],
        },
      });
      await tx.cartItem.deleteMany({ where: { userId: { in: ids } } });
      await tx.favorite.deleteMany({ where: { userId: { in: ids } } });
      await tx.product.deleteMany({ where: { id: { in: pids } } });
      await tx.shop.deleteMany({ where: { ownerId: { in: ids } } });
      await tx.user.deleteMany({ where: { id: { in: ids } } });
      await tx.destination.deleteMany({ where: { slug: placeSlug } });
    });
    for (const file of [upload, destinationImage])
      if (/^\/api\/images\/[a-f0-9-]{36}\.webp$/.test(file))
        await unlink(
          path.join(
            process.env.UPLOAD_DIR || ".local/uploads",
            path.basename(file),
          ),
        ).catch(() => {});
    await rm(verificationDir, { recursive: true, force: true });
  }
}
run()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => db.$disconnect());
