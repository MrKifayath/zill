import {createDecipheriv} from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

// Only reduced, permanently marked demo copies are packaged with the server.
// Fetch Metadata limits direct browser access. It is not user authentication.
const previews = new Set([
  'ageing',
  'balance',
  'collections',
  'links',
  'overview',
  'range',
  'schedule',
  'tax',
]);
const headers = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, noimageindex, nosnippet',
  'Cross-Origin-Resource-Policy': 'same-origin',
  Vary: 'Sec-Fetch-Site, Sec-Fetch-Dest',
};

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (
    !previews.has(id) ||
    request.headers.get('sec-fetch-site') !== 'same-origin' ||
    request.headers.get('sec-fetch-dest') !== 'image'
  )
    return new Response(null, { status: 404, headers });
  const key = Buffer.from(process.env.ZILL_PREVIEW_KEY || '', 'base64');
  if (key.length !== 32) return new Response(null,{status:503,headers});
  try {
    const file = await readFile(join(process.cwd(),'private/previews',id+'.bin'));
    const decipher = createDecipheriv('aes-256-gcm', key, file.subarray(0,12));
    decipher.setAAD(Buffer.from(id));
    decipher.setAuthTag(file.subarray(-16));
    const image = Buffer.concat([decipher.update(file.subarray(12,-16)),decipher.final()]);
    return new Response(new Uint8Array(image),{headers:{...headers,'Content-Type':'image/webp'}});
  } catch {
    return new Response(null,{status:503,headers});
  }
}
