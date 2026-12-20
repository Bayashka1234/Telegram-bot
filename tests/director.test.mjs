import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import handler from '../api/director.js';

function invoke(method = 'POST', headers = {}) {
  const result = { headers: {} };
  const response = {
    setHeader(k, v) { result.headers[k.toLowerCase()] = v; },
    status(code) { result.status = code; return this; },
    json(body) { result.body = body; return this; },
  };
  handler({ method, headers }, response);
  return result;
}

test('director endpoint fails closed and requires an independent token', () => {
  const oldToken = process.env.DIRECTOR_ACCESS_TOKEN;
  const oldText = process.env.DIRECTOR_TREATMENT_TEXT;
  try {
    delete process.env.DIRECTOR_ACCESS_TOKEN;
    delete process.env.DIRECTOR_TREATMENT_TEXT;
    assert.equal(invoke().status, 503);
    process.env.DIRECTOR_ACCESS_TOKEN = randomBytes(32).toString('hex');
    assert.equal(invoke().status, 503);
    process.env.DIRECTOR_TREATMENT_TEXT = 'Private test treatment <script>not executed</script>';
    assert.equal(invoke('GET').status, 405);
    assert.equal(invoke('OPTIONS').status, 405);
    assert.equal(invoke().status, 401);
    assert.equal(invoke('POST', { authorization: 'Bearer wrong' }).status, 401);
    const token = process.env.DIRECTOR_ACCESS_TOKEN;
    const wrongSameLength = (token[0] === 'a' ? 'b' : 'a') + token.slice(1);
    const denied = invoke('POST', { authorization: `Bearer ${wrongSameLength}` });
    assert.equal(denied.status, 401);
    assert.equal('treatment' in denied.body, false);
    assert.equal(invoke('POST', { authorization: `Bearer ${token}`, 'sec-fetch-site': 'cross-site' }).status, 403);
    const allowed = invoke('POST', { authorization: `Bearer ${token}` });
    assert.equal(allowed.status, 200);
    assert.equal(allowed.body.treatment, process.env.DIRECTOR_TREATMENT_TEXT);
    assert.match(allowed.headers['cache-control'], /no-store/);
    assert.equal(allowed.headers['access-control-allow-origin'], undefined);
    assert.match(allowed.headers['x-robots-tag'], /noindex/);
    process.env.DIRECTOR_ACCESS_TOKEN = 'short';
    assert.equal(invoke().status, 503);
    process.env.DIRECTOR_ACCESS_TOKEN = 'x'.repeat(257);
    assert.equal(invoke().status, 503);
  } finally {
    if (oldToken === undefined) delete process.env.DIRECTOR_ACCESS_TOKEN;
    else process.env.DIRECTOR_ACCESS_TOKEN = oldToken;
    if (oldText === undefined) delete process.env.DIRECTOR_TREATMENT_TEXT;
    else process.env.DIRECTOR_TREATMENT_TEXT = oldText;
  }
});

test('public shells have no embedded treatment and use text-only rendering', async () => {
  const shell = await readFile(new URL('../director.html', import.meta.url), 'utf8');
  assert.ok(shell.includes('treatment.textContent=data.treatment'));
  assert.ok(!shell.includes('localStorage'));
  assert.ok(!shell.includes('sessionStorage'));
  assert.ok(!shell.includes('innerHTML'));
  assert.ok(shell.includes("window.addEventListener('pagehide',lock)"));
  const home = await readFile(new URL('../index.html', import.meta.url), 'utf8');
  assert.ok(home.includes('/manifesto.html'));
  assert.ok(home.includes('/director.html'));
});
