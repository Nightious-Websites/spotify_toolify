import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { REPORTS_PER_DAY } from '../src/config/finder';
import { alertModerators, discordPayload } from '../src/lib/alerts';
import { deleteAccount, tombstoneHash } from '../src/lib/dal/account';
import { purgeReports } from '../src/lib/dal/lifecycle';
import { createRequest, decideRequest } from '../src/lib/dal/connections';
import { getFeed } from '../src/lib/dal/feed';
import { blockUser, createReport } from '../src/lib/dal/safety';
import { stubSent } from '../src/lib/mail';
import { drainOutbox } from '../src/lib/outbox';
import { handleBlock, type BlockDeps } from '../src/pages/api/finder/block';
import { handleReport, type ReportDeps } from '../src/pages/api/finder/report';
import type { Viewer } from '../src/lib/viewer';
import { createPost, createUser, notify, openLimiter, react, truncate } from './helpers/seed';

const NOW = new Date();
const ORIGIN = 'https://toolify.services';
const HOOK = 'https://discord.example.test/api/webhooks/1/secret-token';

beforeEach(() => truncate(env.DB, ['notification', 'reaction', 'reports', 'connection_contacts', 'connections', 'email_outbox', 'rate_counter', 'post_contacts', 'posts', 'blocks', 'account_state']));
afterEach(() => vi.restoreAllMocks());

const newViewer = async (): Promise<Viewer> => {
  const email = `u${crypto.randomUUID()}@Example.com`;
  return { id: await createUser(env.DB, { email }), email, ageConfirmedAt: NOW.toISOString() };
};

const post = (url: string, body: unknown) =>
  new Request(`${ORIGIN}${url}`, { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify(body) });

// alert() collects the promise the endpoint would hand to waitUntil, so a test can await it.
const reporting = (viewer: Viewer | null, over: Partial<ReportDeps> = {}, hook = HOOK) => {
  const pending: Promise<void>[] = [];
  const deps: ReportDeps = {
    viewer,
    db: env.DB,
    reportWrite: openLimiter(),
    hmacKey: env.TOMBSTONE_HMAC_KEY,
    now: () => NOW,
    alert: (id, reason, now) => void pending.push(alertModerators({ DISCORD_WEBHOOK_URL: hook }, env.DB, id, reason, now)),
    ...over,
  };
  return { deps, settled: () => Promise.all(pending) };
};

const webhook = () => vi.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(null, { status: 204 }));

