import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAuth } from '../src/lib/auth-gate';
import { OTP_SENDS_PER_EMAIL_HOUR, OTP_SENDS_PER_IP_HOUR, OTP_VERIFY_FAILS_PER_EMAIL_HOUR } from '../src/config/finder';
import { canonicalEmail, tombstoneHash } from '../src/lib/dal/account';
import { stubSent } from '../src/lib/mail';
import { authDeps, authPost, banUser, createUser, openLimiter, ORIGIN, SEND, sendBody, siteverifyOk, truncate, VERIFY, verifyBody } from './helpers/seed';

// A fake Better Auth: records what reaches it. The wrapper must refuse before it is ever called.
const handler = vi.fn(async (r: Request) => Response.json({ success: true, body: await r.text() }));
const run = (request: Request) => handleAuth(request, authDeps({ authHandler: handler }));
const SIGN_OUT = '/api/auth/sign-out';

beforeEach(async () => {
  handler.mockClear();
  siteverifyOk();
  await truncate(env.DB, ['rate_counter']);
});
afterEach(() => vi.restoreAllMocks());

describe('P6: the wrapper refuses before Better Auth runs', () => {
  const form = (path: string, body: string) =>
    new Request(`${ORIGIN}${path}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body });

  it.each<[string, () => Request, number, string]>([
    ['missing ageConfirmed on send', () => authPost(SEND, sendBody('a@example.com', { ageConfirmed: undefined })), 400, 'age_required'],
    ['ageConfirmed "true" (a string) on send', () => authPost(SEND, sendBody('a@example.com', { ageConfirmed: 'true' })), 400, 'age_required'],
    ['missing ageConfirmed on verify', () => authPost(VERIFY, { email: 'a@example.com', otp: '123456' }), 400, 'age_required'],
    ['ageConfirmed "true" (a string) on verify', () => authPost(VERIFY, { email: 'a@example.com', otp: '123456', ageConfirmed: 'true' }), 400, 'age_required'],
    ['type email-verification', () => authPost(SEND, sendBody('a@example.com', { type: 'email-verification' })), 400, 'bad_request'],
    ['a form-encoded send', () => form(SEND, 'email=a%40example.com&type=sign-in&ageConfirmed=true'), 400, 'bad_request'],
    ['a JSON array body', () => authPost(SEND, '[1,2,3]'), 400, 'bad_request'],
    ['a body over 4,096 bytes', () => authPost(SEND, sendBody('a@example.com', { pad: 'x'.repeat(4100) })), 413, 'bad_request'],
    ['an invalid email', () => authPost(SEND, sendBody('not-an-email')), 400, 'email_invalid'],
    ['a verify without a string otp', () => authPost(VERIFY, { email: 'a@example.com', otp: 123456, ageConfirmed: true }), 400, 'bad_request'],
    ['a sign-out with a body', () => authPost(SIGN_OUT, { sneaky: true }), 400, 'bad_request'],
  ])('%s', async (_name, build, status, code) => {
    const res = await run(build());
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ ok: false, code });
    expect(handler).not.toHaveBeenCalled();
  });

  it('a failed Turnstile check on send is 403 turnstile_failed', async () => {
    vi.restoreAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ success: false }));
    const res = await run(authPost(SEND, sendBody('a@example.com')));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, code: 'turnstile_failed' });
    expect(handler).not.toHaveBeenCalled();
  });

  it.each([
    ['POST', '/api/auth/email-otp/check-verification-otp'],
    ['POST', '/api/auth/email-otp/verify-email'],
    ['POST', '/api/auth/email-otp/request-password-reset'],
    ['POST', '/api/auth/sign-in/magic-link'],
    ['GET', '/api/auth/get-session'],
    ['GET', '/api/auth/ok'],
    ['GET', SEND],
  ])('%s %s is a 404 with an empty body', async (method, path) => {
    const res = await run(new Request(`${ORIGIN}${path}`, { method, headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: method === 'GET' ? null : '{}' }));
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(handler).not.toHaveBeenCalled();
  });

  it('refusals carry the JSON hardening headers and never a cookie', async () => {
    const refusals = [
      await run(authPost(SEND, '[]')),
      await run(authPost(SEND, sendBody('a@example.com', { ageConfirmed: false }))),
      await run(authPost('/api/auth/sign-in/magic-link', {})),
    ];
    for (const res of refusals) {
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('set-cookie')).toBeNull();
    }
    expect(refusals[0]!.headers.get('content-type')).toBe('application/json');
  });
});

describe('what reaches Better Auth', () => {
  it('send forwards only email and type, with the email NFKC-normalised and lower-cased', async () => {
    // Fullwidth "ＡＢＣ@Example.COM" folds to "abc@example.com".
    const res = await run(authPost(SEND, sendBody('  ＡＢＣ@Example.COM ', { ageConfirmedAt: '1999-01-01', extra: 1 })));
    expect(res.status).toBe(200);
    expect(JSON.parse(((await res.json()) as { body: string }).body)).toEqual({ email: 'abc@example.com', type: 'sign-in' });
  });

  it('verify forwards only email and otp', async () => {
    const res = await run(authPost(VERIFY, verifyBody('A@Example.com', '123456', { ageConfirmedAt: '1999-01-01', name: 'x' })));
    expect(JSON.parse(((await res.json()) as { body: string }).body)).toEqual({ email: 'a@example.com', otp: '123456' });
  });

  it('keeps the caller headers (origin, cookie) and drops the stale content-length', async () => {
    await run(authPost(VERIFY, verifyBody('a@example.com', '123456'), { cookie: 'k=v' }));
    const forwarded = handler.mock.calls[0]![0];
    expect(forwarded.headers.get('origin')).toBe(ORIGIN);
    expect(forwarded.headers.get('cookie')).toBe('k=v');
    expect(forwarded.headers.get('content-type')).toBe('application/json');
  });
});

describe('sign-out', () => {
  it('form mode answers 303 to the sign-in page and carries every set-cookie Better Auth returned', async () => {
    const headers = new Headers({ 'content-type': 'application/json' });
    headers.append('set-cookie', 'a=; Max-Age=0; Path=/');
    headers.append('set-cookie', 'b=; Max-Age=0; Path=/');
    const res = await handleAuth(
      new Request(`${ORIGIN}${SIGN_OUT}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body: '' }),
      authDeps({ authHandler: async () => new Response('{"success":true}', { headers }) }),
    );
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/finder/sign-in?status=signedOut');
    expect(res.headers.getSetCookie()).toEqual(['a=; Max-Age=0; Path=/', 'b=; Max-Age=0; Path=/']);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('JSON mode with an empty object passes Better Auth its answer unchanged', async () => {
    const res = await run(authPost(SIGN_OUT, '{}'));
    expect(res.status).toBe(200);
    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0]![0].headers.get('content-type')).toBeNull();
  });

  it('an unexpected throw answers 500 server_error and logs only the error name', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleAuth(authPost(SEND, sendBody('secret-address@example.com')), authDeps({ authHandler: async () => { throw new TypeError('secret-address@example.com 123456'); } }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, code: 'server_error' });
    expect(err.mock.calls).toEqual([['auth_gate_error', 'TypeError']]);
  });
});

