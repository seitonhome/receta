/**
 * Converts the original recipe photos (content/recipe-photos-src/*.png, not
 * served) into the WebP files the site serves: public/recipes/{slug}-{w}.webp
 * at 4:3, 1200 and 600 px wide. Center crop, same framing the page already
 * showed with object-cover. Re-run after adding or replacing a photo.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";
import { RECIPE_IMAGE_WIDTHS } from "../src/lib/recipes/image";

const SRC = path.join(process.cwd(), "content", "recipe-photos-src");
const OUT = path.join(process.cwd(), "public", "recipes");

async function main() {
  fs.mkdirSync(OUT, { recursive: true });
  const files = fs.readdirSync(SRC).filter((f) => f.endsWith(".png"));
  let before = 0;
  let after = 0;
  for (const file of files) {
    const slug = file.replace(/\.png$/, "");
    before += fs.statSync(path.join(SRC, file)).size;
    for (const width of RECIPE_IMAGE_WIDTHS) {
      const out = path.join(OUT, `${slug}-${width}.webp`);
      await sharp(path.join(SRC, file))
        .resize(width, Math.round((width * 3) / 4), { fit: "cover", position: "centre" })
        .webp({ quality: width > 600 ? 78 : 75, effort: 6 })
        .toFile(out);
      after += fs.statSync(out).size;
    }
  }
  const mb = (n: number) => (n / 1024 / 1024).toFixed(1);
  console.log(`${files.length} photos: ${mb(before)} MB PNG -> ${mb(after)} MB WebP (${RECIPE_IMAGE_WIDTHS.join(" + ")} px)`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