describe('report tracer', () => {
  it('stores reason, details and the keyed hash of the reported address, never the address, and answers 201', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id, { handle: 'Quiet Heron 03' });
    const hook = webhook();
    const { deps, settled } = reporting(me);
    const res = await handleReport(post('/api/finder/report', { postId, reason: 'harassment', details: 'x'.repeat(200) }), deps);
    await settled();
    expect(res.status).toBe(201);

    const row = (await env.DB.prepare('SELECT * FROM reports').first<Record<string, any>>())!;
    expect(row).toMatchObject({ reporter_id: me.id, reported_user_id: them.id, post_id: postId, reason: 'harassment', details: 'x'.repeat(200) });
    expect(row.reported_email_hmac).toBe(await tombstoneHash(env.TOMBSTONE_HMAC_KEY, them.email));
    expect(JSON.stringify(row).toLowerCase()).not.toContain(them.email.toLowerCase());
    expect(hook).toHaveBeenCalledTimes(1);
  });

  it('a connection the viewer belongs to is a target too, and an unrelated one is not found', async () => {
    const [me, them, stranger] = [await newViewer(), await newViewer(), await newViewer()];
    const [lo, hi] = me.id < them.id ? [me.id, them.id] : [them.id, me.id];
    await env.DB.prepare(`INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, created_at) VALUES ('c1', ?, ?, ?, ?, 'pending', ?)`)
      .bind(lo, hi, me.id, them.id, NOW.toISOString()).run();
    webhook();
    const ok = await handleReport(post('/api/finder/report', { connectionId: 'c1', reason: 'spam' }), reporting(me).deps);
    expect(ok.status).toBe(201);
    expect((await env.DB.prepare('SELECT reported_user_id, post_id, details FROM reports').first<Record<string, any>>())).toEqual({ reported_user_id: them.id, post_id: null, details: null });
    const no = await handleReport(post('/api/finder/report', { connectionId: 'c1', reason: 'spam' }), reporting(stranger).deps);
    expect(no.status).toBe(404);
    expect((await env.DB.prepare('SELECT count(*) AS n FROM reports').first<{ n: number }>())!.n).toBe(1);
  });

  it('rejects 600 characters of details, scraping, an unknown reason and a missing or double target with 400 invalid, and stores nothing', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id);
    const { deps } = reporting(me);
    for (const body of [
      { postId, reason: 'harassment', details: 'x'.repeat(600) },
      { postId, reason: 'scraping' },
      { postId, reason: 'nope' },
      { reason: 'spam' },
      { postId, connectionId: 'c1', reason: 'spam' },
      { postId, reason: 'spam', details: 5 },
    ]) {
      const res = await handleReport(post('/api/finder/report', body), deps);
      expect([res.status, ((await res.json()) as any).code]).toEqual([400, 'invalid']);
    }
    expect((await env.DB.prepare('SELECT count(*) AS n FROM reports').first<{ n: number }>())!.n).toBe(0);
  });

  it('401 signed out, 400 for a form post, 404 for a post the viewer cannot see', async () => {
    const me = await newViewer();
    expect((await handleReport(post('/api/finder/report', {}), reporting(null).deps)).status).toBe(401);
    const form = new Request(`${ORIGIN}/api/finder/report`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body: 'reason=spam' });
    expect((await handleReport(form, reporting(me).deps)).status).toBe(400);
    expect((await handleReport(post('/api/finder/report', { postId: 'ghost', reason: 'spam' }), reporting(me).deps)).status).toBe(404);
  });

  it('writes one moderator_alert outbox row (dedupe report:<id>) and one Discord call whose body is only an id and a reason', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id, { handle: 'Quiet Heron 03' }, { share_email: 1, instagram: 'secret_insta' });
    const hook = webhook();
    const { deps, settled } = reporting(me);
    await handleReport(post('/api/finder/report', { postId, reason: 'impersonation', details: 'it is Quiet Heron 03 at secret_insta' }), deps);
    await settled();

    const id = (await env.DB.prepare('SELECT id FROM reports').first<{ id: string }>())!.id;
    const rows = (await env.DB.prepare('SELECT kind, to_role, ref_id, dedupe_key, recipient_id FROM email_outbox').all()).results;
    expect(rows).toEqual([{ kind: 'moderator_alert', to_role: 'moderators', ref_id: id, dedupe_key: `report:${id}`, recipient_id: null }]);

    expect(hook).toHaveBeenCalledTimes(1);
    const [url, init] = hook.mock.calls[0]!;
    expect(url).toBe(HOOK);
    const body = JSON.parse(String(init!.body));
    expect(Object.keys(body).sort()).toEqual(['allowed_mentions', 'content']);
    expect(body).toEqual(discordPayload(id, 'impersonation'));
    expect(body.allowed_mentions).toEqual({ parse: [] });
    expect(body.content).toBe(`New report ${id}, reason impersonation`);
    for (const secret of [them.email, 'Quiet Heron', 'secret_insta', 'it is']) expect(String(init!.body)).not.toContain(secret);
  });

  it('the moderator email carries the id and reason only', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id, { handle: 'Quiet Heron 03' });
    webhook();
    const { deps, settled } = reporting(me);
    await handleReport(post('/api/finder/report', { postId, reason: 'spam', details: 'details with Quiet Heron 03' }), deps);
    await settled();
    const id = (await env.DB.prepare('SELECT id FROM reports').first<{ id: string }>())!.id;
    const before = stubSent.length;
    expect(await drainOutbox(env, NOW)).toEqual({ sent: 1, failed: 0 });
    const mail = stubSent.slice(before).find((m) => m.to === 'mod@example.com')!;
    expect(mail.text).toContain(id);
    expect(mail.text).toContain('spam');
    for (const secret of [them.email, 'Quiet Heron', 'details with']) expect(mail.text + mail.subject).not.toContain(secret);
  });

  it('with DISCORD_WEBHOOK_URL empty the report still succeeds, the mail row is written and alert:discord-unconfigured is logged', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id);
    const hook = webhook();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { deps, settled } = reporting(me, {}, '');
    expect((await handleReport(post('/api/finder/report', { postId, reason: 'other' }), deps)).status).toBe(201);
    await settled();
    expect(hook).not.toHaveBeenCalled();
    expect(warn).toHaveBeenCalledWith('alert:discord-unconfigured');
    expect((await env.DB.prepare('SELECT count(*) AS n FROM email_outbox').first<{ n: number }>())!.n).toBe(1);
  });

  it('a failing Discord webhook is logged by reason code only and never throws', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError(`boom ${HOOK}`));
    await alertModerators({ DISCORD_WEBHOOK_URL: HOOK }, env.DB, 'r1', 'spam', NOW);
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 500 }));
    await alertModerators({ DISCORD_WEBHOOK_URL: HOOK }, env.DB, 'r2', 'spam', NOW);
    expect(err.mock.calls).toEqual([['alert:discord-failed', 'TypeError'], ['alert:discord-status', 500]]);
  });

  it('the 11th report in a day by one user answers 429 rate_limited', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const postId = await createPost(env.DB, them.id);
    webhook();
    const { deps } = reporting(me);
    for (let i = 0; i < REPORTS_PER_DAY; i++) expect((await handleReport(post('/api/finder/report', { postId, reason: 'spam' }), deps)).status).toBe(201);
    const res = await handleReport(post('/api/finder/report', { postId, reason: 'spam' }), deps);
    expect([res.status, ((await res.json()) as any).code]).toEqual([429, 'rate_limited']);
    expect((await env.DB.prepare('SELECT count(*) AS n FROM reports').first<{ n: number }>())!.n).toBe(REPORTS_PER_DAY);
  });

  it('the REPORT_WRITE burst answers 429 before anything is read or written', async () => {
    const me = await newViewer();
    const res = await handleReport(post('/api/finder/report', { postId: 'x', reason: 'spam' }), reporting(me, { reportWrite: { limit: async () => ({ success: false }) } }).deps);
    expect(res.status).toBe(429);
  });
});

