import { createScheduledController, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { JOBS, runCron } from '../src/lib/cron';
import { tombstoneHash } from '../src/lib/dal/account';
import { deleteInactive, hardDeleteExpired, purgeAudit, purgeEphemera, purgeTombstones } from '../src/lib/dal/lifecycle';
import { enqueue } from '../src/lib/outbox';
import { stubSent } from '../src/lib/mail';
import { bulkPosts, createPost, createUser, notify, truncate } from './helpers/seed';

const CRON = '*/5 * * * *';
const DAILY = '17 3 * * *';
const saved = JOBS[CRON];
const savedDaily = [...(JOBS[DAILY] ?? [])];

afterEach(() => {
  JOBS[CRON] = saved ?? [];
  JOBS[DAILY] = savedDaily;
  vi.restoreAllMocks();
});

describe('runCron', () => {
  it('logs cron:unknown for an unknown cron and resolves', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await runCron(env, '1 2 3 4 5');
    expect(err).toHaveBeenCalledWith('cron:unknown', '1 2 3 4 5');
  });

  it('logs a throwing job and still runs the next one', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const second = vi.fn(async () => {});
    JOBS[CRON] = [
      { name: 'boom', run: async () => { throw new TypeError('secret@example.com'); } },
      { name: 'next', run: second },
    ];
    await runCron(env, CRON);
    expect(err).toHaveBeenCalledWith('cron:job-failed', 'boom', 'TypeError');
    expect(second).toHaveBeenCalledOnce();
  });

  it('is reached from a scheduled controller', async () => {
    const ran = vi.fn(async () => {});
    JOBS[CRON] = [{ name: 'probe', run: ran }];
    const c = createScheduledController({ scheduledTime: Date.now(), cron: CRON });
    const ctx = createExecutionContext();
    ctx.waitUntil(runCron(env, c.cron));
    await waitOnExecutionContext(ctx);
    expect(ran).toHaveBeenCalledOnce();
  });
});

// ---- retention jobs (02-11 task 2): fixed `now`, every boundary at the second ----
const NOW = new Date('2026-12-06T03:17:00.000Z');
const DAY = 86_400_000;
const ago = (days: number, extraMs = 0) => new Date(NOW.getTime() - days * DAY + extraMs).toISOString();
const count = async (sql: string, ...args: unknown[]) => (await env.DB.prepare(`SELECT count(*) AS n FROM ${sql}`).bind(...args).first<{ n: number }>())!.n;

const reset = () => truncate(env.DB, ['notification', 'email_outbox', 'card_view', 'rate_counter', 'tombstone', 'account_state', 'session', 'verification', 'post_contacts', 'posts', 'user']);
beforeEach(reset);

describe('hardDeleteExpired', () => {
  it('keeps a post at expiry plus 30 days minus one second and deletes it at plus 30 days, with its contacts', async () => {
    const u = await createUser(env.DB, { email: 'a@example.com' });
    const v = await createUser(env.DB, { email: 'b@example.com' });
    const survivor = await createPost(env.DB, u, { expires_at: ago(30, 1000) });
    const gone = await createPost(env.DB, v, { expires_at: ago(30) });
    expect(await hardDeleteExpired(env, NOW)).toBe(1);
    expect(await count('posts WHERE id = ?', survivor)).toBe(1);
    expect(await count('posts WHERE id = ?', gone)).toBe(0);
    expect(await count('post_contacts WHERE post_id = ?', gone)).toBe(0);
    expect(await count('post_contacts WHERE post_id = ?', survivor)).toBe(1);
  });

  it('deletes 1,200 eligible rows in batches of 500, oldest expiry first, and stops after the batch cap', async () => {
    await bulkPosts(env.DB, 1200, NOW);
    // bp0 expires first: 2026-10-01 plus its index in seconds, all long past the 30-day window.
    await env.DB.prepare(`UPDATE posts SET expires_at = strftime('%Y-%m-%dT%H:%M:%fZ', '2026-10-01T00:00:00Z', '+' || CAST(substr(id, 3) AS INTEGER) || ' seconds') WHERE id LIKE 'bp%'`).run();
    expect(await hardDeleteExpired(env, NOW, { batch: 500, batches: 2 })).toBe(1000);
    expect(await count('posts')).toBe(200);
    expect(await count(`posts WHERE id IN ('bp1000', 'bp1199')`)).toBe(2); // the two latest expiries survive, so the order is by expires_at
    expect(await count(`posts WHERE id IN ('bp0', 'bp999')`)).toBe(0);
    expect(await hardDeleteExpired(env, NOW)).toBe(200); // the next run, with the default limits, finishes the backlog
    expect(await count('posts')).toBe(0);
  });
});

