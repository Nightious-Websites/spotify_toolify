import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { deleteAccount, requestData, tombstoneHash } from '../src/lib/dal/account';
import { handleAccount } from '../src/pages/api/finder/account';
import { handleDataRequest } from '../src/pages/api/finder/data-request';
import type { Viewer } from '../src/lib/viewer';
import { deletePost } from '../src/lib/dal/posts';
import { banUser, blockPair, createPost, createUser, notify, react, truncate } from './helpers/seed';

const NOW = new Date('2026-12-06T12:00:00.000Z');
const KEY = env.TOMBSTONE_HMAC_KEY;
const ORIGIN = 'https://toolify.services';

const TABLES = ['notification', 'reaction', 'data_request', 'email_outbox', 'reports', 'card_view', 'connection_contacts', 'connections', 'blocks', 'post_contacts', 'posts', 'account_state', 'tombstone', 'rate_counter', 'verification', 'session'];
beforeEach(() => truncate(env.DB, TABLES));

const newUser = async () => {
  const email = `u${crypto.randomUUID()}@Example.com`;
  return { id: await createUser(env.DB, { email }), email };
};
const one = async (sql: string, ...args: unknown[]) => env.DB.prepare(sql).bind(...args).first<Record<string, any>>();

/** Every row, in every table, with any column equal to `id`. moderation_audit is the one deliberate exception: it has no foreign keys and outlives users (0004). */
async function referencing(id: string): Promise<string[]> {
  const tables = (await env.DB.prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '_cf_%' AND name NOT LIKE 'd1_%' AND name <> 'moderation_audit'`).all<{ name: string }>()).results;
  const hits: string[] = [];
  for (const { name } of tables) {
    const cols = (await env.DB.prepare(`SELECT name FROM pragma_table_info('${name}')`).all<{ name: string }>()).results;
    for (const { name: col } of cols) {
      const r = await one(`SELECT count(*) AS n FROM "${name}" WHERE "${col}" = ?`, id);
      if (r!.n > 0) hits.push(`${name}.${col}`);
    }
  }
  return hits;
}

// A user with one of everything, connected to a counterpart who keeps their own post.
async function populated() {
  const me = await newUser();
  const other = await newUser();
  const myPost = await createPost(env.DB, me.id, {}, { share_email: 1, instagram: 'me_insta' });
  const theirPost = await createPost(env.DB, other.id);
  const [lo, hi] = me.id < other.id ? [me.id, other.id] : [other.id, me.id];
  const connId = crypto.randomUUID();
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, created_at, decided_at) VALUES (?, ?, ?, ?, ?, 'accepted', ?, ?)`).bind(connId, lo, hi, me.id, other.id, NOW.toISOString(), NOW.toISOString()),
    env.DB.prepare(`INSERT INTO connection_contacts (connection_id, side, kind, value) VALUES (?, 'sender', 'instagram', 'me_insta'), (?, 'recipient', 'discord', 'them#1')`).bind(connId, connId),
    env.DB.prepare('INSERT INTO card_view (viewer_id, day, post_id) VALUES (?, ?, ?)').bind(me.id, '2026-12-06', theirPost),
    env.DB.prepare('INSERT INTO card_view (viewer_id, day, post_id) VALUES (?, ?, ?)').bind(other.id, '2026-12-06', myPost),
    env.DB.prepare(`INSERT INTO reports (id, reporter_id, reported_user_id, post_id, reason, created_at) VALUES ('rep1', ?, ?, ?, 'spam', ?)`).bind(me.id, other.id, theirPost, NOW.toISOString()),
    env.DB.prepare(`INSERT INTO email_outbox (id, kind, to_role, recipient_id, ref_id, dedupe_key, created_at) VALUES ('ob1', 'request', 'user', ?, NULL, 'k1', ?)`).bind(me.id, NOW.toISOString()),
    env.DB.prepare(`INSERT INTO data_request (id, user_id, requested_at) VALUES ('dr1', ?, ?)`).bind(me.id, NOW.toISOString()),
    env.DB.prepare(`INSERT INTO session (id, expiresAt, token, createdAt, updatedAt, userId) VALUES ('s1', ?, 't1', ?, ?, ?)`).bind(NOW.toISOString(), NOW.toISOString(), NOW.toISOString(), me.id),
    env.DB.prepare(`INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt) VALUES ('v1', ?, 'hash', ?, ?, ?)`).bind(`sign-in-otp-${me.email.toLowerCase()}`, NOW.toISOString(), NOW.toISOString(), NOW.toISOString()),
  ]);
  await blockPair(env.DB, me.id, other.id);
  return { me, other, myPost, theirPost, connId };
}

