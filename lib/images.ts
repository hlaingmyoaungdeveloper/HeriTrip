const optimizedAssets = new Set([
  "/photos/bagan.jpg",
  "/photos/dhammayangyi.jpg",
  "/photos/kuthodaw.jpg",
  "/photos/shwedagon.jpg",
  "/crafts/bamboo-basket.jpg",
  "/crafts/cotton-scarf.jpg",
  "/crafts/lacquer-bowl.jpg",
]);

export function optimizedImageSource(src: string) {
  if (!optimizedAssets.has(src)) return src;
  return src.replace(/\.jpg$/, ".webp");
}