// D-02, D-10, RESEARCH Pitfall 4: the per-address limits run after Turnstile (WR-01) and before Better Auth; a refusal sends nothing.
describe('OTP send limits', () => {
  const ip = (n: number) => ({ 'cf-connecting-ip': `203.0.113.${n}` });
  const send = (email: string, deps = authDeps({ authHandler: handler }), headers: Record<string, string> = ip(1)) =>
    handleAuth(authPost(SEND, sendBody(email), headers), deps);
  const turnstileCalls = () => vi.mocked(fetch).mock.calls.length;
  const expectRefused = async (res: Response, status: number, code: string) => {
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ ok: false, code });
  };

  it('with the real OTP_EMAIL binding a second send to one address inside 60 s is 429; another address is unaffected', async () => {
    const deps = authDeps({ authHandler: handler, otpEmail: env.OTP_EMAIL });
    const who = `cool-${crypto.randomUUID()}@example.com`;
    expect((await send(who, deps)).status).toBe(200);
    const calls = handler.mock.calls.length;
    await expectRefused(await send(who, deps), 429, 'rate_limited');
    expect(handler.mock.calls.length).toBe(calls);
    expect((await send(`other-${crypto.randomUUID()}@example.com`, deps)).status).toBe(200);
  });

  it('the per-IP burst refuses a send and a verify before anything else runs', async () => {
    const deps = authDeps({ authHandler: handler, otpIp: { limit: async () => ({ success: false }) } });
    await expectRefused(await send('a@example.com', deps), 429, 'rate_limited');
    await expectRefused(await handleAuth(authPost(VERIFY, verifyBody('a@example.com', '123456')), deps), 429, 'rate_limited');
    expect(handler).not.toHaveBeenCalled();
    expect(turnstileCalls()).toBe(0);
  });

  it(`the ${OTP_SENDS_PER_EMAIL_HOUR + 1}th send to one address in an hour is 429, and it never reaches Better Auth`, async () => {
    for (let i = 0; i < OTP_SENDS_PER_EMAIL_HOUR; i++) expect((await send('hour@example.com')).status).toBe(200);
    const calls = handler.mock.calls.length;
    await expectRefused(await send('hour@example.com'), 429, 'rate_limited');
    expect(handler.mock.calls.length).toBe(calls);
    expect((await send('fresh@example.com')).status).toBe(200);
  });

  it(`the ${OTP_SENDS_PER_IP_HOUR + 1}st send from one IP bucket in an hour is 429; another bucket is unaffected`, async () => {
    for (let i = 0; i < OTP_SENDS_PER_IP_HOUR; i++) expect((await send(`ip${i}@example.com`)).status).toBe(200);
    await expectRefused(await send('ip-over@example.com'), 429, 'rate_limited');
    expect((await send('ip-over@example.com', undefined, ip(2))).status).toBe(200);
  });

  it('at the global hourly ceiling the next send is 503 send_busy', async () => {
    const deps = authDeps({ authHandler: handler, globalHourlyMax: 2 });
    expect((await send('g1@example.com', deps, ip(1))).status).toBe(200);
    expect((await send('g2@example.com', deps, ip(2))).status).toBe(200);
    const calls = handler.mock.calls.length;
    await expectRefused(await send('g3@example.com', deps, ip(3)), 503, 'send_busy');
    expect(handler.mock.calls.length).toBe(calls);
  });

  it('counters reset in the next hour (the injected clock)', async () => {
    let now = new Date('2026-12-06T10:30:00Z');
    const deps = authDeps({ authHandler: handler, now: () => now });
    for (let i = 0; i < OTP_SENDS_PER_EMAIL_HOUR; i++) await send('clock@example.com', deps);
    await expectRefused(await send('clock@example.com', deps), 429, 'rate_limited');
    now = new Date('2026-12-06T11:00:00Z');
    expect((await send('clock@example.com', deps)).status).toBe(200);
  });

  it('stores HMAC digests, never the raw email or IP, as counter keys', async () => {
    await send('Digest.Me@example.com', undefined, { 'cf-connecting-ip': '198.51.100.77' });
    const { results } = await env.DB.prepare('SELECT key FROM rate_counter').all<{ key: string }>();
    expect(results.length).toBeGreaterThan(0);
    for (const { key } of results) {
      expect(key).toMatch(/^(otp:global|[a-z]+:[0-9a-f]{32})$/);
      expect(key).not.toContain('digest');
      expect(key).not.toContain('198.51.100.77');
    }
  });
});

