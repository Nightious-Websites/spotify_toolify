import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { ADMIN_PAGE_SIZE } from '../src/config/finder';
import { listReports, oldestOpen } from '../src/lib/dal/admin';
import { banUser, createPost, createUser, truncate } from './helpers/seed';

const NOW = new Date('2026-12-08T12:00:00.000Z');
const HOUR = 3_600_000;
const KEY_A = `${env.CURSOR_HMAC_KEY}:mod-a`;
const KEY_B = `${env.CURSOR_HMAC_KEY}:mod-b`;

beforeEach(() => truncate(env.DB, ['moderation_audit', 'reports', 'session', 'post_contacts', 'posts', 'account_state']));

// Direct report insert with a chosen id and times: ids sort the same way as the time they were made at.
async function report(id: string, over: Record<string, unknown> = {}) {
  const row: Record<string, unknown> = { id, reason: 'spam', created_at: new Date(NOW.getTime() - HOUR).toISOString(), reported_email_hmac: 'h', ...over };
  const keys = Object.keys(row);
  await env.DB.prepare(`INSERT INTO reports (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`).bind(...keys.map((k) => row[k])).run();
}
const at = (i: number) => new Date(NOW.getTime() - 100 * HOUR + i * 60_000).toISOString();
const ids = (p: { reports: { id: string }[] }) => p.reports.map((r) => r.id);
const open = (opts: Parameters<typeof listReports>[1] = { tab: 'open' }, key = KEY_A, now = NOW) => listReports(env.DB, opts, now, key);

describe('admin queue paging (B-12)', () => {
  beforeEach(async () => {
    for (let i = 0; i < 25; i++) await report(`r${String(i).padStart(2, '0')}`, { created_at: at(i) });
  });

  it('25 open reports page as 10, 10, 5, oldest first, with no duplicate or skip and no cursor after the last', async () => {
    const p1 = await open();
    const p2 = await open({ tab: 'open', cursor: p1.nextCursor });
    const p3 = await open({ tab: 'open', cursor: p2.nextCursor });
    expect([p1, p2, p3].map((p) => p.reports.length)).toEqual([ADMIN_PAGE_SIZE, ADMIN_PAGE_SIZE, 5]);
    expect(p1.nextCursor).toBeTruthy();
    expect(p2.nextCursor).toBeTruthy();
    expect(p3.nextCursor).toBeNull();
    expect([...ids(p1), ...ids(p2), ...ids(p3)]).toEqual(Array.from({ length: 25 }, (_, i) => `r${String(i).padStart(2, '0')}`));
  });

  it('exactly one page of reports has no next cursor', async () => {
    await truncate(env.DB, ['reports']);
    for (let i = 0; i < ADMIN_PAGE_SIZE; i++) await report(`e${i}`, { created_at: at(i) });
    expect((await open()).nextCursor).toBeNull();
  });

  it('a report that arrives between page 1 and page 2 does not shift or duplicate page 2', async () => {
    const p1 = await open();
    await report('late-older', { created_at: at(-5) }); // sorts before everything page 1 showed: offset paging would repeat a row
    await report('late-newer', { created_at: at(500) });
    const p2 = await open({ tab: 'open', cursor: p1.nextCursor });
    expect(ids(p2)).toEqual(Array.from({ length: 10 }, (_, i) => `r${String(i + 10).padStart(2, '0')}`));
    expect(ids(p2)).not.toContain('late-older');
  });

  it('reports sharing one created time still page in id order without a skip', async () => {
    await truncate(env.DB, ['reports']);
    for (let i = 0; i < 15; i++) await report(`t${String(i).padStart(2, '0')}`, { created_at: at(1) });
    const p1 = await open();
    const p2 = await open({ tab: 'open', cursor: p1.nextCursor });
    expect([...ids(p1), ...ids(p2)]).toEqual(Array.from({ length: 15 }, (_, i) => `t${String(i).padStart(2, '0')}`));
  });

  it("a cursor from moderator A restarts at page 1 for moderator B", async () => {
    const p1 = await open();
    expect(ids(await open({ tab: 'open', cursor: p1.nextCursor }, KEY_B))).toEqual(ids(p1));
  });

  it('a cursor issued under one reason filter restarts when the filter changes, and works under the same one', async () => {
    await truncate(env.DB, ['reports']);
    for (let i = 0; i < 25; i++) await report(`f${String(i).padStart(2, '0')}`, { created_at: at(i), reason: i % 2 ? 'spam' : 'harassment' });
    const spam1 = await open({ tab: 'open', reason: 'spam' });
    expect(spam1.nextCursor).toBeTruthy();
    expect(ids(await open({ tab: 'open', reason: 'harassment', cursor: spam1.nextCursor }))).toEqual(ids(await open({ tab: 'open', reason: 'harassment' })));
    expect(ids(await open({ tab: 'open', reason: 'spam', cursor: spam1.nextCursor }))).not.toEqual(ids(spam1));
  });

  it('an expired, edited or other-tab cursor restarts at page 1', async () => {
    const p1 = await open();
    expect(ids(await open({ tab: 'open', cursor: p1.nextCursor }, KEY_A, new Date(NOW.getTime() + 2 * HOUR)))).toEqual(ids(p1));
    expect(ids(await open({ tab: 'open', cursor: `${p1.nextCursor}x` }))).toEqual(ids(p1));
    expect(ids(await open({ tab: 'open', cursor: 'garbage' }))).toEqual(ids(p1));
    await report('res', { created_at: at(0), resolved_at: at(1), resolution: 'dismissed' });
    expect(ids(await open({ tab: 'resolved', cursor: p1.nextCursor }))).toEqual(['res']);
  });

  it('resolved reports page newest resolution first, keyset stable', async () => {
    for (let i = 0; i < 12; i++) await report(`x${String(i).padStart(2, '0')}`, { created_at: at(0), resolved_at: at(i), resolution: 'dismissed', moderator_email: 'mod@example.com' });
    const p1 = await open({ tab: 'resolved' });
    await report('x-newest', { created_at: at(0), resolved_at: at(99), resolution: 'dismissed' });
    const p2 = await open({ tab: 'resolved', cursor: p1.nextCursor });
    expect(ids(p1)).toEqual(Array.from({ length: 10 }, (_, i) => `x${String(11 - i).padStart(2, '0')}`));
    expect(ids(p2)).toEqual(['x01', 'x00']);
    expect(p1.reports[0]!.moderator).toBe('mod');
  });
});