// A (Barcelona, twin Lisbon) and B (Lisbon, twin Barcelona) are each other's mutual match; they are connected and have exchanged contacts.
const feedKeys = { cursor: env.CURSOR_HMAC_KEY };
const BARCELONA = { cc: 'ES', geoname_id: 3128760, city_text: 'Barcelona', city_norm: 'barcelona', lat: 41.38879, lon: 2.15899 };
const LISBON = { cc: 'PT', geoname_id: 2267057, city_text: 'Lisbon', city_norm: 'lisbon', lat: 38.71667, lon: -9.13333 };
const place = (p: 'own' | 'twin', c: typeof LISBON) => Object.fromEntries(Object.entries(c).map(([k, v]) => [`${p}_${k}`, v]));

async function connectedPair() {
  const [a, b] = [await newViewer(), await newViewer()];
  const aPost = await createPost(env.DB, a.id, { handle: 'Alder Fox 01' }, { share_email: 1, instagram: 'a_insta' });
  const bPost = await createPost(env.DB, b.id, { handle: 'Birch Owl 02', ...place('own', LISBON), ...place('twin', BARCELONA) }, { share_email: 0, discord: 'b#1234' });
  const made = await createRequest(env.DB, a.id, bPost, null, NOW);
  if (!made.ok) throw new Error(made.code);
  await decideRequest(env.DB, b.id, made.id, 'accept', NOW);
  return { a, b, aPost, bPost, connectionId: made.id };
}
const handles = async (viewerId: string) => (await getFeed(env.DB, viewerId, {}, NOW, feedKeys)).cards.map((c) => c.handle);
const count = async (table: string) => (await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>())!.n;