describe('deleteAccount', () => {
  it('leaves no row that references the user and only the keyed tombstone behind', async () => {
    const { me, other, theirPost } = await populated();
    expect(await referencing(me.id)).not.toEqual([]); // the fixture does reach every table
    expect(await deleteAccount(env.DB, me.id, KEY, NOW)).toEqual({ ok: true });

    expect(await referencing(me.id)).toEqual([]);
    const t = await env.DB.prepare('SELECT * FROM tombstone').all<Record<string, any>>();
    expect(t.results).toEqual([{ email_hmac: await tombstoneHash(KEY, me.email), banned: 0, created_at: NOW.toISOString() }]);
    expect(JSON.stringify(t.results)).not.toContain(me.email.toLowerCase());
    expect((await one('SELECT count(*) AS n FROM connections'))!.n).toBe(0);
    expect((await one('SELECT count(*) AS n FROM connection_contacts'))!.n).toBe(0);
    expect((await one('SELECT count(*) AS n FROM verification'))!.n).toBe(0);
    // The counterpart keeps their own post and user; the report they were named in survives with the filer cleared.
    expect((await one('SELECT count(*) AS n FROM posts WHERE id = ?', theirPost))!.n).toBe(1);
    expect((await one('SELECT count(*) AS n FROM "user" WHERE id = ?', other.id))!.n).toBe(1);
    expect(await one(`SELECT reporter_id, reported_user_id FROM reports WHERE id = 'rep1'`)).toEqual({ reporter_id: null, reported_user_id: other.id });
  });

  it('a second call returns ok and changes nothing', async () => {
    const { me } = await populated();
    await deleteAccount(env.DB, me.id, KEY, NOW);
    expect(await deleteAccount(env.DB, me.id, KEY, new Date(NOW.getTime() + 86_400_000))).toEqual({ ok: true });
    expect((await one('SELECT count(*) AS n, min(created_at) AS at FROM tombstone'))).toEqual({ n: 1, at: NOW.toISOString() });
  });

  it('a banned user leaves a banned tombstone', async () => {
    const u = await newUser();
    await banUser(env.DB, u.id);
    await deleteAccount(env.DB, u.id, KEY, NOW);
    expect((await one('SELECT banned FROM tombstone WHERE email_hmac = ?', await tombstoneHash(KEY, u.email)))!.banned).toBe(1);
  });

  it('a later deletion of the same address cannot clear the banned flag', async () => {
    const email = 'again@example.com';
    const first = await createUser(env.DB, { email });
    await banUser(env.DB, first);
    await deleteAccount(env.DB, first, KEY, NOW);
    const second = await createUser(env.DB, { email });
    await deleteAccount(env.DB, second, KEY, NOW);
    expect((await one('SELECT banned FROM tombstone'))!.banned).toBe(1);
  });
});

const kinds = async () => (await env.DB.prepare('SELECT group_concat(kind) AS k FROM (SELECT kind FROM reaction ORDER BY kind)').first<{ k: string | null }>())!.k ?? '';

describe('notifications and deletion', () => {
  it('deleting an account removes other users notifications about it and keeps the rest', async () => {
    const [a, b, c] = [await newUser(), await newUser(), await newUser()];
    await notify(env.DB, a.id, 'accepted', b.id); // about the deleted account
    await notify(env.DB, c.id, 'match', b.id); // about the deleted account
    await notify(env.DB, b.id, 'request', a.id); // the deleted account's own: cascades
    await notify(env.DB, a.id, 'match', c.id); // unrelated: stays
    await deleteAccount(env.DB, b.id, KEY, NOW);
    expect((await env.DB.prepare('SELECT count(*) AS n FROM notification').first<{ n: number }>())!.n).toBe(1);
  });
});

