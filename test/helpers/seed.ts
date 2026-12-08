import { env } from 'cloudflare:workers';
import { vi } from 'vitest';
import { auth } from '../../src/lib/auth';
import { handleAuth, type AuthDeps } from '../../src/lib/auth-gate';
import { normalizeCity } from '../../src/lib/cities';
import { stubSent } from '../../src/lib/mail';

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
export const verifyBody = (email: string, otp: string, over: Record<string, unknown> = {}) => ({
  email,
  otp,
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
  const res = await handleAuth(authPost(VERIFY, verifyBody(email, otp)), deps);
  if (res.status !== 200) throw new Error(`verify answered ${res.status}`);
  return res.headers.getSetCookie().map((c) => c.split(';')[0]).join('; ');
}

// Post fixtures (02-04). Direct inserts: a fully valid post, overrides are column names.
const HOUR = 3_600_000;
export async function createPost(
  db: D1Database,
  userId: string,
  over: Record<string, unknown> = {},
  contacts: { share_email?: number; instagram?: string | null; discord?: string | null; other?: string | null } = {},
) {
  const now = Date.now();
  const row: Record<string, unknown> = {
    id: crypto.randomUUID(),
    user_id: userId,
    season: '2026',
    clue_schema_version: 1,
    handle: 'Amber Heron 07',
    created_at: new Date(now - 2 * HOUR).toISOString(),
    published_at: new Date(now - HOUR).toISOString(),
    expires_at: new Date(now + 30 * 24 * HOUR).toISOString(),
    own_cc: 'ES', own_geoname_id: 3128760, own_city_text: 'Barcelona', own_city_norm: 'barcelona', own_lat: 41.38879, own_lon: 2.15899,
    twin_cc: 'PT', twin_geoname_id: 2267057, twin_city_text: 'Lisbon', twin_city_norm: 'lisbon', twin_lat: 38.71667, twin_lon: -9.13333,
    ...over,
  };
  const c = { share_email: 1, instagram: null, discord: null, other: null, ...contacts };
  const keys = Object.keys(row);
  await db.batch([
    db.prepare(`INSERT INTO posts (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`).bind(...keys.map((k) => row[k])),
    db.prepare('INSERT INTO post_contacts (post_id, share_email, instagram, discord, other) VALUES (?, ?, ?, ?, ?)').bind(row.id, c.share_email, c.instagram, c.discord, c.other),
  ]);
  return row.id as string;
}

export const blockPair = (db: D1Database, blockerId: string, blockedId: string) =>
  db.prepare('INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)').bind(blockerId, blockedId, new Date().toISOString()).run();

export const banUser = (db: D1Database, userId: string) =>
  db.prepare('INSERT INTO account_state (user_id, banned_at, last_seen_day) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET banned_at = excluded.banned_at')
    .bind(userId, new Date().toISOString(), new Date().toISOString().slice(0, 10)).run();

export const insertCity = (db: D1Database, c: { id: number; cc: string; name: string; region?: string | null; lat?: number; lon?: number; population?: number }) =>
  db.prepare('INSERT INTO cities (geoname_id, cc, name, name_norm, region, lat, lon, population) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(c.id, c.cc, c.name, normalizeCity(c.name), c.region ?? null, c.lat ?? 0, c.lon ?? 0, c.population ?? 0).run();

// n live Lisbon-to-Barcelona posts with ids bp0..bp{n-1}, each owned by its own user bulk0..bulk{n-1} (for paging and quota tests).
export async function bulkPosts(db: D1Database, n: number, now: Date) {
  const t = now.toISOString();
  const rows = 'WITH RECURSIVE n(i) AS (SELECT 0 UNION ALL SELECT i + 1 FROM n WHERE i < ?1 - 1)';
  await db.batch([
    db.prepare(`${rows} INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) SELECT 'bulk' || i, '', 'bulk' || i || '@example.com', 1, ?2, ?2, ?2 FROM n`).bind(n, t),
    db
      .prepare(
        `${rows} INSERT INTO posts (id, user_id, season, clue_schema_version, handle, created_at, published_at, expires_at, own_cc, own_geoname_id, own_city_text, own_city_norm, twin_cc, twin_geoname_id, twin_city_text, twin_city_norm)
         SELECT 'bp' || i, 'bulk' || i, '2026', 1, 'Bulk ' || i, ?2, ?2, ?3, 'PT', 2267057, 'Lisbon', 'lisbon', 'ES', 3128760, 'Barcelona', 'barcelona' FROM n`,
      )
      .bind(n, new Date(now.getTime() - 3_600_000).toISOString(), new Date(now.getTime() + 30 * 24 * 3_600_000).toISOString()),
  ]);
}

export const clearBulk = (db: D1Database) => db.prepare(`DELETE FROM "user" WHERE id LIKE 'bulk%'`).run();

export const react = (db: D1Database, postId: string, userId: string, kind: string, at = new Date().toISOString()) =>
  db.prepare('INSERT INTO reaction (post_id, user_id, kind, created_at) VALUES (?, ?, ?, ?)').bind(postId, userId, kind, at).run();

export const notify = (db: D1Database, userId: string, kind: string, refId: string, at = new Date().toISOString()) =>
  db.prepare('INSERT INTO notification (id, user_id, kind, ref_id, created_at) VALUES (?, ?, ?, ?, ?)').bind(crypto.randomUUID(), userId, kind, refId, at).run();

// Two users whose live posts agree on city and country both ways (A: Barcelona to Lisbon, B: Lisbon to Barcelona) and on
// `clues` clues, forward only (A's twin clue equals B's own clue), so each side sees exactly `clues` agreeing clues.
// `a` and `b` override post columns; `now` fixes the clock the posts are live against.
const AGREEING_CLUES: [string, unknown][] = [['age', 30], ['sign', 'leo'], ['genre_norm', 'indie'], ['song_norm', 'blue'], ['listens', 'evening']];
export async function strongPair(db: D1Database, o: { clues?: number; now?: Date; a?: Record<string, unknown>; b?: Record<string, unknown> } = {}) {
  const now = (o.now ?? new Date()).getTime();
  const [a, b] = await Promise.all([1, 2].map(() => createUser(db, { email: `u${crypto.randomUUID()}@example.com` })));
  const shared = { published_at: new Date(now - HOUR).toISOString(), created_at: new Date(now - 2 * HOUR).toISOString(), expires_at: new Date(now + 30 * 24 * HOUR).toISOString() };
  const clues = AGREEING_CLUES.slice(0, o.clues ?? 1);
  const postA = await createPost(db, a!, {
    ...shared, ...Object.fromEntries(clues.map(([k, v]) => [`twin_${k}`, v])), ...o.a,
  });
  const postB = await createPost(db, b!, {
    ...shared, own_cc: 'PT', own_geoname_id: 2267057, own_city_text: 'Lisbon', own_city_norm: 'lisbon', own_lat: 38.71667, own_lon: -9.13333,
    twin_cc: 'ES', twin_geoname_id: 3128760, twin_city_text: 'Barcelona', twin_city_norm: 'barcelona', twin_lat: 41.38879, twin_lon: 2.15899,
    ...Object.fromEntries(clues.map(([k, v]) => [`own_${k}`, v])), ...o.b,
  });
  return { a: a!, b: b!, postA, postB };
}

export const optIn = (db: D1Database, userId: string, at = new Date().toISOString()) =>
  db
    .prepare(`INSERT INTO notification_prefs (user_id, digest_opt_in, consented_at, consent_version) VALUES (?, 1, ?, 'test') ON CONFLICT(user_id) DO UPDATE SET digest_opt_in = 1, consented_at = excluded.consented_at`)
    .bind(userId, at)
    .run();