describe('OTP verify lock', () => {
  const wrong = (code: string, status = 400) => vi.fn(async () => Response.json({ code, message: 'no' }, { status }));
  const verify = (email: string, deps = authDeps({ authHandler: wrong('INVALID_OTP') })) =>
    handleAuth(authPost(VERIFY, verifyBody(email, '000000')), deps);

  it(`after ${OTP_VERIFY_FAILS_PER_EMAIL_HOUR} failed codes for one email the next verify is 429 and Better Auth is not called`, async () => {
    const bad = wrong('INVALID_OTP');
    const deps = authDeps({ authHandler: bad });
    for (let i = 0; i < OTP_VERIFY_FAILS_PER_EMAIL_HOUR; i++) expect((await verify('lock@example.com', deps)).status).toBe(400);
    const res = await verify('lock@example.com', deps);
    expect(res.status).toBe(429);
    expect(await res.json()).toEqual({ ok: false, code: 'rate_limited' });
    expect(bad).toHaveBeenCalledTimes(OTP_VERIFY_FAILS_PER_EMAIL_HOUR);
    expect((await verify('someone-else@example.com', deps)).status).toBe(400);
  });

  it('TOO_MANY_ATTEMPTS counts as a failure too', async () => {
    const deps = authDeps({ authHandler: wrong('TOO_MANY_ATTEMPTS', 403) });
    for (let i = 0; i < OTP_VERIFY_FAILS_PER_EMAIL_HOUR; i++) await verify('many@example.com', deps);
    expect((await verify('many@example.com', deps)).status).toBe(429);
  });

  it('a successful sign-in and an unrelated error do not count', async () => {
    const ok = vi.fn(async () => Response.json({ token: 't' }));
    const other = vi.fn(async () => Response.json({ code: 'SOMETHING_ELSE' }, { status: 400 }));
    for (let i = 0; i < OTP_VERIFY_FAILS_PER_EMAIL_HOUR + 2; i++) {
      expect((await verify('fine@example.com', authDeps({ authHandler: ok }))).status).toBe(200);
      expect((await verify('fine@example.com', authDeps({ authHandler: other }))).status).toBe(400);
    }
  });

  it('the failure count resets in the next hour', async () => {
    let now = new Date('2026-12-06T10:59:00Z');
    const deps = authDeps({ authHandler: wrong('INVALID_OTP'), now: () => now });
    for (let i = 0; i < OTP_VERIFY_FAILS_PER_EMAIL_HOUR; i++) await verify('later@example.com', deps);
    expect((await verify('later@example.com', deps)).status).toBe(429);
    now = new Date('2026-12-06T11:00:00Z');
    expect((await verify('later@example.com', deps)).status).toBe(400);
  });

  it('the open limiter default admits (guard against a test helper that always refuses)', async () => {
    expect(await openLimiter().limit({ key: 'k' })).toEqual({ success: true });
  });
});

