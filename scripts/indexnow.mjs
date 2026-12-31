import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import assert from 'node:assert/strict';

const origin = 'https://zill.website';
const key = 'c38c719e138a7856038fd502d938d4c7';
const cache = '.indexnow.json';
const submit = process.argv.includes('--submit');
const previous = JSON.parse(
  await readFile(cache, 'utf8').catch((error) => {
    if (error.code !== 'ENOENT') throw error;
    return '{}';
  }),
);

async function get(url, removed = false) {
  const res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(20000) });
  if (removed) return [301, 308, 404, 410].includes(res.status);
  assert.equal(res.status, 200, url + ' returned ' + res.status);
  assert(!/noindex|none/i.test(res.headers.get('x-robots-tag') || ''), url);
  return res.text();
}

function publicURL(url) {
  const parsed = new URL(url);
  assert.equal(parsed.origin, origin);
  assert.equal(url, origin + parsed.pathname);
  return url;
}

if (submit) assert.equal((await get(origin + '/' + key + '.txt')).trim(), key);
const xml = await get(origin + '/sitemap.xml');
const urls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => publicURL(m[1]));
assert(urls.includes(origin + '/') && urls.length === new Set(urls).size);
const current = {};
for (let i = 0; i < urls.length; i += 3) {
  await Promise.all(
    urls.slice(i, i + 3).map(async (url) => {
      const html = await get(url);
      assert(html.includes('<link rel="canonical" href="' + url + '"'), url);
      assert(html.includes('<meta name="robots" content="index, follow"'), url);
      const main = html.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1];
      assert(main, url);
      // Ignore build IDs, hydration scripts and generated CSS class names.
      const content = main.replace(/<script\b[^>]*>[\s\S]*?<\/script>/g, '');
      const signature = [
        html.match(/<title>.*?<\/title>/)?.[0],
        ...html.matchAll(/<meta (?:name="description"|property="og:image") [^>]+>/g).map((m) => m[0]),
        content
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim(),
        ...content.matchAll(/\s(?:href|src|alt|poster)="[^"]*"/g).map((m) => m[0]),
      ];
      current[url] = createHash('sha256').update(JSON.stringify(signature)).digest('hex');
    }),
  );
}
const urlList = urls.filter((url) => previous[url] !== current[url]);
for (const url of Object.keys(previous)) {
  if (!(url in current)) {
    assert(await get(publicURL(url), true), 'Check removed sitemap URL ' + url);
    urlList.push(url);
  }
}
console.log(urls.length, 'pages checked.', urlList.length, 'notifications.', urlList);
if (submit && urlList.length) {
  const res = await fetch('https://api.indexnow.org/indexnow', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ host: new URL(origin).host, key, urlList }),
    signal: AbortSignal.timeout(30000),
    redirect: 'error',
  });
  console.log('IndexNow HTTP', res.status);
  assert([200, 202].includes(res.status), 'IndexNow rejected the submission');
}
if (submit) await writeFile(cache, JSON.stringify(current));
