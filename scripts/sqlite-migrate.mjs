import "dotenv/config";
import { openSync, closeSync } from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const url = process.env.DATABASE_URL;
if (!url?.startsWith("file:")) throw Error("Configure a SQLite file URL first.");
const reset = process.argv.includes("--reset");
if (reset && (process.env.NODE_ENV !== "development" || url !== "file:./test.db" || !process.argv.includes("--confirm-dev-data-loss"))) {
  throw Error("Reset erases every test record. Select file:./test.db, set NODE_ENV=development and pass --confirm-dev-data-loss to proceed.");
}
// Append mode creates a missing file and preserves every byte of an existing file.
const filename = path.resolve("prisma", url.slice(5).split("?")[0]);
closeSync(openSync(filename, "a"));
const args = reset ? ["reset", "--force", "--skip-seed"] : ["deploy"];
const result = spawnSync(process.execPath, [path.resolve("node_modules/prisma/build/index.js"), "migrate", ...args], { stdio: "inherit" });
process.exitCode = result.status ?? 1;