describe('banned sign-ins are refused silently (SAFE-01, T-02-61)', () => {
  const mailed = () => stubSent.length;
  const settle = () => new Promise((r) => setTimeout(r, 50)); // the real sender runs under waitUntil
  const bytes = async (res: Response) => ({ status: res.status, type: res.headers.get('content-type'), body: new Uint8Array(await res.arrayBuffer()), cookie: res.headers.get('set-cookie') });

  beforeEach(() => truncate(env.DB, ['tombstone', 'account_state', 'session', 'verification']));

  it('a send for a banned account answers the bytes of a normal send, sends nothing and never reaches Better Auth', async () => {
    const normal = await bytes(await handleAuth(authPost(SEND, sendBody('normal-send@example.com')), authDeps())); // the real handler
    expect(normal.status).toBe(200);
    await settle();

    const id = await createUser(env.DB, { email: 'banned-user@example.com' });
    await banUser(env.DB, id);
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const before = mailed();
    // Case and width variants of the address are the same person.
    const res = await bytes(await handleAuth(authPost(SEND, sendBody(' Banned-User@Example.COM ')), authDeps({ authHandler: handler })));
    await handleAuth(authPost(SEND, sendBody('ｂａｎｎｅｄ-ｕｓｅｒ@example.com')), authDeps({ authHandler: handler }));
    await settle();

    expect(res).toEqual(normal);
    expect(handler).not.toHaveBeenCalled();
    expect(mailed()).toBe(before);
    expect(log.mock.calls).toEqual([['auth:banned-send'], ['auth:banned-send']]);
  });

  it('a banned account gets no mail from the real handler either', async () => {
    const id = await createUser(env.DB, { email: 'banned-real@example.com' });
    await banUser(env.DB, id);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const before = mailed();
    expect((await handleAuth(authPost(SEND, sendBody('banned-real@example.com')), authDeps())).status).toBe(200);
    await settle();
    expect(mailed()).toBe(before);
  });

  it('an address whose tombstone is banned is refused the same way; an unbanned tombstone sends normally', async () => {
    const at = new Date().toISOString();
    await env.DB.batch([
      env.DB.prepare('INSERT INTO tombstone (email_hmac, banned, created_at) VALUES (?, 1, ?)').bind(await tombstoneHash(env.TOMBSTONE_HMAC_KEY, 'gone-banned@example.com'), at),
      env.DB.prepare('INSERT INTO tombstone (email_hmac, banned, created_at) VALUES (?, 0, ?)').bind(await tombstoneHash(env.TOMBSTONE_HMAC_KEY, 'gone-fine@example.com'), at),
    ]);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const normal = await bytes(await handleAuth(authPost(SEND, sendBody('someone-new@example.com')), authDeps({ authHandler: (r) => handler(r) })));
    handler.mockClear();

    const banned = await bytes(await handleAuth(authPost(SEND, sendBody('Gone-Banned@example.com')), authDeps({ authHandler: handler })));
    expect(handler).not.toHaveBeenCalled();
    // The fake handler answers JSON with the forwarded body, so only status and type are comparable here; the byte test above uses the real one.
    expect([banned.status, banned.type]).toEqual([normal.status, normal.type]);

    await handleAuth(authPost(SEND, sendBody('gone-fine@example.com')), authDeps({ authHandler: handler }));
    expect(handler).toHaveBeenCalledOnce();
  });

  it('the refusal still counts against the send limits', async () => {
    const id = await createUser(env.DB, { email: 'banned-limit@example.com' });
    await banUser(env.DB, id);
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (let i = 0; i < OTP_SENDS_PER_EMAIL_HOUR; i++) await handleAuth(authPost(SEND, sendBody('banned-limit@example.com')), authDeps({ authHandler: handler }));
    const res = await handleAuth(authPost(SEND, sendBody('banned-limit@example.com')), authDeps({ authHandler: handler }));
    expect(res.status).toBe(429);
  });
});