describe('reactions and deletion', () => {
  it('deleting an account removes its reactions and the reactions on its post, and keeps the rest', async () => {
    const [a, b, c] = [await newUser(), await newUser(), await newUser()];
    const [aPost, bPost, cPost] = [await createPost(env.DB, a.id), await createPost(env.DB, b.id), await createPost(env.DB, c.id)];
    await react(env.DB, aPost, b.id, 'fire'); // by the deleted account
    await react(env.DB, bPost, a.id, 'heart'); // on the deleted account's post
    await react(env.DB, bPost, c.id, 'cheer'); // on the deleted account's post
    await react(env.DB, cPost, a.id, 'sparkles'); // unrelated
    expect(await kinds()).toBe('cheer,fire,heart,sparkles');
    await deleteAccount(env.DB, b.id, KEY, NOW);
    expect(await kinds()).toBe('sparkles');
  });

  it('deleting a post removes the reactions on it', async () => {
    const [a, b] = [await newUser(), await newUser()];
    const aPost = await createPost(env.DB, a.id);
    await react(env.DB, aPost, b.id, 'heart');
    expect(await deletePost(env.DB, a.id, new Date())).toBe(true);
    expect(await kinds()).toBe('');
  });
});

describe('tombstoneHash', () => {
  it('is keyed, hex, and the same for case and compatibility forms of one address', async () => {
    const h = await tombstoneHash(KEY, 'a@example.com');
    expect(h).toMatch(/^[0-9a-f]{64}$/);
    expect(await tombstoneHash(KEY, ' A@Example.com ')).toBe(h);
    expect(await tombstoneHash(KEY, 'ａ@example.com')).toBe(h); // fullwidth a, folded by NFKC
    expect(await tombstoneHash('another-key', 'a@example.com')).not.toBe(h);
  });
});

describe('POST /api/finder/account', () => {
  const post = (body: unknown, type = 'application/json') =>
    new Request(`${ORIGIN}/api/finder/account`, { method: 'POST', headers: { 'content-type': type, origin: ORIGIN }, body: typeof body === 'string' ? body : JSON.stringify(body) });
  const deps = (viewer: Viewer | null) => ({ viewer, db: env.DB, tombstoneKey: KEY, now: () => NOW });
  const viewerOf = (u: { id: string; email: string }): Viewer => ({ id: u.id, email: u.email, ageConfirmedAt: null });

  it('401 without a viewer, 400 without confirm true or as a form, and nothing is deleted', async () => {
    const u = await newUser();
    expect((await handleAccount(post({ confirm: true }), deps(null))).status).toBe(401);
    expect((await handleAccount(post({ confirm: 'yes' }), deps(viewerOf(u)))).status).toBe(400);
    expect((await handleAccount(post({}), deps(viewerOf(u)))).status).toBe(400);
    expect((await handleAccount(post('confirm=true', 'application/x-www-form-urlencoded'), deps(viewerOf(u)))).status).toBe(400);
    expect((await one('SELECT count(*) AS n FROM "user" WHERE id = ?', u.id))!.n).toBe(1);
  });

  it('deletes, expires both session cookies, and a repeat is still 200', async () => {
    const u = await newUser();
    const res = await handleAccount(post({ confirm: true }), deps(viewerOf(u)));
    expect(res.status).toBe(200);
    const cookies = res.headers.getSetCookie();
    expect(cookies).toHaveLength(2);
    expect(cookies[0]).toMatch(/^__Secure-toolify\.session_token=;.*Max-Age=0.*Path=\/.*HttpOnly.*SameSite=Lax.*Secure/);
    expect(cookies[1]).toMatch(/^toolify\.session_token=;.*Max-Age=0.*Path=\/.*HttpOnly.*SameSite=Lax/);
    expect(cookies[1]).not.toMatch(/Secure/);
    expect((await one('SELECT count(*) AS n FROM "user" WHERE id = ?', u.id))!.n).toBe(0);
    expect((await handleAccount(post({ confirm: true }), deps(viewerOf(u)))).status).toBe(200);
  });
});

describe('requestData', () => {
  it('writes the request and one operator outbox row that carries the id and no address', async () => {
    const u = await newUser();
    const r = await requestData(env.DB, u.id, NOW);
    expect(r.ok).toBe(true);
    const id = (r as { id: string }).id;
    expect(await one('SELECT user_id, requested_at, fulfilled_at FROM data_request WHERE id = ?', id)).toEqual({ user_id: u.id, requested_at: NOW.toISOString(), fulfilled_at: null });
    const rows = (await env.DB.prepare('SELECT * FROM email_outbox').all<Record<string, any>>()).results;
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({ kind: 'data_request', to_role: 'operator', recipient_id: null, ref_id: id, dedupe_key: `data:${id}`, sent_at: null });
    expect(JSON.stringify(rows)).not.toContain(u.email);
  });

  it('refuses a second request on the same day with rate_limited and allows one the next day', async () => {
    const u = await newUser();
    await requestData(env.DB, u.id, NOW);
    expect(await requestData(env.DB, u.id, new Date(NOW.getTime() + 3_600_000))).toEqual({ ok: false, code: 'rate_limited' });
    expect((await one('SELECT count(*) AS n FROM data_request'))!.n).toBe(1);
    expect((await one('SELECT count(*) AS n FROM email_outbox'))!.n).toBe(1);
    expect((await requestData(env.DB, u.id, new Date(NOW.getTime() + 86_400_000))).ok).toBe(true);
  });
});