describe('purgeTombstones', () => {
  it('removes tombstones older than 30 days and keeps younger ones', async () => {
    const ins = (h: string, at: string) => env.DB.prepare('INSERT INTO tombstone (email_hmac, banned, created_at) VALUES (?, 0, ?)').bind(h, at).run();
    await ins('old', ago(30));
    await ins('older', ago(45));
    await ins('young', ago(30, 1000));
    expect(await purgeTombstones(env, NOW)).toBe(2);
    expect((await env.DB.prepare('SELECT email_hmac FROM tombstone').all<{ email_hmac: string }>()).results.map((r) => r.email_hmac)).toEqual(['young']);
  });
});

describe('deleteInactive', () => {
  const state = (id: string, day: string) => env.DB.prepare('INSERT INTO account_state (user_id, last_seen_day) VALUES (?, ?)').bind(id, day).run();
  const created = (id: string, at: string) => env.DB.prepare('UPDATE "user" SET createdAt = ? WHERE id = ?').bind(at, id).run();

  it('deletes through deleteAccount (tombstone written) a user unseen for over 365 days or never seen and created over 365 days ago, and keeps the rest', async () => {
    const stale = await createUser(env.DB, { email: 'stale@example.com' });
    const neverSeen = await createUser(env.DB, { email: 'never@example.com' });
    const seenYesterday = await createUser(env.DB, { email: 'active@example.com' });
    const newcomer = await createUser(env.DB, { email: 'new@example.com' });
    await state(stale, ago(366).slice(0, 10));
    await created(neverSeen, ago(400));
    await state(seenYesterday, ago(1).slice(0, 10));
    await created(seenYesterday, ago(500)); // old account, but seen yesterday
    await created(newcomer, ago(2));
    expect(await deleteInactive(env, NOW)).toBe(2);
    const left = (await env.DB.prepare('SELECT email FROM "user" ORDER BY email').all<{ email: string }>()).results.map((r) => r.email);
    expect(left).toEqual(['active@example.com', 'new@example.com']);
    const hashes = (await env.DB.prepare('SELECT email_hmac FROM tombstone').all<{ email_hmac: string }>()).results.map((r) => r.email_hmac).sort();
    expect(hashes).toEqual([await tombstoneHash(env.TOMBSTONE_HMAC_KEY, 'stale@example.com'), await tombstoneHash(env.TOMBSTONE_HMAC_KEY, 'never@example.com')].sort());
  });
});

describe('purgeAudit', () => {
  it('removes moderation audit rows at the 30-day window and keeps newer ones', async () => {
    await truncate(env.DB, ['moderation_audit']);
    await env.DB.prepare(
      `INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) VALUES ('old', NULL, 'm@example.com', 'hide', NULL, ?1), ('edge', NULL, 'm@example.com', 'hide', NULL, ?2), ('new', NULL, 'm@example.com', 'hide', NULL, ?3)`,
    ).bind(ago(30), ago(30, 1000), ago(1)).run();
    expect(await purgeAudit(env, NOW)).toBe(1);
    expect((await env.DB.prepare('SELECT id FROM moderation_audit ORDER BY id').all()).results.map((r) => r.id)).toEqual(['edge', 'new']);
  });
});

describe('purgeEphemera: notifications', () => {
  it('deletes notifications created at or before the 30-day cutoff and keeps a 29-day-old one', async () => {
    const u = await createUser(env.DB, { email: 'n@example.com' });
    await notify(env.DB, u, 'match', 'old', ago(30));
    await notify(env.DB, u, 'match', 'edge', ago(29, -1000));
    await notify(env.DB, u, 'match', 'new', ago(1));
    await purgeEphemera(env, NOW);
    const refs = (await env.DB.prepare('SELECT ref_id FROM notification ORDER BY ref_id').all<{ ref_id: string }>()).results.map((r) => r.ref_id);
    expect(refs.join(',')).toBe('edge,new');
  });
});

