import assert from 'node:assert/strict';

const origin = process.env.SITE_URL || 'http://127.0.0.1:3100';
for (const route of ['/', '/work', '/work/forma-75', '/enquire', '/art/work-pane.webp']) {
  const response = await fetch(new URL(route, origin));
  assert.equal(response.status, 200, route);
  const headers = response.headers;
  assert.equal(headers.has('x-powered-by'), false);
  assert.equal(headers.get('x-frame-options'), 'DENY');
  assert.equal(headers.get('x-content-type-options'), 'nosniff');
  assert.equal(headers.get('referrer-policy'), 'no-referrer');
  assert.equal(headers.get('cross-origin-opener-policy'), 'same-origin');
  assert.equal(headers.get('cross-origin-resource-policy'), 'same-origin');
  assert.match(headers.get('permissions-policy'), /camera=\(\)/);
  const policy = headers.get('content-security-policy').split('; ');
  for (const rule of ["default-src 'self'", "frame-ancestors 'none'", "object-src 'none'", "form-action 'none'"]) {
    assert.ok(policy.includes(rule), route + ' missing ' + rule);
  }
  await response.body?.cancel();
  console.log(route, 'passed');
}