describe('POST /api/finder/data-request', () => {
  const send = (type: string, body: string) => new Request(`${ORIGIN}/api/finder/data-request`, { method: 'POST', headers: { 'content-type': type, origin: ORIGIN }, body });
  const form = () => send('application/x-www-form-urlencoded', '');
  const json = () => send('application/json', '{}');
  const deps = (viewer: Viewer | null) => ({ viewer, db: env.DB, now: () => NOW });

  it('401 without a viewer', async () => {
    expect((await handleDataRequest(json(), deps(null))).status).toBe(401);
    expect((await one('SELECT count(*) AS n FROM data_request'))!.n).toBe(0);
  });

  it('the plain form redirects 303 to the done status, then to the rate-limited status', async () => {
    const u = await newUser();
    const viewer: Viewer = { id: u.id, email: u.email, ageConfirmedAt: null };
    const first = await handleDataRequest(form(), deps(viewer));
    expect([first.status, first.headers.get('location')]).toEqual([303, '/finder/settings?status=dataDone']);
    const second = await handleDataRequest(form(), deps(viewer));
    expect([second.status, second.headers.get('location')]).toEqual([303, '/finder/settings?status=dataLimited#data-alert']);
  });

  it('JSON answers ok, then 429 rate_limited', async () => {
    const u = await newUser();
    const viewer: Viewer = { id: u.id, email: u.email, ageConfirmedAt: null };
    expect(await (await handleDataRequest(json(), deps(viewer))).json()).toEqual({ ok: true });
    const again = await handleDataRequest(json(), deps(viewer));
    expect([again.status, await again.json()]).toEqual([429, { ok: false, code: 'rate_limited' }]);
  });
});

describe('export routes (B-13 supersedes the Phase 2 no-export rule)', () => {
  it('only the self-serve export route exists, it is POST-only, and no other finder API route exports or dumps data', () => {
    const routes = Object.keys(import.meta.glob('../src/pages/api/finder/*.ts'));
    expect(routes.length).toBeGreaterThan(0);
    expect(routes.filter((f) => /export|download|dump/i.test(f))).toEqual(['../src/pages/api/finder/export.ts']);
    const src = Object.values(import.meta.glob('../src/pages/api/finder/export.ts', { query: '?raw', import: 'default', eager: true }))[0] as string;
    expect(src).toMatch(/export const POST\b/);
    expect(src).not.toMatch(/export (const|async function|function) (GET|ALL|PUT|PATCH|DELETE|HEAD)\b/);
  });
});

// WR-09: deleting one address removes that address's pending codes and no other's.
describe('sign-in codes in account deletion', () => {
  it('deletes the exact identifier of each Better Auth type and leaves addresses that merely contain it', async () => {
    const me = await createUser(env.DB, { email: 'b@x.com' });
    const t = NOW.toISOString();
    const ids = ['sign-in-otp-b@x.com', 'SIGN-IN-OTP-B@X.COM', 'email-verification-otp-b@x.com', 'forget-password-otp-b@x.com', 'sign-in-otp-bob@x.com', 'sign-in-otp-a-b@x.com', 'sign-in-otp-b@x.com.evil.test', 'b@x.com'];
    await env.DB.batch(ids.map((identifier, i) => env.DB.prepare(`INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt) VALUES (?, ?, 'h', ?3, ?3, ?3)`).bind(`v${i}`, identifier, t)));
    await deleteAccount(env.DB, me, env.TOMBSTONE_HMAC_KEY, NOW);
    const left = (await env.DB.prepare('SELECT identifier FROM verification ORDER BY id').all<{ identifier: string }>()).results.map((r) => r.identifier);
    expect(left).toEqual(['sign-in-otp-bob@x.com', 'sign-in-otp-a-b@x.com', 'sign-in-otp-b@x.com.evil.test', 'b@x.com']);
  });
});
