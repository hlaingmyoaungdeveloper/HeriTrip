import "dotenv/config";
import { createServer, type Server } from "node:http";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { once } from "node:events";
import path from "node:path";
import { chromium, expect } from "@playwright/test";
import type { AddressInfo } from "node:net";

async function listen(server: Server) {
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  return (server.address() as AddressInfo).port;
}
async function run() {
  if (
    !process.env.TEST_DATABASE_URL ||
    process.env.DATABASE_URL !== process.env.TEST_DATABASE_URL ||
    !process.env.DATABASE_URL.startsWith("postgresql://")
  )
    throw Error("Select a development or test database.");
  const upstream = createServer((_request, response) => {
    setTimeout(() => {
      response.writeHead(503);
      response.end("Temporary upstream failure");
    }, 600);
  });
  const upstreamPort = await listen(upstream);
  const reserve = createServer(),
    port = await listen(reserve);
  await new Promise<void>((r) => reserve.close(() => r()));
  const base = "http://127.0.0.1:" + port;
  const server = spawn(
    process.execPath,
    [
      path.resolve("node_modules/next/dist/bin/next"),
      "start",
      "-H",
      "127.0.0.1",
      "-p",
      String(port),
    ],
    {
      windowsHide: true,
      env: {
        ...process.env,
        NEXTAUTH_URL: base,
        AI_API_KEY: "local-test-only",
        AI_BASE_URL: "http://127.0.0.1:" + upstreamPort,
      },
      stdio: "pipe",
    },
  );
  let logs = "";
  server.stdout.on("data", (s) => (logs = (logs + s).slice(-1600)));
  server.stderr.on("data", (s) => (logs = (logs + s).slice(-1600)));
  try {
    let ready = false;
    for (let i = 0; i < 60; i++) {
      if (server.exitCode !== null) throw Error(logs);
      try {
        ready = (await fetch(base + "/translation")).ok;
      } catch {}
      if (ready) break;
      await new Promise((r) => setTimeout(r, 500));
    }
    if (!ready)
      throw Error("Test server did not start. Run npm run build first.");
    const exe = [
      process.env.CHROME_PATH,
      "C:/Program Files/Google/Chrome/Application/chrome.exe",
      "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    ].find((p) => p && existsSync(p));
    const browser = await chromium.launch({
      headless: true,
      executablePath: exe || undefined,
    });
    try {
      const page = await browser.newPage();
      await page.goto(base + "/translation");
      await page.getByLabel("Phrase to translate").fill("Hello");
      await page
        .getByRole("button", { name: "Translate", exact: true })
        .click();
      await expect(
        page.getByRole("button", { name: "Translating…" }),
      ).toBeDisabled();
      await expect(page.getByRole("main").getByRole("alert")).toContainText(
        "provider is unavailable",
      );
      await page.goto(base + "/guide");
      await page
        .getByLabel("Your question")
        .fill("What is the history of Bagan?");
      await page.getByRole("button", { name: "Ask guide" }).click();
      await expect(
        page.getByRole("button", { name: "Asking…" }),
      ).toBeDisabled();
      await expect(page.getByRole("main").getByRole("alert")).toContainText(
        "provider is unavailable",
      );
      console.log(
        "PASS Guide and Translation show pending states and a service error after upstream HTTP 503.",
      );
    } finally {
      await browser.close();
    }
  } finally {
    server.kill();
    upstream.closeAllConnections();
    upstream.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
