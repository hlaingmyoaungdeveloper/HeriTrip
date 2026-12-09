import { existsSync } from "node:fs";
import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

const files = {
  bagan: "Temples_and_hot_air_balloons._(Unsplash).jpg",
  dhammayangyi: "Dhammayangyi_Temple_at_Bagan,Myanmar.jpg",
  shwedagon: "Shwedagon_Pagoda_in_Yangon.jpg",
  kuthodaw: "Mandalay-Kuthodaw-52-Stupas-gje.jpg",
};
await mkdir("public/photos", { recursive: true });
for (const [slug, title] of Object.entries(files)) {
  if (existsSync("public/photos/" + slug + ".jpg")) continue;
  const hash = createHash("md5").update(title).digest("hex");
  const url =
    "https://upload.wikimedia.org/wikipedia/commons/" +
    hash[0] +
    "/" +
    hash.slice(0, 2) +
    "/" +
    encodeURIComponent(title);
  const response = await fetch(url, {
    headers: { "User-Agent": "HeriTrip/1.0 (educational travel guide)" },
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok) throw new Error(slug + ": " + response.status);
  await writeFile(
    "public/photos/" + slug + ".jpg",
    Buffer.from(await response.arrayBuffer()),
  );
  console.log("Saved", slug);
}
