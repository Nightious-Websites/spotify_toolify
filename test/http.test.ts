import { describe, expect, it } from 'vitest';
import { jsonResponse, readBody } from '../src/lib/http';

const req = (type: string | null, body: string) =>
  new Request('https://x.test/', { method: 'POST', headers: type ? { 'content-type': type } : {}, body });

describe('readBody', () => {
  it('parses a JSON object and a form body', async () => {
    expect(await readBody(req('application/json; charset=utf-8', '{"a":1}'))).toEqual({ ok: true, mode: 'json', body: { a: 1 } });
    expect(await readBody(req('application/x-www-form-urlencoded', 'a=1&b=x'))).toEqual({ ok: true, mode: 'form', body: { a: '1', b: 'x' } });
  });
  it('refuses other media types, non-objects, bad JSON and oversize bodies', async () => {
    for (const r of [req('text/plain; x=application/json', '{}'), req(null, '{}'), req('application/json', '[]'), req('application/json', 'nope')])
      expect(await readBody(r)).toEqual({ ok: false, status: 400 });
    expect(await readBody(req('application/json', JSON.stringify({ a: 'x'.repeat(50) })), 10)).toEqual({ ok: false, status: 413 });
  });
});

it('jsonResponse sends the three waitlist headers', () => {
  const r = jsonResponse({ ok: true }, 201);
  expect([r.status, r.headers.get('content-type'), r.headers.get('cache-control'), r.headers.get('x-content-type-options')]).toEqual([
    201, 'application/json', 'no-store', 'nosniff',
  ]);
});
