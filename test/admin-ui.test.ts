import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { ACCOUNT_EVENTS_PAGE_SIZE, ADMIN_PAGE_SIZE, AUDIT_DAYS, AUDIT_PAGE_SIZE } from '../src/config/finder';
import { accountEvents, accountSummary, listAudit, listReports, oldestOpen, restoreWithoutReport, unban } from '../src/lib/dal/admin';
import { handleAccountAction, type AccountActionDeps } from '../src/pages/api/admin/account-action';
import type { Viewer } from '../src/lib/viewer';
import { banUser, createPost, createUser, truncate } from './helpers/seed';

const NOW = new Date('2026-12-08T12:00:00.000Z');
const HOUR = 3_600_000;
const KEY_A = `${env.CURSOR_HMAC_KEY}:mod-a`;
const KEY_B = `${env.CURSOR_HMAC_KEY}:mod-b`;

beforeEach(() => truncate(env.DB, ['moderation_audit', 'reports', 'session', 'post_contacts', 'post_hidden', 'posts', 'account_state']));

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

describe('report tile links (02.1-20)', () => {
  it('carries the reported account id and the post playlist id, and a report with no account has no history link', async () => {
    const u = await createUser(env.DB, { email: `${crypto.randomUUID()}@example.com` });
    await createPost(env.DB, u, { playlist_id: '0123456789abcdefghijAB' });
    await report('l1', { reported_user_id: u, created_at: at(1), reporter_id: u });
    await report('l2', { created_at: at(2) });
    const { reports } = await open();
    expect(reports.map((r) => [r.id, r.accountId, r.post?.playlistId ?? null])).toEqual([['l1', u, '0123456789abcdefghijAB'], ['l2', null, null]]);
    expect(JSON.stringify(reports)).not.toMatch(/reporter/i);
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

// Account history, unban, restore and the audit list (B-12, 02.1-04 task 2).
const MOD = 'mod@example.com';
const DAY = 24 * HOUR;
const who = (email = `${crypto.randomUUID()}@example.com`) => createUser(env.DB, { email });
async function audit(id: string, over: Record<string, unknown> = {}) {
  const row: Record<string, unknown> = { id, report_id: null, moderator_email: MOD, action: 'ban', target_user_id: null, created_at: NOW.toISOString(), ...over };
  const keys = Object.keys(row);
  await env.DB.prepare(`INSERT INTO moderation_audit (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`).bind(...keys.map((k) => row[k])).run();
}
const auditRows = async (action?: string) =>
  (await env.DB.prepare(`SELECT report_id, moderator_email, action, target_user_id FROM moderation_audit ${action ? 'WHERE action = ?' : ''}`).bind(...(action ? [action] : [])).all()).results;
const ago = (ms: number) => new Date(NOW.getTime() - ms).toISOString();

describe('accountSummary', () => {
  it('is null for an unknown id', async () => {
    expect(await accountSummary(env.DB, crypto.randomUUID(), NOW)).toBeNull();
  });

  it('gives handle, banned flag, post status and report count, with no email', async () => {
    const u = await who('person@example.com');
    await createPost(env.DB, u, { handle: 'Amber Heron 07', hidden_at: ago(HOUR) });
    await banUser(env.DB, u);
    await report('s1', { reported_user_id: u });
    await report('s2', { reported_user_id: u });
    const s = await accountSummary(env.DB, u, NOW);
    expect(s).toEqual({ handle: 'Amber Heron 07', banned: true, post: 'hidden', reports: 2 });
    expect(JSON.stringify(s)).not.toContain('@');
  });

  it('an account with no post has a null handle and post', async () => {
    expect(await accountSummary(env.DB, await who(), NOW)).toEqual({ handle: null, banned: false, post: null, reports: 0 });
  });
});

describe('accountEvents', () => {
  it('lists reports about the account and audit rows on it, newest first, and nothing about anyone else', async () => {
    const u = await who();
    const other = await who();
    await report('e-old', { reported_user_id: u, created_at: ago(3 * HOUR), reason: 'spam' });
    await audit('a-mid', { target_user_id: u, action: 'hide', created_at: ago(2 * HOUR) });
    await report('e-new', { reported_user_id: u, created_at: ago(HOUR), reason: 'harassment', resolution: 'dismissed', resolved_at: ago(HOUR / 2) });
    await report('e-other', { reported_user_id: other });
    await audit('a-other', { target_user_id: other });
    const page = await accountEvents(env.DB, u, {}, NOW, KEY_A);
    expect(page.events.map((e) => [e.id, e.kind, e.label])).toEqual([
      ['e-new', 'report', 'harassment'],
      ['a-mid', 'audit', 'hide'],
      ['e-old', 'report', 'spam'],
    ]);
    expect(page.events[1]!.moderator).toBe('mod');
    expect(page.events[0]!.resolution).toBe('dismissed');
    expect(page.nextCursor).toBeNull();
  });

  it('leaves out a row older than AUDIT_DAYS, and an account with no history is an empty list', async () => {
    const u = await who();
    await report('old', { reported_user_id: u, created_at: ago(AUDIT_DAYS * DAY + HOUR) });
    await audit('a-old', { target_user_id: u, created_at: ago(AUDIT_DAYS * DAY + HOUR) });
    await report('fresh', { reported_user_id: u, created_at: ago(DAY) });
    expect((await accountEvents(env.DB, u, {}, NOW, KEY_A)).events.map((e) => e.id)).toEqual(['fresh']);
    expect(await accountEvents(env.DB, await who(), {}, NOW, KEY_A)).toEqual({ events: [], nextCursor: null });
  });

  it('pages ACCOUNT_EVENTS_PAGE_SIZE at a time with a cursor, no repeat or skip, and refuses another moderator', async () => {
    const u = await who();
    for (let i = 0; i < ACCOUNT_EVENTS_PAGE_SIZE + 10; i++) {
      if (i % 2) await audit(`ev${String(i).padStart(3, '0')}`, { target_user_id: u, created_at: ago((i + 1) * 60_000) });
      else await report(`ev${String(i).padStart(3, '0')}`, { reported_user_id: u, created_at: ago((i + 1) * 60_000) });
    }
    const p1 = await accountEvents(env.DB, u, {}, NOW, KEY_A);
    const p2 = await accountEvents(env.DB, u, { cursor: p1.nextCursor }, NOW, KEY_A);
    expect([p1.events.length, p2.events.length, p2.nextCursor]).toEqual([ACCOUNT_EVENTS_PAGE_SIZE, 10, null]);
    expect([...p1.events, ...p2.events].map((e) => e.id)).toEqual(Array.from({ length: ACCOUNT_EVENTS_PAGE_SIZE + 10 }, (_, i) => `ev${String(i).padStart(3, '0')}`));
    expect((await accountEvents(env.DB, u, { cursor: p1.nextCursor }, NOW, KEY_B)).events.map((e) => e.id)).toEqual(p1.events.map((e) => e.id));
    const v = await who();
    expect((await accountEvents(env.DB, v, { cursor: p1.nextCursor }, NOW, KEY_A)).events).toEqual([]); // a cursor made for one account does not page another
  });
});

describe('unban', () => {
  it('clears the ban, writes exactly one unban audit row with no report, and leaves the post hidden', async () => {
    const u = await who();
    const post = await createPost(env.DB, u, { hidden_at: ago(HOUR) });
    await banUser(env.DB, u);
    expect(await unban(env.DB, MOD, u, NOW)).toEqual({ ok: true });
    expect((await env.DB.prepare('SELECT banned_at FROM account_state WHERE user_id = ?').bind(u).first())!.banned_at).toBeNull();
    expect(await auditRows('unban')).toEqual([{ report_id: null, moderator_email: MOD, action: 'unban', target_user_id: u }]);
    expect((await env.DB.prepare('SELECT hidden_at FROM posts WHERE id = ?').bind(post).first())!.hidden_at).not.toBeNull();
  });

  it('a second unban says already and writes nothing', async () => {
    const u = await who();
    await banUser(env.DB, u);
    await unban(env.DB, MOD, u, NOW);
    expect(await unban(env.DB, MOD, u, NOW)).toEqual({ ok: false, code: 'already' });
    expect(await auditRows('unban')).toHaveLength(1);
  });

  it('two unbans at the same moment still write one row', async () => {
    const u = await who();
    await banUser(env.DB, u);
    await Promise.all([unban(env.DB, MOD, u, NOW), unban(env.DB, MOD, u, NOW)]);
    expect(await auditRows('unban')).toHaveLength(1);
  });

  it('an unknown id is not_found and a never-banned account is already, neither writing a row', async () => {
    expect(await unban(env.DB, MOD, crypto.randomUUID(), NOW)).toEqual({ ok: false, code: 'not_found' });
    expect(await unban(env.DB, MOD, await who(), NOW)).toEqual({ ok: false, code: 'already' });
    expect(await auditRows()).toEqual([]);
  });
});

describe('restoreWithoutReport', () => {
  it('unhides the post, clears its hidden marker, and writes one restore audit row with a null report', async () => {
    const u = await who();
    const post = await createPost(env.DB, u, { hidden_at: ago(HOUR) });
    await env.DB.prepare('INSERT INTO post_hidden (user_id, season, hidden_at) VALUES (?, ?, ?)').bind(u, '2026', ago(HOUR)).run();
    expect(await restoreWithoutReport(env.DB, MOD, u, NOW)).toEqual({ ok: true });
    expect((await env.DB.prepare('SELECT hidden_at FROM posts WHERE id = ?').bind(post).first())!.hidden_at).toBeNull();
    expect((await env.DB.prepare('SELECT count(*) AS n FROM post_hidden').first())!.n).toBe(0);
    expect(await auditRows('restore')).toEqual([{ report_id: null, moderator_email: MOD, action: 'restore', target_user_id: u }]);
  });

  it('a live post says already, a second restore says already, an account with no post is not_found; none writes a row', async () => {
    const live = await who();
    await createPost(env.DB, live);
    expect(await restoreWithoutReport(env.DB, MOD, live, NOW)).toEqual({ ok: false, code: 'already' });
    expect(await restoreWithoutReport(env.DB, MOD, await who(), NOW)).toEqual({ ok: false, code: 'not_found' });
    expect(await restoreWithoutReport(env.DB, MOD, crypto.randomUUID(), NOW)).toEqual({ ok: false, code: 'not_found' });
    expect(await auditRows()).toEqual([]);
    const hidden = await who();
    await createPost(env.DB, hidden, { hidden_at: ago(HOUR) });
    await restoreWithoutReport(env.DB, MOD, hidden, NOW);
    expect(await restoreWithoutReport(env.DB, MOD, hidden, NOW)).toEqual({ ok: false, code: 'already' });
    expect(await auditRows('restore')).toHaveLength(1);
  });
});

describe('listAudit', () => {
  it('lists newest first, pages AUDIT_PAGE_SIZE with a cursor, and shows the moderator as the part before @', async () => {
    const u = await who();
    for (let i = 0; i < AUDIT_PAGE_SIZE + 5; i++) await audit(`au${String(i).padStart(3, '0')}`, { target_user_id: u, created_at: ago(i * 60_000) });
    const p1 = await listAudit(env.DB, {}, NOW, KEY_A);
    const p2 = await listAudit(env.DB, { cursor: p1.nextCursor }, NOW, KEY_A);
    expect([p1.rows.length, p2.rows.length, p2.nextCursor]).toEqual([AUDIT_PAGE_SIZE, 5, null]);
    expect([...p1.rows, ...p2.rows].map((r) => r.id)).toEqual(Array.from({ length: AUDIT_PAGE_SIZE + 5 }, (_, i) => `au${String(i).padStart(3, '0')}`));
    expect(p1.rows[0]!.moderator).toBe('mod');
    expect(p1.rows[0]!.target).toBe(u);
  });

  it('names the account an action touched by the handle of its latest post, and no handle when it has none', async () => {
    const u = await who();
    const bare = await who();
    await createPost(env.DB, u, { handle: 'Pale Lark 74' });
    await audit('h1', { target_user_id: u, created_at: ago(HOUR) });
    await audit('h2', { target_user_id: bare, created_at: ago(2 * HOUR) });
    expect((await listAudit(env.DB, {}, NOW, KEY_A)).rows.map((r) => r.handle)).toEqual(['Pale Lark 74', null]);
  });

  it('filters by action, ignores an action outside the five, and returns a deleted account as target null', async () => {
    await audit('x1', { action: 'hide', created_at: ago(3 * HOUR) });
    await audit('x2', { action: 'unban', created_at: ago(2 * HOUR), target_user_id: crypto.randomUUID() });
    await audit('x3', { action: 'ban', created_at: ago(HOUR), target_user_id: null });
    expect((await listAudit(env.DB, { action: 'unban' }, NOW, KEY_A)).rows.map((r) => r.id)).toEqual(['x2']);
    expect((await listAudit(env.DB, { action: "x' OR 1=1 --" }, NOW, KEY_A)).rows.map((r) => r.id)).toEqual(['x3', 'x2', 'x1']);
    expect((await listAudit(env.DB, {}, NOW, KEY_A)).rows.map((r) => r.target)).toEqual([null, null, null]);
  });

  it('a cursor issued under one action filter restarts when the filter changes', async () => {
    for (let i = 0; i < AUDIT_PAGE_SIZE + 5; i++) await audit(`f${String(i).padStart(3, '0')}`, { action: i % 2 ? 'hide' : 'ban', created_at: ago(i * 60_000) });
    const hide = await listAudit(env.DB, { action: 'hide' }, NOW, KEY_A);
    expect(hide.nextCursor).toBeNull(); // 27 hide rows: one page
    const all = await listAudit(env.DB, {}, NOW, KEY_A);
    expect((await listAudit(env.DB, { action: 'ban', cursor: all.nextCursor }, NOW, KEY_A)).rows.map((r) => r.id)).toEqual((await listAudit(env.DB, { action: 'ban' }, NOW, KEY_A)).rows.map((r) => r.id));
  });
});

describe('no admin view model holds an email address (T-02.1-17)', () => {
  it('every function returns objects with no address in them', async () => {
    const u = await who('subject@example.com');
    await createPost(env.DB, u, { hidden_at: ago(HOUR) });
    await banUser(env.DB, u);
    await report('n1', { reported_user_id: u, created_at: ago(2 * HOUR), resolved_at: ago(HOUR), resolution: 'banned', moderator_email: MOD });
    await report('n2', { reported_user_id: u, created_at: ago(HOUR / 2), reporter_id: await who('reporter@example.com') });
    await audit('n3', { target_user_id: u, action: 'ban', created_at: ago(HOUR) });
    await unban(env.DB, MOD, u, NOW);
    await restoreWithoutReport(env.DB, MOD, u, NOW);
    const outputs = [
      await listReports(env.DB, { tab: 'open' }, NOW, KEY_A),
      await listReports(env.DB, { tab: 'resolved' }, NOW, KEY_A),
      await oldestOpen(env.DB, NOW),
      await accountSummary(env.DB, u, NOW),
      await accountEvents(env.DB, u, {}, NOW, KEY_A),
      await listAudit(env.DB, {}, NOW, KEY_A),
    ];
    for (const o of outputs) expect(JSON.stringify(o)).not.toMatch(/[^\s"@]+@[^\s"@]+/);
    expect((await listAudit(env.DB, {}, NOW, KEY_A)).rows.length).toBeGreaterThan(2);
    expect(JSON.stringify(outputs)).not.toMatch(/reporter_id|reporterId/);
  });
});

// POST /api/admin/account-action (T-02.1-15).
const ORIGIN = 'https://toolify.services';
const modViewer = (): Viewer => ({ id: 'mod', email: 'Mod@Example.com', ageConfirmedAt: null });
const normal = (): Viewer => ({ id: 'someone', email: 'someone@example.com', ageConfirmedAt: NOW.toISOString() });
const deps = (viewer: Viewer | null, over: Partial<AccountActionDeps> = {}): AccountActionDeps => ({ viewer, db: env.DB, moderators: env.MODERATOR_EMAILS, now: () => NOW, ...over });
const jsonReq = (body: unknown) => new Request(`${ORIGIN}/api/admin/account-action`, { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify(body) });
const formReq = (body: Record<string, string>) =>
  new Request(`${ORIGIN}/api/admin/account-action`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body: new URLSearchParams(body).toString() });
const bannedAccount = async () => {
  const u = await who();
  await banUser(env.DB, u);
  return u;
};

describe('POST /api/admin/account-action', () => {
  it('answers an empty 404 with no-store to a signed-out visitor and to a normal user, before reading the body', async () => {
    const u = await bannedAccount();
    for (const viewer of [null, normal()]) {
      const req = formReq({ userId: u, action: 'unban' });
      const res = await handleAccountAction(req, deps(viewer));
      expect(res.status).toBe(404);
      expect(await res.text()).toBe('');
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(req.bodyUsed).toBe(false);
    }
    expect(await auditRows()).toEqual([]);
    expect((await env.DB.prepare('SELECT banned_at FROM account_state WHERE user_id = ?').bind(u).first())!.banned_at).not.toBeNull();
  });

  it('a moderator form post unbans and 303s back to the account page with status=done', async () => {
    const u = await bannedAccount();
    const res = await handleAccountAction(formReq({ userId: u, action: 'unban' }), deps(modViewer()));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe(`/admin/accounts/${u}?status=done`);
    expect(await auditRows('unban')).toEqual([{ report_id: null, moderator_email: MOD, action: 'unban', target_user_id: u }]);
  });

  it('restore unhides the post and answers JSON { ok: true }', async () => {
    const u = await who();
    const post = await createPost(env.DB, u, { hidden_at: ago(HOUR) });
    const res = await handleAccountAction(jsonReq({ userId: u, action: 'restore' }), deps(modViewer()));
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect((await env.DB.prepare('SELECT hidden_at FROM posts WHERE id = ?').bind(post).first())!.hidden_at).toBeNull();
  });

  it.each([
    ['an unknown action', { userId: 'x', action: 'ban' }, 400],
    ['a missing userId', { action: 'unban' }, 400],
    ['an unknown account', { userId: 'no-such-user', action: 'unban' }, 404],
  ])('%s is status=failed on a form and an error status as JSON', async (_n, body, status) => {
    const f = await handleAccountAction(formReq(body as Record<string, string>), deps(modViewer()));
    expect(f.status).toBe(303);
    expect(f.headers.get('location')).toBe(`/admin/accounts/${encodeURIComponent((body as { userId?: string }).userId ?? '')}?status=failed`);
    expect((await handleAccountAction(jsonReq(body), deps(modViewer()))).status).toBe(status);
  });

  it('an account that is already unbanned is status=failed on a form and 409 as JSON, with no audit row', async () => {
    const u = await who();
    expect((await handleAccountAction(formReq({ userId: u, action: 'unban' }), deps(modViewer()))).headers.get('location')).toBe(`/admin/accounts/${u}?status=failed`);
    expect((await handleAccountAction(jsonReq({ userId: u, action: 'unban' }), deps(modViewer()))).status).toBe(409);
    expect(await auditRows()).toEqual([]);
  });

  it('a throw is a quiet 500 that does not echo the error', async () => {
    const boom = { prepare: () => { throw new Error('secret-detail'); } } as unknown as D1Database;
    const res = await handleAccountAction(jsonReq({ userId: 'u', action: 'unban' }), deps(modViewer(), { db: boom }));
    expect(res.status).toBe(500);
    expect(await res.text()).not.toContain('secret-detail');
  });
});
