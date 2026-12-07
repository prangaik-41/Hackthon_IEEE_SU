// Shrinks the static photos and logos in /public (run once after adding new images):
//   node scripts/optimize-images.mjs
// Event photos: max 1280 px wide, progressive JPEG q72. Logos: max 320 px, palette PNG.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

async function optimise(dir, pattern, transform) {
  let before = 0;
  let after = 0;
  for (const name of (await readdir(dir)).filter((n) => pattern.test(n))) {
    const file = join(dir, name);
    const input = await readFile(file);
    const output = await transform(sharp(input)).toBuffer();
    before += input.length;
    if (output.length < input.length) {
      await writeFile(file, output);
      after += output.length;
    } else {
      after += input.length;
    }
  }
  console.log(`${dir}: ${(before / 1024).toFixed(0)} KB -> ${(after / 1024).toFixed(0)} KB`);
}

await optimise("public/events", /\.jpe?g$/i, (img) =>
  img.rotate().resize({ width: 1280, withoutEnlargement: true }).jpeg({ quality: 72, progressive: true, mozjpeg: true }),
);
await optimise("public/brand", /^(?!ieee-r10).*\.png$/i, (img) =>
  img.resize({ width: 320, height: 320, fit: "inside", withoutEnlargement: true }).png({ palette: true, quality: 90, compressionLevel: 9 }),
);
await optimise("public/brand", /^ieee-r10.*\.png$/i, (img) =>
  img.resize({ width: 640, withoutEnlargement: true }).png({ palette: true, quality: 92, compressionLevel: 9 }),
);
