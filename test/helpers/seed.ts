import { env } from 'cloudflare:workers';
import { vi } from 'vitest';
import { auth } from '../../src/lib/auth';
import { handleAuth, type AuthDeps } from '../../src/lib/auth-gate';
import { stubSent } from '../../src/lib/mail';

// 02-04 adds post and city fixtures here.
export const ORIGIN = 'https://toolify.services';

export async function truncate(db: D1Database, tables: string[]) {
  // Table names come from test code, never from input.
  await db.batch(tables.map((t) => db.prepare(`DELETE FROM "${t}"`)));
}

export async function createUser(db: D1Database, o: { email: string; ageConfirmedAt?: string }) {
  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  await db
    .prepare('INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) VALUES (?, ?, ?, 1, ?, ?, ?)')
    .bind(id, '', o.email, now, now, o.ageConfirmedAt ?? now)
    .run();
  return id;
}

// Burst limiters that always admit: the real bindings keep state across tests, so only the limit tests pass them in.
export const openLimiter = (): RateLimit => ({ limit: async () => ({ success: true }) });

export const authDeps = (over: Partial<AuthDeps> = {}): AuthDeps => ({
  authHandler: (r) => auth.handler(r),
  secret: env.TURNSTILE_SECRET_KEY,
  hostnames: env.TURNSTILE_HOSTNAMES,
  db: env.DB,
  hmacKey: env.TOMBSTONE_HMAC_KEY,
  otpIp: openLimiter(),
  otpEmail: openLimiter(),
  globalHourlyMax: Number(env.OTP_GLOBAL_HOURLY_MAX),
  now: () => new Date(),
  ...over,
});

// Turnstile siteverify answers success for example.com; every other fetch in these tests is ours.
export const siteverifyOk = () =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ success: true, hostname: 'example.com' }));

export const authPost = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: ORIGIN, ...headers },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

export const SEND = '/api/auth/email-otp/send-verification-otp';
export const VERIFY = '/api/auth/sign-in/email-otp';
export const sendBody = (email: string, over: Record<string, unknown> = {}) => ({
  email,
  type: 'sign-in',
  ageConfirmed: true,
  'cf-turnstile-response': 'XXXX.DUMMY.TOKEN.XXXX',
  ...over,
});

// The sender is never awaited (waitUntil), so wait for the stub to receive the message, then read the code off its last line.
export async function sendCode(email: string, deps: AuthDeps = authDeps()) {
  const before = stubSent.length;
  const res = await handleAuth(authPost(SEND, sendBody(email)), deps);
  if (res.status !== 200) throw new Error(`send answered ${res.status}`);
  const sent = await vi.waitFor(() => {
    const m = stubSent.slice(before).findLast((x) => x.to === email);
    if (!m) throw new Error('no mail yet');
    return m;
  });
  return sent.text.trim().split('\n').at(-1)!.split('#')[1]!;
}

export async function sessionCookieFor(email: string, deps: AuthDeps = authDeps()) {
  const otp = await sendCode(email, deps);
  const res = await handleAuth(authPost(VERIFY, { email, otp, ageConfirmed: true }), deps);
  if (res.status !== 200) throw new Error(`verify answered ${res.status}`);
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}