const kinds = async () => (await env.DB.prepare('SELECT group_concat(kind) AS k FROM (SELECT kind FROM reaction ORDER BY kind)').first<{ k: string | null }>())!.k ?? '';

describe('blockUser notifications', () => {
  it('removes both people notifications about each other and keeps notifications with third parties', async () => {
    const { a, b, bPost } = await connectedPair();
    const c = await newViewer();
    // connectedPair already wrote b's 'request' about a and a's 'accepted' about b.
    await notify(env.DB, a.id, 'match', c.id);
    await notify(env.DB, c.id, 'request', b.id);
    expect(await count('notification')).toBe(4);
    expect(await blockUser(env.DB, a.id, { postId: bPost }, NOW)).toEqual({ ok: true });
    expect(await count('notification')).toBe(2);
  });
});

describe('blockUser reactions', () => {
  it('removes both people reactions on each other posts in the batch and keeps reactions with third parties', async () => {
    const { a, b, aPost, bPost } = await connectedPair();
    const c = await newViewer();
    const cPost = await createPost(env.DB, c.id, { handle: 'Cedar Wren 03' });
    await react(env.DB, bPost, a.id, 'heart');
    await react(env.DB, aPost, b.id, 'fire');
    await react(env.DB, cPost, a.id, 'sparkles');
    await react(env.DB, bPost, c.id, 'cheer');
    expect(await kinds()).toBe('cheer,fire,heart,sparkles');
    expect(await blockUser(env.DB, a.id, { postId: bPost }, NOW)).toEqual({ ok: true });
    expect(await kinds()).toBe('cheer,sparkles');
  });

  it('a repeat block of an already blocked person changes nothing', async () => {
    const { a, b, bPost } = await connectedPair();
    const c = await newViewer();
    await blockUser(env.DB, a.id, { postId: bPost }, NOW);
    await react(env.DB, await createPost(env.DB, c.id), a.id, 'fire');
    expect(await blockUser(env.DB, a.id, { postId: bPost }, NOW)).toEqual({ ok: true });
    expect(await kinds()).toBe('fire');
    expect(b.id).toBeTruthy();
  });
});

