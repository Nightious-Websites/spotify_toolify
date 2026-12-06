import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { copy, legal } from '../src/config/site';
import { ipBucket, joinWaitlist, type FormDeps } from '../src/lib/waitlist';

const limiter = (success = true) => ({ limit: async () => ({ success }) });
const deps = (over: Partial<FormDeps> = {}): FormDeps => ({
  db: env.DB,
  limiter: limiter(),
  secret: env.TURNSTILE_SECRET_KEY,
  hostnames: env.TURNSTILE_HOSTNAMES,
  ...over,
});
const req = (body: unknown, contentType = 'application/json') =>
  new Request('http://x/api/waitlist', {
    method: 'POST',
    headers: { 'content-type': contentType },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });
const good = (over: Record<string, unknown> = {}) => ({
  email: 'a@b.co',
  consent: true,
  'cf-turnstile-response': 'XXXX.DUMMY.TOKEN.XXXX',
  ...over,
});
type Row = { email: string; consent_at: string; consent_version: string };
const rows = async () => (await env.DB.prepare('SELECT * FROM waitlist').all<Row>()).results;

let fetchSpy: ReturnType<typeof vi.spyOn>;
const siteverify = (body: object = { success: true, hostname: 'example.com' }) =>
  (fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json(body)));

beforeEach(async () => {
  await env.DB.exec('DELETE FROM waitlist');
  siteverify();
});
afterEach(() => vi.restoreAllMocks());

describe('joinWaitlist', () => {
  it('stores a normalised row with a server-written consent record', async () => {
    const res = await joinWaitlist(req(good({ email: ' A@B.co ' })), deps());
    expect(res.status).toBe(200);
    expect(await res.text()).toBe('{"ok":true}');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(res.headers.has('set-cookie')).toBe(false);
    const [row] = await rows();
    expect(row!.email).toBe('a@b.co');
    expect(row!.consent_at).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/);
    expect(row!.consent_version).toBe(legal.consentVersion);
  });

  it('ignores consent_at and consent_version sent by the client', async () => {
    await joinWaitlist(req(good({ consent_at: '1999-01-01T00:00:00.000Z', consent_version: 'forged' })), deps());
    const [row] = await rows();
    expect(row!.consent_at).not.toContain('1999');
    expect(row!.consent_version).toBe(legal.consentVersion);
  });

  it('treats padded and re-cased duplicates as one address and keeps the first consent record', async () => {
    const first = await joinWaitlist(req(good({ email: ' A@B.co ' })), deps());
    const [before] = await rows();
    await new Promise((r) => setTimeout(r, 5));
    const second = await joinWaitlist(req(good({ email: 'a@b.co' })), deps());
    expect(second.status).toBe(first.status);
    expect(await second.text()).toBe(await first.clone().text());
    const after = await rows();
    expect(after).toHaveLength(1);
    expect(after[0]).toEqual(before);
  });

  it('keeps exactly one row when two signups for one address race', async () => {
    const [a, b] = await Promise.all([
      joinWaitlist(req(good()), deps()),
      joinWaitlist(req(good({ email: 'A@b.CO' })), deps()),
    ]);
    expect([a.status, b.status]).toEqual([200, 200]);
    expect(await a.text()).toBe('{"ok":true}');
    expect(await b.text()).toBe('{"ok":true}');
    expect(await rows()).toHaveLength(1);
  });

  it.each([
    ['empty string', good({ email: '' })],
    ['whitespace only', good({ email: '   ' })],
    ['null email', good({ email: null })],
    ['missing email', { consent: true, 'cf-turnstile-response': 't' }],
    ['255-char email', good({ email: `${'a'.repeat(243)}@example.com` })],
    ['JSON array body', []],
    ['empty object', {}],
    ['malformed JSON', '{not json'],
  ])('400 email_invalid and no row for %s', async (_n, body) => {
    const res = await joinWaitlist(req(body), deps());
    expect(res.status).toBe(400);
    expect(res.headers.get('content-type')).toBe('application/json');
    expect(await res.text()).toBe('{"ok":false,"code":"email_invalid"}');
    expect(await rows()).toHaveLength(0);
  });

  it('400 email_invalid JSON for a text/plain body', async () => {
    const res = await joinWaitlist(req('a@b.co', 'text/plain'), deps());
    expect(res.status).toBe(400);
    expect(res.headers.get('content-type')).toBe('application/json');
    expect(await res.text()).toBe('{"ok":false,"code":"email_invalid"}');
  });

  it('413 email_invalid for an oversized body, declared or not, before siteverify', async () => {
    const big = JSON.stringify(good({ pad: 'x'.repeat(5000) }));
    const declared = new Request('http://x/api/waitlist', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': String(big.length) },
      body: big,
    });
    // A lying header proves the header check runs before the body is read.
    const lying = new Request('http://x/api/waitlist', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'content-length': '99999' },
      body: JSON.stringify(good()),
    });
    for (const r of [declared, lying, req(big)]) {
      const res = await joinWaitlist(r, deps());
      expect(res.status).toBe(413);
      expect(await res.json()).toEqual({ ok: false, code: 'email_invalid' });
    }
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await rows()).toHaveLength(0);
  });

  it('accepts application/json with a charset parameter, any case', async () => {
    const res = await joinWaitlist(req(good(), 'Application/JSON; charset=utf-8'), deps());
    expect(res.status).toBe(200);
  });

  it.each(['text/plain; x=application/json', 'application/jsonp', 'text/plain', 'application/json-x'])(
    '400 email_invalid for content-type %s',
    async (ct) => {
      const res = await joinWaitlist(req(good(), ct), deps());
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ ok: false, code: 'email_invalid' });
      expect(await rows()).toHaveLength(0);
    },
  );

  it.each([['false', false], ['missing', undefined], ['the string "true"', 'true']])(
    '400 consent_required and no row when consent is %s',
    async (_n, consent) => {
      const res = await joinWaitlist(req(good({ consent })), deps());
      expect(res.status).toBe(400);
      expect(await res.json()).toEqual({ ok: false, code: 'consent_required' });
      expect(await rows()).toHaveLength(0);
    },
  );

  it('403 turnstile_failed and no row when siteverify says success false', async () => {
    siteverify({ success: false });
    const res = await joinWaitlist(req(good()), deps());
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, code: 'turnstile_failed' });
    expect(await rows()).toHaveLength(0);
  });

  it('403 turnstile_failed for a hostname outside TURNSTILE_HOSTNAMES', async () => {
    siteverify({ success: true, hostname: 'evil.test' });
    const res = await joinWaitlist(req(good()), deps());
    expect(res.status).toBe(403);
    expect(await rows()).toHaveLength(0);
  });

  it('403 turnstile_failed without a token, never reaching siteverify', async () => {
    const res = await joinWaitlist(req(good({ 'cf-turnstile-response': undefined })), deps());
    expect(res.status).toBe(403);
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('429 rate_limited before siteverify when the limiter refuses', async () => {
    const res = await joinWaitlist(req(good()), deps({ limiter: limiter(false) }));
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ ok: false, code: 'rate_limited' });
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(await rows()).toHaveLength(0);
  });

  it('500 server_error when the DB throws, without logging the address', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const broken = {
      prepare: () => {
        throw new Error('boom a@b.co');
      },
    } as unknown as D1Database;
    const res = await joinWaitlist(req(good()), deps({ db: broken }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, code: 'server_error' });
    expect(JSON.stringify([err.mock.calls, log.mock.calls])).not.toContain('a@b.co');
  });
});

