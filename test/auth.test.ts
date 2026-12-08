import { env } from 'cloudflare:workers';
import { getMigrations } from 'better-auth/db/migration';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { auth } from '../src/lib/auth';
import { handleAuth } from '../src/lib/auth-gate';
import { sendMail, stubSent } from '../src/lib/mail';
import { authDeps, authPost, sendBody, sendCode, SEND, sessionCookieFor, siteverifyOk, truncate, VERIFY, verifyBody } from './helpers/seed';

// Wraps the real sender so one test can make it slow; the mock applies to auth.ts too.
const slow = vi.hoisted(() => ({ delayMs: 0, delivered: false }));
vi.mock('../src/lib/mail', async (original) => {
  const real = await original<typeof import('../src/lib/mail')>();
  return {
    ...real,
    sendMail: async (...args: Parameters<typeof real.sendMail>) => {
      if (slow.delayMs) {
        await new Promise((r) => setTimeout(r, slow.delayMs));
        slow.delivered = true;
      }
      return real.sendMail(...args);
    },
  };
});

beforeEach(async () => {
  siteverifyOk();
  await truncate(env.DB, ['session', 'account', 'verification', 'user', 'rate_counter']);
});
afterEach(() => vi.restoreAllMocks());

const verify = (email: string, otp: string, over: Record<string, unknown> = {}) =>
  handleAuth(authPost(VERIFY, verifyBody(email, otp, over)), authDeps());
const count = async (table: string) => (await env.DB.prepare(`SELECT count(*) AS c FROM "${table}"`).first<{ c: number }>())!.c;

describe('tracer: sign in with an emailed code (P1)', () => {
  it('sends a code, refuses a wrong one, and a right one sets the session cookie', async () => {
    const otp = await sendCode('tracer@example.com');
    expect(otp).toMatch(/^\d{6}$/);
    const wrong = await verify('tracer@example.com', otp === '000000' ? '111111' : '000000');
    expect(wrong.status).toBe(400);
    expect(((await wrong.json()) as { code: string }).code).toBe('INVALID_OTP');

    const res = await verify('tracer@example.com', otp);
    expect(res.status).toBe(200);
    const cookie = res.headers.getSetCookie().find((c) => c.startsWith('__Secure-toolify.session_token='))!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/SameSite=Lax/i);

    const session = await auth.api.getSession({ headers: new Headers({ cookie: cookie.split(';')[0]! }) });
    expect(session?.user.email).toBe('tracer@example.com');
    const stamp = (session!.user as { ageConfirmedAt?: string }).ageConfirmedAt!;
    expect(new Date(stamp).toISOString()).toBe(stamp);
  });

  it('stores server time, not a client-sent ageConfirmedAt', async () => {
    const otp = await sendCode('stamp@example.com');
    const res = await verify('stamp@example.com', otp, { ageConfirmedAt: '1999-01-01T00:00:00.000Z' });
    expect(res.status).toBe(200);
    const row = await env.DB.prepare('SELECT ageConfirmedAt FROM "user" WHERE email = ?').bind('stamp@example.com').first<{ ageConfirmedAt: string }>();
    expect(row!.ageConfirmedAt.startsWith('1999')).toBe(false);
    expect(Date.now() - Date.parse(row!.ageConfirmedAt)).toBeLessThan(60_000);
  });

  it('the otp mail names the code, the minutes and ends with the origin-bound line', async () => {
    const otp = await sendCode('line@example.com');
    const msg = stubSent.findLast((m) => m.to === 'line@example.com')!;
    expect(msg.text).toContain('10 minutes');
    expect(msg.text.trim().split('\n').at(-1)).toBe(`@toolify.services #${otp}`);
  });
});

