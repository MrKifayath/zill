import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

await sharp(join(tmpdir(), 'studio-night-torus.png'))
  .webp({ quality: 93, alphaQuality: 98, effort: 6 })
  .toFile('public/art/night-torus.webp');
