// Generate delivery copies only. Never write source captures under public/.
import sharp from 'sharp';
import { sealPreview } from './seal-preview.mjs';
import crops from '../app/work/coverCrops.json' with { type: 'json' };
import { mkdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
const root = process.argv[2];
if (!root) throw Error('Pass the original portfolio images folder');
const frames = [
  ['invoicing/invoices ss.png', 'ageing', ...crops['closexpay-invoicing']],
  ['invoicing/invoice e=details.png', 'tax', 685, 417, 877, 478],
  ['invoicing/invoices recurring.png', 'schedule', 59, 50, 886, 325],
  ['gateway/closexpay.png', 'overview', ...crops['closexpay-dashboard']],
  ['gateway/payment links.png', 'links', 550, 186, 892, 346],
  ['gateway/transaction details.png', 'collections', 271, 248, 895, 360],
  ['finmatrix/finmtarix.png', 'balance', ...crops['finmatrix-dashboard']],
  ['finmatrix/finmatrix 2.png', 'range', 307, 137, 887, 322],
];
const dir = 'public/art/finance';
await mkdir(dir, { recursive: true });
const previewDir = 'private/previews';
await mkdir(previewDir, { recursive: true });
const mark = (await readFile('public/zill/mark.svg', 'utf8')).match(/<g .+<\/g>/)[0];
function watermark(width, height) {
  const ink = mark.replace('#071C4F', '#102e54');
  const paper = mark.replace('#071C4F', '#ffffff');
  return Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
    <defs><pattern id="studio" width="410" height="240" patternUnits="userSpaceOnUse" patternTransform="rotate(-23)">
      <g transform="translate(55 72) scale(.46)" opacity=".085">${paper}</g>
      <g transform="translate(55 70) scale(.46)" opacity=".085">${ink}</g>
    </pattern></defs><rect width="100%" height="100%" fill="url(#studio)"/></svg>`);
}
const previews = new Map();
for (const [source, id, x, y, r, b] of frames) {
  const frame = sharp(join(root, source));
  const { width, height } = await frame.metadata();
  const { data: scaled, info } = await frame
    .clone()
    .resize({ width: 1800, withoutEnlargement: true })
    .png()
    .toBuffer({ resolveWithObject: true });
  const marked = await sharp(scaled)
    .composite([{ input: watermark(info.width, info.height) }])
    .webp({ quality: 94, smartSubsample: true })
    .toBuffer();
  await sealPreview(previewDir, id, marked);
  const k = width / 896;
  const area = {
    left: Math.ceil(x * k),
    top: Math.ceil(y * k),
    width: Math.floor((r - x) * k) - 1,
    height: Math.floor((b - y) * k) - 1,
  };
  if (area.top + area.height > height) throw Error(id);
  const preview = await frame
    .extract(area)
    .resize({ width: 1920, withoutEnlargement: true })
    .webp({ quality: 91 })
    .toBuffer();
  previews.set(id, preview);
}

// Preserve the existing homepage, social and strip thumbnails.
const sets = [
  ['invoice', ['ageing', 'schedule', 'tax'], ['#221344', '#7265d8', '#ffa77f']],
  ['gateway', ['overview', 'links', 'collections'], ['#100a28', '#5533ae', '#b39dfa']],
  ['matrix', ['balance', 'range'], ['#041f1a', '#287362', '#d2f186']],
];
for (const [name, ids, palette] of sets) {
  const [a, b, c] = palette;
  const backdrop = Buffer.from(
    `<svg width="1920" height="1200" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="g" x2=".3" y2="1"><stop stop-color="${a}"/><stop offset=".45" stop-color="${b}"/><stop offset=".68" stop-color="${c}"/><stop offset="1" stop-color="${a}"/></linearGradient><linearGradient id="r"><stop stop-color="#000" stop-opacity=".13"/><stop offset=".75" stop-color="#fff" stop-opacity=".03"/><stop offset="1" stop-color="#fff" stop-opacity=".09"/></linearGradient><pattern id="p" width="94" height="1200" patternUnits="userSpaceOnUse" patternTransform="skewX(-18)"><rect width="94" height="1200" fill="url(#r)"/></pattern></defs><rect width="1920" height="1200" fill="url(#g)"/><rect width="1920" height="1200" fill="url(#p)"/></svg>`,
  );
  await sharp(backdrop)
    .resize(960)
    .webp({ quality: 85 })
    .toFile(join(dir, name + '-backdrop.webp'));
  for (const [i, id] of ids.entries()) {
    const src = previews.get(id);
    const w = id === 'tax' ? 900 : 1440;
    const { data, info } = await sharp(src)
      .resize({ width: w })
      .png()
      .toBuffer({ resolveWithObject: true });
    const h = info.height,
      x = (1920 - w) / 2,
      y = Math.round(515 - h / 2);
    const mask = Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" rx="22" fill="black"/></svg>`,
    );
    const plate = await sharp(data)
      .composite([{ input: watermark(w, h) }, { input: mask, blend: 'dest-in' }])
      .png()
      .toBuffer();
    const shadow = await sharp(mask)
      .extend({ top: 100, bottom: 100, left: 100, right: 100, background: '#00000000' })
      .blur(40)
      .png()
      .toBuffer();
    await sharp(backdrop)
      .composite([
        { input: shadow, left: x - 100, top: y - 66 },
        { input: plate, left: x, top: y },
      ])
      .png()
      .toBuffer()
      .then((image) =>
        sharp(image)
          .resize(i === 0 ? 960 : 420)
          .webp({ quality: 89 })
          .toFile(dir + '/' + name + i + '.webp'),
      );
  }
}
