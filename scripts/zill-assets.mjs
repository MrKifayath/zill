// Generate static delivery sizes without replacing the case study sources.
import sharp from 'sharp';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const target = 'public/zill/media';
await mkdir(target, { recursive: true });
const field = 'scripts/sources/field.png';
const encoded = await sharp(field).webp({ lossless: true, effort: 6 }).toBuffer();
// The shader samples both channels of the distance field. Even a small
// difference can change the outline of the letters.
assert.deepEqual(await sharp(encoded).raw().toBuffer(), await sharp(field).raw().toBuffer());
await writeFile(target + '/field.webp', encoded);
const projects = JSON.parse(await readFile('projects.json', 'utf8'));
const covers = {
  'casa-sole': 'casa-entrance.webp',
  'forma-75': 'forma-lavender-dial.webp',
};
for (const { slug, art } of projects) {
  const cover = covers[slug] ?? art;
  if (cover.endsWith('.svg')) continue;
  await sharp('public/art/' + cover)
    .resize(420, 300)
    .webp({ quality: 84 })
    .toFile(target + '/' + slug + '-small.webp');
  // Match the crop in the gallery shader. Forma is offset towards the dial.
  const source = slug === 'crumb-and-co' ? 'crumb/coffee-and-bakes.webp' : cover;
  const image = sharp('public/art/' + source);
  const { width, height } = await image.metadata();
  const crop = Math.round((height * 500) / 644);
  const left = Math.round((width - crop) * (slug === 'forma-75' ? 0.68 : 0.5));
  await image
    .extract({ left, top: 0, width: crop, height })
    .resize(500, 644)
    .webp({ quality: 90 })
    .toFile(target + '/' + slug + '-card.webp');
}
await sharp('public/art/spin-cycle/jacket.webp')
  .resize(2160)
  .webp({ quality: 92 })
  .toFile(target + '/spin-cycle-wide.webp');
await sharp('scripts/sources/studio.png')
  .webp({ quality: 91 })
  .toFile(target + '/studio.webp');
await sharp('scripts/sources/glass-2560.webp')
  .resize(800)
  .webp({ quality: 79 })
  .toFile(target + '/blue.webp');

await import('./first-paint.mjs');