describe('purgeEphemera', () => {
  it('removes counters past 8 days, card views past 2 days, sent outbox rows past 7 days, expired sessions and verifications, and keeps newer rows', async () => {
    const u = await createUser(env.DB, { email: 'e@example.com' });
    const post = await createPost(env.DB, u);
    const window = (d: number) => new Date(NOW.getTime() - d * DAY).toISOString().slice(0, 13) + ':00:00Z';
    await env.DB.batch([
      env.DB.prepare('INSERT INTO rate_counter (key, window, n) VALUES (?, ?, 1), (?, ?, 1), (?, ?, 1)').bind('old', window(8.1), 'edge', window(7.9), 'now', window(0)),
      env.DB.prepare('INSERT INTO card_view (viewer_id, day, post_id) VALUES (?, ?, ?), (?, ?, ?), (?, ?, ?)').bind(u, ago(3).slice(0, 10), post, u, ago(2).slice(0, 10), post, u, ago(0).slice(0, 10), post),
      env.DB.prepare(`INSERT INTO email_outbox (id, kind, to_role, dedupe_key, created_at, sent_at) VALUES ('sent-old', 'request', 'user', 'k1', ?1, ?2), ('sent-new', 'request', 'user', 'k2', ?1, ?3), ('unsent', 'request', 'user', 'k3', ?1, NULL)`).bind(ago(9), ago(7, -1000), ago(7, 1000)),
      env.DB.prepare(`INSERT INTO session (id, expiresAt, token, createdAt, updatedAt, userId) VALUES ('s-old', ?1, 't1', ?1, ?1, ?3), ('s-new', ?2, 't2', ?1, ?1, ?3)`).bind(ago(1), ago(-1), u),
      env.DB.prepare(`INSERT INTO verification (id, identifier, value, expiresAt, createdAt, updatedAt) VALUES ('v-old', 'x', 'h', ?1, ?1, ?1), ('v-new', 'y', 'h', ?2, ?1, ?1)`).bind(ago(1), ago(-1)),
    ]);
    // 1 + 1 + 1 + 1 + 1 rows: one per table, so the count says every table was reached.
    expect(await purgeEphemera(env, NOW)).toBe(5);
    const ids = async (sql: string) => (await env.DB.prepare(sql).all<{ k: string }>()).results.map((r) => r.k).sort();
    expect(await ids('SELECT key AS k FROM rate_counter')).toEqual(['edge', 'now']);
    expect(await ids('SELECT day AS k FROM card_view')).toEqual([ago(2).slice(0, 10), ago(0).slice(0, 10)].sort());
    expect(await ids('SELECT id AS k FROM email_outbox')).toEqual(['sent-new', 'unsent']);
    expect(await ids('SELECT id AS k FROM session')).toEqual(['s-new']);
    expect(await ids('SELECT id AS k FROM verification')).toEqual(['v-new']);
  });
});

describe('purgeEphemera: the sender copy of a request nobody can accept (WR-06)', () => {
  it('purges pending copies older than a post life or whose recipient has no live post, and keeps the rest', async () => {
    await truncate(env.DB, ['connection_contacts', 'connections', 'post_contacts', 'posts']);
    const [sender, live, lapsed, old] = await Promise.all(['s', 'l', 'x', 'o'].map((k) => createUser(env.DB, { email: `${k}-copy@example.com` })));
    await createPost(env.DB, live!, {}, { share_email: 1 });
    await createPost(env.DB, lapsed!, { expires_at: ago(1) }, { share_email: 1 });
    await createPost(env.DB, old!, {}, { share_email: 1 });
    const conn = (id: string, recipient: string, state: string, createdDaysAgo: number, lo: string, hi: string) =>
      env.DB.prepare(`INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, created_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)`).bind(id, lo, hi, sender!, recipient, state, ago(createdDaysAgo));
    const pair = (r: string) => (sender! < r ? [sender!, r] : [r, sender!]) as [string, string];
    await env.DB.batch([
      conn('fresh', live!, 'pending', 1, ...pair(live!)),
      conn('lapsed', lapsed!, 'pending', 1, ...pair(lapsed!)),
      conn('stale', old!, 'pending', 61, ...pair(old!)),
      ...['fresh', 'lapsed', 'stale'].map((id) => env.DB.prepare(`INSERT INTO connection_contacts (connection_id, side, kind, value) VALUES (?, 'sender', 'instagram', 'x')`).bind(id)),
    ]);
    await purgeEphemera(env, NOW);
    const left = (await env.DB.prepare('SELECT connection_id AS k FROM connection_contacts').all<{ k: string }>()).results.map((r) => r.k);
    expect(left).toEqual(['fresh']);
    expect((await env.DB.prepare('SELECT count(*) AS n FROM connections').first<{ n: number }>())!.n).toBe(3); // the requests stay, only the copy goes
  });
});