describe('consent record pairing', () => {
  // Bump legal.consentVersion whenever the consent sentence or the privacy scope changes, then update both literals here.
  it('names the exact consent sentence and its version together', () => {
    expect(copy.updates.consent).toBe('Email me when Toolify launches new tools.');
    expect(legal.consentVersion).toBe('2026-12-v2');
  });
});

describe('ipBucket', () => {
  it('leaves IPv4 and the local fallback alone', () => {
    expect(ipBucket('203.0.113.9')).toBe('203.0.113.9');
    expect(ipBucket(null)).toBe('local');
  });

  it('maps every IPv6 address in one /64 to one bucket, in any notation', () => {
    const one = ipBucket('2001:db8:abcd:12::1');
    expect(one).toBe('2001:db8:abcd:12::/64');
    expect(ipBucket('2001:0DB8:abcd:0012:ffff:ffff:ffff:ffff')).toBe(one);
    expect(ipBucket('2001:db8:abcd:12:1:2:3:4')).toBe(one);
    expect(ipBucket('2001:db8:abcd:13::1')).not.toBe(one);
  });

  it('handles :: at the start, middle and end', () => {
    expect(ipBucket('::1')).toBe('0:0:0:0::/64');
    expect(ipBucket('2001:db8::')).toBe('2001:db8:0:0::/64');
    expect(ipBucket('fe80::1:2:3:4')).toBe('fe80:0:0:0::/64');
  });

  it('keys the limiter with the bucket, one prefix per route', async () => {
    const keys: string[] = [];
    const spyLimiter = { limit: async (o: { key: string }) => (keys.push(o.key), { success: true }) };
    const r = new Request('http://x/api/waitlist', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'cf-connecting-ip': '2001:db8:abcd:12::7' },
      body: JSON.stringify(good()),
    });
    await joinWaitlist(r, deps({ limiter: spyLimiter }));
    expect(keys).toEqual(['waitlist:2001:db8:abcd:12::/64']);
  });
});
