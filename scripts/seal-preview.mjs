import { createCipheriv, randomBytes } from 'node:crypto';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

// AES-GCM, with the preview id authenticated and a new nonce per export.
// Only the already watermarked, downsampled derivative reaches this function.
export async function sealPreview(directory, id, image) {
  const key = Buffer.from(process.env.ZILL_PREVIEW_KEY || '', 'base64');
  if (key.length !== 32)
    throw new Error('Load ZILL_PREVIEW_KEY from .env.local before generating previews.');
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key, iv);
  cipher.setAAD(Buffer.from(id));
  const encrypted = Buffer.concat([iv, cipher.update(image), cipher.final(), cipher.getAuthTag()]);
  await writeFile(join(directory, id + '.bin'), encrypted);
}