// WR-01, WR-02: a script with no solved check spends nothing and learns nothing, whatever the address.
describe('Turnstile comes before the per-address counters and the ban check', () => {
  const failing = () => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ success: false }));
  const bytes = async (res: Response) => ({ status: res.status, type: res.headers.get('content-type'), body: new Uint8Array(await res.arrayBuffer()) });
  const counters = async () => (await env.DB.prepare('SELECT count(*) AS n FROM rate_counter').first<{ n: number }>())!.n;

  beforeEach(() => truncate(env.DB, ['tombstone', 'account_state', 'session', 'verification', 'user']));

  it('a send with a bad token spends no email, IP-hour or global counter and never touches the email burst', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    failing();
    const email = { calls: 0, limit: async () => (email.calls++, { success: true }) };
    const deps = authDeps({ authHandler: handler, otpEmail: email });
    for (let i = 0; i < OTP_SENDS_PER_EMAIL_HOUR + 2; i++) {
      const res = await handleAuth(authPost(SEND, sendBody('victim@example.com'), { 'cf-connecting-ip': '203.0.113.9' }), deps);
      expect(res.status).toBe(403);
    }
    expect(await counters()).toBe(0);
    expect(email.calls).toBe(0);
    // so the victim's own, solved send still works
    siteverifyOk();
    expect((await handleAuth(authPost(SEND, sendBody('victim@example.com'), { 'cf-connecting-ip': '203.0.113.9' }), deps)).status).toBe(200);
  });

  it('a bad token answers the same bytes for a banned and an unbanned address', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    failing();
    await banUser(env.DB, await createUser(env.DB, { email: 'banned-probe@example.com' }));
    const banned = await bytes(await handleAuth(authPost(SEND, sendBody('banned-probe@example.com')), authDeps({ authHandler: handler })));
    const free = await bytes(await handleAuth(authPost(SEND, sendBody('free-probe@example.com')), authDeps({ authHandler: handler })));
    expect(banned.status).toBe(403);
    expect(banned).toEqual(free);
    const none = await bytes(await handleAuth(authPost(SEND, sendBody('no-token@example.com', { 'cf-turnstile-response': undefined })), authDeps({ authHandler: handler })));
    expect(none).toEqual(free);
  });

  it('a verify with a bad token is 403, never reaches Better Auth and spends no failure count', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    failing();
    const bad = vi.fn(async () => Response.json({ code: 'INVALID_OTP' }, { status: 400 }));
    const deps = authDeps({ authHandler: bad });
    for (let i = 0; i < OTP_VERIFY_FAILS_PER_EMAIL_HOUR + 2; i++) {
      const res = await handleAuth(authPost(VERIFY, verifyBody('victim@example.com', '000000')), deps);
      expect(res.status).toBe(403);
      expect(await res.json()).toEqual({ ok: false, code: 'turnstile_failed' });
    }
    expect(bad).not.toHaveBeenCalled();
    expect(await counters()).toBe(0);
    siteverifyOk();
    expect((await handleAuth(authPost(VERIFY, verifyBody('victim@example.com', '000000')), deps)).status).toBe(400); // not rate_limited
  });
});