describe('admin queue filters', () => {
  it('reason narrows to an exact match, and a value outside the six is ignored', async () => {
    await report('a', { created_at: at(1), reason: 'spam' });
    await report('b', { created_at: at(2), reason: 'harassment' });
    await report('c', { created_at: at(3), reason: 'scraping' });
    expect(ids(await open({ tab: 'open', reason: 'spam' }))).toEqual(['a']);
    expect(ids(await open({ tab: 'open', reason: 'scraping' }))).toEqual(['c']);
    expect(ids(await open({ tab: 'open', reason: "x' OR 1=1 --" }))).toEqual(['a', 'b', 'c']);
  });

  it('status narrows to live, hidden or banned posts, and a report with no post matches none', async () => {
    const mk = async (hidden: boolean, banned: boolean) => {
      const u = await createUser(env.DB, { email: `${crypto.randomUUID()}@example.com` });
      const post = await createPost(env.DB, u, hidden ? { hidden_at: at(0) } : {});
      if (banned) await banUser(env.DB, u);
      return { u, post };
    };
    const live = await mk(false, false);
    const hidden = await mk(true, false);
    const banned = await mk(true, true);
    await report('live', { created_at: at(1), post_id: live.post, reported_user_id: live.u });
    await report('hidden', { created_at: at(2), post_id: hidden.post, reported_user_id: hidden.u });
    await report('banned', { created_at: at(3), post_id: banned.post, reported_user_id: banned.u });
    await report('nopost', { created_at: at(4) });
    expect(ids(await open({ tab: 'open', status: 'live' }))).toEqual(['live']);
    expect(ids(await open({ tab: 'open', status: 'hidden' }))).toEqual(['hidden']);
    expect(ids(await open({ tab: 'open', status: 'banned' }))).toEqual(['banned']);
    expect(ids(await open({ tab: 'open', status: 'nonsense' }))).toEqual(['live', 'hidden', 'banned', 'nopost']);
    expect((await open()).reports.map((r) => r.post?.status ?? null)).toEqual(['live', 'hidden', 'banned', null]);
  });
});

describe('oldestOpen (R-44 SLA tile)', () => {
  it('exactly 24 hours is at target, one second more is over', async () => {
    await report('a', { created_at: new Date(NOW.getTime() - 24 * HOUR).toISOString() });
    expect(await oldestOpen(env.DB, NOW)).toEqual({ count: 1, oldestHours: 24, over: false });
    expect((await oldestOpen(env.DB, new Date(NOW.getTime() + 1000))).over).toBe(true);
  });

  it('takes the oldest open report and ignores resolved ones', async () => {
    await report('old-resolved', { created_at: at(0), resolved_at: at(1), resolution: 'dismissed' });
    await report('a', { created_at: new Date(NOW.getTime() - 3 * HOUR).toISOString() });
    await report('b', { created_at: new Date(NOW.getTime() - 1 * HOUR).toISOString() });
    expect(await oldestOpen(env.DB, NOW)).toEqual({ count: 2, oldestHours: 3, over: false });
  });

  it('an empty queue is count 0 with no age', async () => {
    expect(await oldestOpen(env.DB, NOW)).toEqual({ count: 0, oldestHours: null, over: false });
  });
});