describe('blockUser', () => {
  it('from a card: a blocks row exists, the connection and its contact rows are gone, and each side vanishes from the other', async () => {
    const { a, b, bPost } = await connectedPair();
    expect(await handles(a.id)).toEqual(['Birch Owl 02']);
    expect(await handles(b.id)).toEqual(['Alder Fox 01']);
    expect(await count('connection_contacts')).toBeGreaterThan(0);

    expect(await blockUser(env.DB, a.id, { postId: bPost }, NOW)).toEqual({ ok: true });
    expect(await env.DB.prepare('SELECT blocker_id, blocked_id FROM blocks').all().then((r) => r.results)).toEqual([{ blocker_id: a.id, blocked_id: b.id }]);
    expect([await count('connections'), await count('connection_contacts')]).toEqual([0, 0]);
    expect(await handles(a.id)).toEqual([]);
    expect(await handles(b.id)).toEqual([]);
  });

  it('request attempts in both directions answer request_unavailable afterwards', async () => {
    const { a, b, aPost, bPost } = await connectedPair();
    await blockUser(env.DB, b.id, { postId: aPost }, NOW);
    expect(await createRequest(env.DB, a.id, bPost, null, NOW)).toEqual({ ok: false, code: 'request_unavailable' });
    expect(await createRequest(env.DB, b.id, aPost, null, NOW)).toEqual({ ok: false, code: 'request_unavailable' });
  });

  it('from the inbox by connection id, even when the other side post is gone', async () => {
    const { a, b, connectionId } = await connectedPair();
    await env.DB.prepare('DELETE FROM posts WHERE user_id = ?').bind(b.id).run();
    expect(await blockUser(env.DB, a.id, { connectionId }, NOW)).toEqual({ ok: true });
    expect(await env.DB.prepare('SELECT blocked_id FROM blocks WHERE blocker_id = ?').bind(a.id).first()).toEqual({ blocked_id: b.id });
    expect([await count('connections'), await count('connection_contacts')]).toEqual([0, 0]);
  });

  it('blocking twice by post is idempotent and leaves one row; an unknown target or a connection of strangers is not found and blocks nothing', async () => {
    const { a, bPost, connectionId } = await connectedPair();
    const stranger = await newViewer();
    expect(await blockUser(env.DB, a.id, { postId: bPost }, NOW)).toEqual({ ok: true });
    expect(await blockUser(env.DB, a.id, { postId: bPost }, NOW)).toEqual({ ok: true });
    expect(await count('blocks')).toBe(1);
    expect(await blockUser(env.DB, a.id, { postId: 'ghost' }, NOW)).toEqual({ ok: false, code: 'not_found' });
    expect(await blockUser(env.DB, stranger.id, { connectionId }, NOW)).toEqual({ ok: false, code: 'not_found' });
    expect(await count('blocks')).toBe(1);
  });

  it('a user cannot block themselves through their own post', async () => {
    const { a, aPost } = await connectedPair();
    expect(await blockUser(env.DB, a.id, { postId: aPost }, NOW)).toEqual({ ok: false, code: 'not_found' });
    expect(await count('blocks')).toBe(0);
  });

  it('there is no unblock path in the module', async () => {
    const src = await import('../src/lib/dal/safety');
    expect(Object.keys(src).filter((k) => /unblock/i.test(k))).toEqual([]);
  });
});

describe('POST /api/finder/block', () => {
  const blocking = (viewer: Viewer | null, over: Partial<BlockDeps> = {}): BlockDeps => ({ viewer, db: env.DB, reportWrite: openLimiter(), now: () => NOW, ...over });

  it('200 on the first block and on a repeat, 401 signed out, 400 for a bad target or a form post, 404 when not found', async () => {
    const { a, bPost } = await connectedPair();
    const body = { postId: bPost };
    expect((await handleBlock(post('/api/finder/block', body), blocking(a))).status).toBe(200);
    expect((await handleBlock(post('/api/finder/block', body), blocking(a))).status).toBe(200);
    expect(await count('blocks')).toBe(1);
    expect((await handleBlock(post('/api/finder/block', body), blocking(null))).status).toBe(401);
    expect((await handleBlock(post('/api/finder/block', {}), blocking(a))).status).toBe(400);
    expect((await handleBlock(post('/api/finder/block', { postId: 'ghost' }), blocking(a))).status).toBe(404);
    const form = new Request(`${ORIGIN}/api/finder/block`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body: `postId=${bPost}` });
    expect((await handleBlock(form, blocking(a))).status).toBe(400);
  });

  it('the REPORT_WRITE burst answers 429 for block as well and blocks nothing', async () => {
    const { a, bPost } = await connectedPair();
    const res = await handleBlock(post('/api/finder/block', { postId: bPost }), blocking(a, { reportWrite: { limit: async () => ({ success: false }) } }));
    expect([res.status, ((await res.json()) as any).code]).toEqual([429, 'rate_limited']);
    expect(await count('blocks')).toBe(0);
  });
});

