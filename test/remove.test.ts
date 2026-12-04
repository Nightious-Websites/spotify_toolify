import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { removeEmail, type FormDeps } from '../src/lib/waitlist';

const limiter = (success = true) => ({ limit: async () => ({ success }) });
const deps = (over: Partial<FormDeps> = {}): FormDeps => ({
  db: env.DB,
  limiter: limiter(),
  secret: env.TURNSTILE_SECRET_KEY,
  hostnames: env.TURNSTILE_HOSTNAMES,
  ...over,
});
const req = (body: unknown, contentType = 'application/json') =>
  new Request('http://x/api/remove', {
    method: 'POST',
    headers: { 'content-type': contentType },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const good = (email: unknown) => ({ email, 'cf-turnstile-response': 'XXXX.DUMMY.TOKEN.XXXX' });
const count = async () => (await env.DB.prepare('SELECT count(*) AS c FROM waitlist').first<{ c: number }>())!.c;
const seed = (email = 'a@b.co') =>
  env.DB.prepare("INSERT INTO waitlist (email, consent_at, consent_version) VALUES (?1, '2026-12-04T00:00:00.000Z', 'v')")
    .bind(email)
    .run();

let fetchSpy: ReturnType<typeof vi.spyOn>;
beforeEach(async () => {
  await env.DB.exec('DELETE FROM waitlist');
  // Fresh Response per call: a shared one has its body consumed by the first siteverify.
  fetchSpy = vi
    .spyOn(globalThis, 'fetch')
    .mockImplementation(async () => Response.json({ success: true, hostname: 'example.com' }));
});
afterEach(() => vi.restoreAllMocks());

const expectApiHeaders = (res: Response) => {
  expect(res.headers.get('content-type')).toBe('application/json');
  expect(res.headers.get('cache-control')).toBe('no-store');
  expect(res.headers.has('set-cookie')).toBe(false);
};

describe('removeEmail', () => {
  it('deletes an existing address and answers 200 {"ok":true}', async () => {
    await seed();
    const res = await removeEmail(req(good('a@b.co')), deps());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('{"ok":true}');
    expect(await count()).toBe(0);
    expectApiHeaders(res);
  });

  it('answers a missing address byte-identically to an existing one', async () => {
    await seed();
    const hit = await removeEmail(req(good('a@b.co')), deps());
    const miss = await removeEmail(req(good('a@b.co')), deps());
    expect(miss.status).toBe(hit.status);
    expect(await miss.text()).toBe(await hit.text());
  });

  it('removes a row stored lowercase when given padded mixed-case input', async () => {
    await seed('a@b.co');
    const res = await removeEmail(req(good(' A@B.co ')), deps());
    expect(res.status).toBe(200);
    expect(await count()).toBe(0);
  });

  it.each([['missing', undefined], ['empty', '']])('403 turnstile_failed for a %s token, nothing deleted, no siteverify', async (_n, token) => {
    await seed();
    const res = await removeEmail(req({ email: 'a@b.co', 'cf-turnstile-response': token }), deps());
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, code: 'turnstile_failed' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await count()).toBe(1);
  });

  it.each([['invalid', 'nope'], ['empty', ''], ['whitespace', '   '], ['null', null]])('400 email_invalid for an %s email without calling siteverify', async (_n, email) => {
    await seed();
    const res = await removeEmail(req(good(email)), deps());
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, code: 'email_invalid' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await count()).toBe(1);
  });

  it('429 rate_limited before siteverify when the limiter refuses; row stays', async () => {
    await seed();
    const res = await removeEmail(req(good('a@b.co')), deps({ limiter: limiter(false) }));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ ok: false, code: 'rate_limited' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await count()).toBe(1);
  });

  it.each([
    ['text/plain', 'a@b.co', 'text/plain'],
    ['malformed JSON', '{not json', 'application/json'],
  ])('400 email_invalid JSON for %s', async (_n, body, ct) => {
    const res = await removeEmail(req(body, ct), deps());
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ ok: false, code: 'email_invalid' });
    expectApiHeaders(res);
  });

  it('500 server_error when the DB throws, without logging the address', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const broken = { prepare: () => { throw new Error('boom a@b.co'); } } as unknown as D1Database;
    const res = await removeEmail(req(good('a@b.co')), deps({ db: broken }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, code: 'server_error' });
    expectApiHeaders(res);
    expect(JSON.stringify([err.mock.calls, log.mock.calls])).not.toContain('a@b.co');
  });

  it('needs no consent field', async () => {
    await seed();
    const res = await removeEmail(req(good('a@b.co')), deps());
    expect(res.status).toBe(200);
  });
});