// IN-03: one mailbox is one key for the counters, the ban and the tombstone; the address a code is delivered to is never rewritten.
describe('plus-tag canonicalisation', () => {
  it('canonicalEmail lower-cases, folds and drops +tag on every domain, and leaves tag-free addresses alone', () => {
    expect(canonicalEmail('A+one@Gmail.com')).toBe('a@gmail.com');
    expect(canonicalEmail('a+x+y@example.org')).toBe('a@example.org');
    expect(canonicalEmail('ｂ+t@example.com')).toBe('b@example.com');
    expect(canonicalEmail('a@example.com')).toBe('a@example.com');
    expect(canonicalEmail('+a@example.com')).toBe('+a@example.com'); // an empty local part would collide every such address
    expect(canonicalEmail('a.b@gmail.com')).not.toBe(canonicalEmail('ab@gmail.com')); // dots are not folded
  });

  it('the same mailbox with different tags shares the send limits and the verify lock', async () => {
    siteverifyOk();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const deps = authDeps({ authHandler: handler });
    for (let i = 0; i < OTP_SENDS_PER_EMAIL_HOUR; i++) expect((await handleAuth(authPost(SEND, sendBody(`tag+${i}@example.com`), { 'cf-connecting-ip': '203.0.113.5' }), deps)).status).toBe(200);
    expect((await handleAuth(authPost(SEND, sendBody('TAG+other@example.com'), { 'cf-connecting-ip': '203.0.113.6' }), deps)).status).toBe(429);
    expect((await handleAuth(authPost(SEND, sendBody('tag@example.com'), { 'cf-connecting-ip': '203.0.113.6' }), deps)).status).toBe(429);

    const wrong = vi.fn(async () => Response.json({ code: 'INVALID_OTP' }, { status: 400 }));
    const bad = authDeps({ authHandler: wrong });
    for (let i = 0; i < OTP_VERIFY_FAILS_PER_EMAIL_HOUR; i++) await handleAuth(authPost(VERIFY, verifyBody(`lock+${i}@example.com`, '000000')), bad);
    expect((await handleAuth(authPost(VERIFY, verifyBody('lock+z@example.com', '000000')), bad)).status).toBe(429);
  });

  it('a ban on one tag, the bare address or a tombstone holds for every tag, and Better Auth is never reached', async () => {
    siteverifyOk();
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    await truncate(env.DB, ['tombstone', 'account_state', 'user']);
    await banUser(env.DB, await createUser(env.DB, { email: 'abuse+first@example.com' }));
    await env.DB.prepare('INSERT INTO tombstone (email_hmac, banned, created_at) VALUES (?, 1, ?)').bind(await tombstoneHash(env.TOMBSTONE_HMAC_KEY, 'gone+x@example.com'), new Date().toISOString()).run();
    for (const who of ['abuse+second@example.com', 'ABUSE@example.com', 'abuse+first@example.com', 'gone@example.com', 'gone+y@example.com']) {
      expect((await handleAuth(authPost(SEND, sendBody(who)), authDeps({ authHandler: handler }))).status).toBe(200);
    }
    expect(handler).not.toHaveBeenCalled();
    // an unrelated address, and a different local part that merely starts the same, still send
    await handleAuth(authPost(SEND, sendBody('abusive+x@example.com')), authDeps({ authHandler: handler }));
    expect(handler).toHaveBeenCalledOnce();
  });

  it('the address Better Auth gets (the delivery address) keeps its +tag', async () => {
    siteverifyOk();
    const res = await handleAuth(authPost(SEND, sendBody('Tag+Kept@Example.com')), authDeps({ authHandler: handler }));
    expect(JSON.parse(((await res.json()) as { body: string }).body)).toEqual({ email: 'tag+kept@example.com', type: 'sign-in' });
  });
});
