import { createHash } from 'node:crypto';
import { origin } from '../../seo';

// Backstop for a single function instance. The edge limit must be shared.
let windowEnd = 0,
  attempts = 0;
const limits = new Map<string, { count: number; until: number }>();
function limited(ip: string) {
  const now = Date.now();
  if (now >= windowEnd) {
    windowEnd = now + 60000;
    attempts = 0;
  }
  if (++attempts > 30) return true;
  if (limits.size >= 256) for (const [id, value] of limits) if (value.until <= now) limits.delete(id);
  const current = limits.get(ip);
  if (current && current.until > now) return ++current.count > 5;
  if (limits.size >= 2048) return true;
  limits.set(ip, { count: 1, until: now + 60000 });
  return false;
}

const fail = (status: number) => Response.json({ ok: false }, { status });
export async function POST(req: Request) {
  const key = process.env.RESEND_API_KEY?.trim(),
    to = process.env.CONTACT_TO?.trim();
  if (!key || !to) return fail(503);
  const source = req.headers.get('origin');
  if (
    source !== origin &&
    !(process.env.NODE_ENV === 'development' && source === new URL(req.url).origin)
  )
    return fail(403);
  if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return fail(415);
  const length = Number(req.headers.get('content-length'));
  if (
    !Number.isSafeInteger(length) ||
    length <= 0 ||
    length > 32768 ||
    req.headers.has('content-encoding')
  )
    return fail(413);
  const ip = process.env.VERCEL === '1' ? req.headers.get('x-real-ip') : null;
  if (limited(ip?.slice(0, 64) || 'shared')) return fail(429);
  // Check bytes as they arrive even when an intermediary supplies the length.
  const reader = req.body?.getReader();
  if (!reader) return fail(400);
  let data;
  try {
    const bytes = new Uint8Array(length);
    let offset = 0;
    while (true) {
      const chunk = await reader.read();
      if (chunk.done) break;
      if (offset + chunk.value.length > length) {
        await reader.cancel();
        return fail(413);
      }
      bytes.set(chunk.value, offset);
      offset += chunk.value.length;
    }
    if (offset !== length) return fail(400);
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return fail(400);
  } finally {
    reader.releaseLock();
  }
  if (
    !data ||
    typeof data !== 'object' ||
    Array.isArray(data) ||
    data.company ||
    Object.keys(data).some((k) => !['name', 'email', 'need', 'brief', 'company'].includes(k))
  )
    return fail(400);
  const { name, email, need, brief } = data;
  if (
    ![name, email, need, brief].every((value) => typeof value === 'string' && value.trim()) ||
    name.length > 120 ||
    email.length > 254 ||
    need.length > 160 ||
    brief.length > 5000 ||
    /\p{Cc}/u.test(name + need + email) ||
    !/^[-a-zA-Z0-9_.+%]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email)
  )
    return fail(400);
  const message = JSON.stringify({
    from: 'Zill Studios <contact@zill.website>',
    to: [to],
    reply_to: email,
    subject: 'New project enquiry — Zill Studios',
    text: ['From: ' + name + ' <' + email + '>', 'Project: ' + need, '', brief].join('\n'),
  });
  try {
    const result = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      signal: AbortSignal.timeout(10000),
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        'Idempotency-Key': createHash('sha256').update(message).digest('hex'),
      },
      body: message,
    });
    if (!result.ok || !(await result.json()).id) return fail(502);
    return Response.json({ ok: true });
  } catch {
    return fail(502);
  }
}