describe('reports and account deletion (privacy text: a deleted account leaves one keyed hash and nothing else)', () => {
  const file = async (reporter: Viewer, postId: string, details: string) => {
    const made = await createReport(env.DB, reporter.id, { postId, reason: 'harassment', details }, env.TOMBSTONE_HMAC_KEY, NOW);
    if (!made.ok) throw new Error(made.code);
    await env.DB.prepare(`UPDATE reports SET moderator_email = 'mod@example.com', resolution = 'dismissed', resolved_at = ? WHERE id = ?`).bind(NOW.toISOString(), made.id).run();
    return made.id;
  };
  const row = (id: string) => env.DB.prepare('SELECT * FROM reports WHERE id = ?').bind(id).first<Record<string, any>>();

  it('deleting a reporter clears their free text and link on the reports they filed, and keeps reason and keyed hash', async () => {
    const [me, them, other] = [await newViewer(), await newViewer(), await newViewer()];
    const theirPost = await createPost(env.DB, them.id);
    const mine = await file(me, theirPost, 'my private words');
    const control = await file(other, theirPost, 'someone else words');
    await deleteAccount(env.DB, me.id, env.TOMBSTONE_HMAC_KEY, NOW);

    expect(await row(mine)).toMatchObject({ reporter_id: null, details: null, reason: 'harassment', reported_user_id: them.id, reported_email_hmac: await tombstoneHash(env.TOMBSTONE_HMAC_KEY, them.email) });
    expect(await row(control)).toMatchObject({ reporter_id: other.id, details: 'someone else words' }); // untouched
  });

  it('deleting the reported user leaves only reason, keyed hash and dates: no reporter, details, post, user or moderator', async () => {
    const [me, them] = [await newViewer(), await newViewer()];
    const theirPost = await createPost(env.DB, them.id);
    const id = await file(me, theirPost, 'about them: Birch Owl');
    await deleteAccount(env.DB, them.id, env.TOMBSTONE_HMAC_KEY, NOW);

    expect(await row(id)).toEqual({
      id,
      reporter_id: null,
      reported_user_id: null,
      post_id: null,
      reported_email_hmac: await tombstoneHash(env.TOMBSTONE_HMAC_KEY, them.email),
      reason: 'harassment',
      details: null,
      created_at: NOW.toISOString(),
      resolved_at: NOW.toISOString(),
      resolution: 'dismissed',
      moderator_email: null,
    });
  });
});

describe('purgeReports', () => {
  const DAY = 86_400_000;
  const at = (days: number, ms = 0) => new Date(NOW.getTime() - days * DAY + ms).toISOString();
  const add = (id: string, o: { reported?: string | null; created: string; resolved?: string | null }) =>
    env.DB.prepare(`INSERT INTO reports (id, reported_user_id, reason, created_at, resolved_at) VALUES (?, ?, 'spam', ?, ?)`).bind(id, o.reported ?? null, o.created, o.resolved ?? null).run();
  const left = async () => (await env.DB.prepare('SELECT id FROM reports ORDER BY id').all<{ id: string }>()).results.map((r) => r.id);

  it('removes reports about a deleted account at the tombstone window (30 days) and keeps younger ones', async () => {
    await add('orphan-30d', { created: at(30) });
    await add('orphan-29d', { created: at(30, 1000) });
    expect(await purgeReports(env, NOW)).toBe(1);
    expect(await left()).toEqual(['orphan-29d']);
  });

  it('removes resolved reports 30 days after they were resolved, however old they are, and never an open report about a live user', async () => {
    const live = await newViewer();
    await add('resolved-old', { reported: live.id, created: at(200), resolved: at(30) });
    await add('resolved-recent', { reported: live.id, created: at(200), resolved: at(30, 1000) });
    await add('open-live', { reported: live.id, created: at(200) });
    expect(await purgeReports(env, NOW)).toBe(1);
    expect(await left()).toEqual(['open-live', 'resolved-recent']);
  });
});