describe('scheduled crons', () => {
  const fire = async (cron: string) => {
    const c = createScheduledController({ scheduledTime: NOW.getTime(), cron });
    const ctx = createExecutionContext();
    ctx.waitUntil(runCron(env, c.cron, new Date(c.scheduledTime)));
    await waitOnExecutionContext(ctx);
  };

  it('*/5 drains the outbox once', async () => {
    await env.DB.batch([enqueue(env.DB, { kind: 'data_request', toRole: 'operator', recipientId: null, refId: 'req-cron-1', dedupeKey: 'data:req-cron-1' }, NOW)]);
    const before = stubSent.length;
    await fire(CRON);
    expect(stubSent.slice(before).filter((m) => m.text.includes('req-cron-1'))).toHaveLength(1);
    expect((await env.DB.prepare(`SELECT sent_at FROM email_outbox WHERE dedupe_key = 'data:req-cron-1'`).first<{ sent_at: string | null }>())!.sent_at).toBe(NOW.toISOString());
    await fire(CRON);
    expect(stubSent.slice(before).filter((m) => m.text.includes('req-cron-1'))).toHaveLength(1);
  });

  it('17 3 * * * runs the daily jobs in order, request mail drained before digests are evaluated, logging cron:<job>:<count>', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    await fire(DAILY);
    expect(log.mock.calls.map((c) => c[0])).toEqual(['cron:hardDeleteExpired:0', 'cron:purgeTombstones:0', 'cron:purgeReports:0', 'cron:purgeAudit:0', 'cron:deleteInactive:0', 'cron:purgeEphemera:0', 'cron:drainOutbox:0', 'cron:evaluateDigests:0']);
  });

  it('17 3 * * * drains request mail before it evaluates digests', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const order: string[] = [];
    JOBS[DAILY] = JOBS[DAILY]!.map((j) => ({ name: j.name, run: async (e, n) => { order.push(j.name); await j.run(e, n); } }));
    const email = `daily-${crypto.randomUUID()}@example.com`;
    const recipient = await createUser(env.DB, { email });
    await env.DB.batch([enqueue(env.DB, { kind: 'request', toRole: 'user', recipientId: recipient, refId: null, dedupeKey: `request:${recipient}:daily` }, NOW)]);
    const before = stubSent.length;
    await fire(DAILY);
    expect(order.slice(-2)).toEqual(['drainOutbox', 'evaluateDigests']);
    expect(stubSent.slice(before).filter((m) => m.to === email)).toHaveLength(1);
  });

  it('a daily job that throws is logged by name and the next jobs still run', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    JOBS[DAILY] = [{ name: 'hardDeleteExpired', run: async () => { throw new TypeError('x@example.com'); } }, ...JOBS[DAILY]!.slice(1)];
    await fire(DAILY);
    expect(err).toHaveBeenCalledWith('cron:job-failed', 'hardDeleteExpired', 'TypeError');
    expect(log.mock.calls.map((c) => c[0])).toEqual(['cron:purgeTombstones:0', 'cron:purgeReports:0', 'cron:purgeAudit:0', 'cron:deleteInactive:0', 'cron:purgeEphemera:0', 'cron:drainOutbox:0', 'cron:evaluateDigests:0']);
  });
});
