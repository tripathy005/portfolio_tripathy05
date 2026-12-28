import test from 'node:test';
import assert from 'node:assert/strict';
import { onRequest } from '../../functions/api/[[path]].js';

const env = { RENDER_API_ORIGIN: 'https://portfolio-api.onrender.com', API_PROXY_SECRET: 'test-proxy-secret-at-least-32-characters' };
const base = 'https://portfolio.pages.dev';

test('proxy forwards API path, query, cookie and trusted headers; preserves login cookie', async (t) => {
  t.mock.method(globalThis, 'fetch', async (target, opts) => {
    assert.equal(String(target), env.RENDER_API_ORIGIN + '/api/admin/login?test=1');
    assert.equal(opts.method, 'POST');
    assert.equal(opts.headers.get('cookie'), 'portfolio_admin=example');
    assert.equal(opts.headers.get('origin'), base);
    assert.equal(opts.headers.get('x-portfolio-client-ip'), '192.0.2.10');
    assert.equal(opts.headers.get('x-portfolio-proxy-secret'), env.API_PROXY_SECRET);
    assert.equal(opts.headers.get('x-forwarded-for'), null);
    assert.equal(opts.redirect, 'manual');
    assert.deepEqual(await new Response(opts.body).json(), { email: 'admin@example.com' });
    return Response.json({ ok: true }, { headers: { 'Set-Cookie': 'portfolio_admin=token; Path=/api; HttpOnly; Secure; SameSite=Lax', 'Cache-Control': 'public, max-age=60' } });
  });
  const request = new Request(base + '/api/admin/login?test=1', { method: 'POST', body: JSON.stringify({ email: 'admin@example.com' }), headers: { 'Content-Type': 'application/json', Cookie: 'portfolio_admin=example', Origin: base, 'CF-Connecting-IP': '192.0.2.10', 'X-Portfolio-Proxy-Secret': 'forged', 'X-Portfolio-Client-IP': '192.0.2.99', 'X-Forwarded-For': '192.0.2.99' } });
  const response = await onRequest({ request, env });
  assert.equal(response.status, 200);
  assert.match(response.headers.get('set-cookie'), /HttpOnly; Secure; SameSite=Lax/);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.deepEqual(await response.json(), { ok: true });
});

test('proxy preserves multipart uploads and binary PDF downloads', async (t) => {
  const bytes = new TextEncoder().encode('%PDF-1.7 example');
  t.mock.method(globalThis, 'fetch', async (target, opts) => {
    if (opts.method === 'POST') {
      const parsed = await new Response(opts.body, { headers: opts.headers }).formData();
      assert.deepEqual(new Uint8Array(await parsed.get('file').arrayBuffer()), bytes);
      return Response.json({ ok: true }, { status: 201 });
    }
    assert.equal(String(target), env.RENDER_API_ORIGIN + '/api/resume');
    return new Response(bytes, { headers: { 'Content-Type': 'application/pdf', 'Content-Disposition': 'attachment; filename="resume.pdf"' } });
  });
  const form = new FormData();
  form.append('file', new Blob([bytes], { type: 'application/pdf' }), 'resume.pdf');
  const uploaded = await onRequest({ request: new Request(base + '/api/admin/assets/resume', { method: 'POST', body: form }), env });
  assert.equal(uploaded.status, 201);
  const downloaded = await onRequest({ request: new Request(base + '/api/resume'), env });
  assert.equal(downloaded.headers.get('Content-Type'), 'application/pdf');
  assert.match(downloaded.headers.get('Content-Disposition'), /resume.pdf/);
  assert.deepEqual(new Uint8Array(await downloaded.arrayBuffer()), bytes);
});

test('proxy handles missing configuration, non-API paths, cold starts and unexpected redirects', async (t) => {
  const request = new Request(base + '/api/projects');
  assert.equal((await onRequest({ request, env: {} })).status, 503);
  assert.equal((await onRequest({ request, env: { ...env, RENDER_API_ORIGIN: 'http://insecure.example' } })).status, 503);
  assert.equal((await onRequest({ request: new Request(base + '/projects'), env })).status, 404);
  const stub = t.mock.method(globalThis, 'fetch', async () => new Response('<html>Starting</html>', { headers: { 'Content-Type': 'text/html' } }));
  assert.equal((await onRequest({ request, env })).status, 503);
  stub.mock.mockImplementation(async () => Response.redirect('https://untrusted.example', 302));
  assert.equal((await onRequest({ request, env })).status, 502);
  stub.mock.mockImplementation(async () => { throw Error('network error'); });
  assert.equal((await onRequest({ request, env })).status, 502);
});
