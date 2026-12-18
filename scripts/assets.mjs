import sharp from "sharp";
import { readFileSync, writeFileSync } from "node:fs";
for (const size of [192, 512])
  await sharp(readFileSync("public/icon.svg"))
    .resize(size, size)
    .png()
    .toFile(`public/icon-${size}.png`);
const manifest = JSON.parse(
  readFileSync("public/manifest.webmanifest", "utf8"),
);
manifest.icons = [192, 512].map((size) => ({
  src: `/icon-${size}.png`,
  sizes: `${size}x${size}`,
  type: "image/png",
  purpose: "any maskable",
}));
writeFileSync("public/manifest.webmanifest", JSON.stringify(manifest, null, 2));