describe('otp mail locale (B-02)', () => {
  const sendWith = async (email: string, headers: Record<string, string>) => {
    const before = stubSent.length;
    const res = await handleAuth(authPost(SEND, sendBody(email), headers), authDeps());
    expect(res.status).toBe(200);
    return vi.waitFor(() => {
      const m = stubSent.slice(before).findLast((x) => x.to === email);
      if (!m) throw new Error('no mail yet');
      return m;
    });
  };

  it('Accept-Language en-XA under the draft switch sends the code mail in the pseudo-locale', async () => {
    const m = await sendWith('xa@example.com', { 'accept-language': 'en-XA' });
    expect(m.subject).toMatch(/^⟦.*⟧$/);
    expect(m.text.trim().split('\n').at(-1)).toMatch(/^@toolify\.services #\d{6}$/);
  });

  it('no header sends English', async () => {
    const m = await sendWith('plain@example.com', {});
    expect(m.subject).toBe('Your Toolify sign-in code');
  });
});

describe('spike checks', () => {
  it('P2: the sixth wrong code against one OTP answers TOO_MANY_ATTEMPTS', async () => {
    const email = 'brute@example.com';
    const otp = await sendCode(email);
    const wrong = otp === '000000' ? '111111' : '000000';
    const codes: string[] = [];
    for (let i = 0; i < 6; i++) codes.push(((await (await verify(email, wrong)).json()) as { code: string }).code);
    expect(codes.slice(0, 5)).toEqual(Array(5).fill('INVALID_OTP'));
    expect(codes[5]).toBe('TOO_MANY_ATTEMPTS');
  });

  it('P3: after the migrations Better Auth has nothing to create or add', async () => {
    const m = await getMigrations(auth.options);
    expect(m.toBeCreated).toEqual([]);
    expect(m.toBeAdded).toEqual([]);
  });

  it('P7: the send answers before a slow mail transport resolves', async () => {
    slow.delayMs = 2000;
    slow.delivered = false;
    const started = Date.now();
    const res = await handleAuth(authPost(SEND, sendBody('slow@example.com')), authDeps());
    slow.delayMs = 0;
    expect(res.status).toBe(200);
    expect(Date.now() - started).toBeLessThan(1500);
    expect(slow.delivered).toBe(false);
  });

  it('enumeration: a known and an unknown address get the same status and bytes', async () => {
    const otp = await sendCode('known@example.com');
    expect((await verify('known@example.com', otp)).status).toBe(200);
    const a = await handleAuth(authPost(SEND, sendBody('known@example.com')), authDeps());
    const b = await handleAuth(authPost(SEND, sendBody('unknown@example.com')), authDeps());
    expect(a.status).toBe(b.status);
    expect(await a.text()).toBe(await b.text());
  });

  it('replay: the same code twice gives 200 then 400, one user and one session', async () => {
    const otp = await sendCode('replay@example.com');
    expect((await verify('replay@example.com', otp)).status).toBe(200);
    expect((await verify('replay@example.com', otp)).status).toBe(400);
    expect(await count('user')).toBe(1);
    expect(await count('session')).toBe(1);
  });

  it('concurrency: two parallel verifies with the same code yield exactly one 200', async () => {
    const otp = await sendCode('race@example.com');
    const [a, b] = await Promise.all([verify('race@example.com', otp), verify('race@example.com', otp)]);
    expect([a.status, b.status].sort()).toEqual([200, 400]);
    expect(await count('user')).toBe(1);
  });
});

describe('fixtures', () => {
  it('sessionCookieFor returns a cookie that resolves to the user', async () => {
    const cookie = await sessionCookieFor('fixture@example.com');
    const session = await auth.api.getSession({ headers: new Headers({ cookie }) });
    expect(session?.user.email).toBe('fixture@example.com');
  });

  it('sendMail stub records the message; a transport without its token reports unconfigured', async () => {
    const msg = { to: 'x@example.com', subject: 's', text: 't', kind: 'otp' as const };
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await sendMail(msg, { ...env, MAIL_PRIMARY: 'stub' })).toEqual({ ok: true, transport: 'stub' });
    expect(log.mock.calls[0]![0]).toMatch(/^MAIL_STUB \{/);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await sendMail(msg, { ...env, MAIL_PRIMARY: 'qbox', QBOX_SEND_TOKEN: undefined })).toEqual({ ok: false, transport: 'qbox' });
  });
});
