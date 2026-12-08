import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isModerator } from '../src/lib/admin';
import { deleteAccount, tombstoneHash } from '../src/lib/dal/account';
import { createPost as createOwnPost, deletePost } from '../src/lib/dal/posts';
import { createReport } from '../src/lib/dal/safety';
import { getFeed } from '../src/lib/dal/feed';
import { getPreview } from '../src/lib/dal/preview';
import { handleReportAction, type ReportActionDeps } from '../src/pages/api/admin/report-action';
import { loadViewer, type Viewer } from '../src/lib/viewer';
import { createPost, createUser, notify, react, truncate } from './helpers/seed';

const NOW = new Date();
const ORIGIN = 'https://toolify.services';
const MOD = 'mod@example.com';
const LISBON = { own_cc: 'PT', own_geoname_id: 2267057, own_city_text: 'Lisbon', own_city_norm: 'lisbon', own_lat: 38.71667, own_lon: -9.13333 };
const BARCELONA = { twin_cc: 'ES', twin_geoname_id: 3128760, twin_city_text: 'Barcelona', twin_city_norm: 'barcelona', twin_lat: 41.38879, twin_lon: 2.15899 };

beforeEach(() =>
  truncate(env.DB, ['notification', 'reaction', 'moderation_audit', 'reports', 'email_outbox', 'tombstone', 'session', 'post_contacts', 'posts', 'account_state', 'rate_counter']),
);
afterEach(() => vi.restoreAllMocks());

const person = async (email = `u${crypto.randomUUID()}@Example.com`): Promise<Viewer> => ({ id: await createUser(env.DB, { email }), email, ageConfirmedAt: NOW.toISOString() });
const moderator = (): Viewer => ({ id: 'mod', email: 'Mod@Example.com', ageConfirmedAt: null });
const deps = (viewer: Viewer | null, over: Partial<ReportActionDeps> = {}): ReportActionDeps => ({ viewer, db: env.DB, moderators: env.MODERATOR_EMAILS, now: () => NOW, ...over });
const json = (body: unknown) => new Request(`${ORIGIN}/api/admin/report-action`, { method: 'POST', headers: { 'content-type': 'application/json', origin: ORIGIN }, body: JSON.stringify(body) });
const form = (body: Record<string, string>) =>
  new Request(`${ORIGIN}/api/admin/report-action`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body: new URLSearchParams(body).toString() });
const act = (reportId: string, action: string, viewer: Viewer | null = moderator()) => handleReportAction(json({ reportId, action }), deps(viewer));
const count = async (table: string) => (await env.DB.prepare(`SELECT count(*) AS n FROM ${table}`).first<{ n: number }>())!.n;

// A viewer who sees the reported post in the feed (Barcelona with a Lisbon twin; the reported post is the mirror image), plus the report.
async function scene(reason = 'harassment', details: string | null = 'rude') {
  const viewer = await person();
  await createPost(env.DB, viewer.id, { handle: 'Viewer' });
  const reporter = await person();
  const subject = await person();
  const postId = await createPost(env.DB, subject.id, { handle: 'Reported Heron 09', ...LISBON, ...BARCELONA });
  const made = await createReport(env.DB, reporter.id, { postId: postId, reason, details }, env.TOMBSTONE_HMAC_KEY, NOW);
  if (!made.ok) throw new Error('report not stored');
  return { viewer, reporter, subject, postId, reportId: made.id };
}
const handles = async (viewerId: string) => (await getFeed(env.DB, viewerId, {}, NOW, { cursor: env.CURSOR_HMAC_KEY })).cards.map((c) => c.postId);

describe('isModerator', () => {
  it.each([
    ['mod@example.com', 'mod@example.com', true],
    ['Mod@Example.COM', ' a@example.com , mod@example.com', true],
    ['ｍｏｄ@example.com', 'mod@example.com', true], // fullwidth letters fold under NFKC
    ['mod@example.com.evil.test', 'mod@example.com', false],
    ['xmod@example.com', 'mod@example.com', false],
    ['mod@example.com', '', false],
    ['mod@example.com', undefined, false],
    ['', ',,', false],
    [null, 'mod@example.com', false],
  ])('%s against %j is %s', (email, list, want) => {
    expect(isModerator(email as string | null, list as string | undefined)).toBe(want);
  });
});

describe('admin tracer: a moderator hides a reported post', () => {
  it('the post leaves the feed and the preview, the report is resolved, one audit row, one review mail for the reporter', async () => {
    const { viewer, reporter, postId, reportId } = await scene();
    expect(await handles(viewer.id)).toContain(postId);
    expect((await getPreview(env.DB, NOW)).map((c) => c.handle)).toContain('Reported Heron 09');

    const res = await act(reportId, 'hide');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });

    expect(await handles(viewer.id)).not.toContain(postId);
    expect((await getPreview(env.DB, NOW)).map((c) => c.handle)).not.toContain('Reported Heron 09');
    const r = (await env.DB.prepare('SELECT resolution, resolved_at, moderator_email FROM reports WHERE id = ?').bind(reportId).first())!;
    expect(r).toEqual({ resolution: 'hidden', resolved_at: NOW.toISOString(), moderator_email: MOD });
    const audit = (await env.DB.prepare('SELECT report_id, moderator_email, action, created_at FROM moderation_audit').all()).results;
    expect(audit).toEqual([{ report_id: reportId, moderator_email: MOD, action: 'hide', created_at: NOW.toISOString() }]);
    const mail = (await env.DB.prepare('SELECT kind, to_role, recipient_id, ref_id FROM email_outbox WHERE kind = ?').bind('report_review').all()).results;
    expect(mail).toEqual([{ kind: 'report_review', to_role: 'user', recipient_id: reporter.id, ref_id: reportId }]);
  });

  it('a form post redirects 303 to the list and a repeat answers already_resolved', async () => {
    const { reportId } = await scene();
    const res = await handleReportAction(form({ reportId, action: 'hide' }), deps(moderator()));
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/admin/reports?state=resolved&status=done');
    const again = await act(reportId, 'hide');
    expect([again.status, await again.json()]).toEqual([409, { ok: false, code: 'already_resolved' }]);
    expect(await count('moderation_audit')).toBe(1);
  });

  it('a signed-out visitor and a signed-in non-moderator get an empty 404 and nothing changes', async () => {
    const { reportId, postId } = await scene();
    const stranger = await person();
    for (const who of [null, stranger]) {
      const res = await act(reportId, 'hide', who);
      expect(res.status).toBe(404);
      expect(await res.text()).toBe('');
    }
    expect((await env.DB.prepare('SELECT resolved_at FROM reports').first<{ resolved_at: string | null }>())!.resolved_at).toBeNull();
    expect((await env.DB.prepare('SELECT hidden_at FROM posts WHERE id = ?').bind(postId).first<{ hidden_at: string | null }>())!.hidden_at).toBeNull();
    expect(await count('moderation_audit')).toBe(0);
  });

  it('refuses an unknown report, an unknown action and a missing id', async () => {
    const { reportId } = await scene();
    expect((await act('nope', 'hide')).status).toBe(404);
    expect((await act(reportId, 'delete-everything')).status).toBe(400);
    expect((await handleReportAction(json({ action: 'hide' }), deps(moderator()))).status).toBe(400);
    expect(await count('moderation_audit')).toBe(0);
  });
});

const hiddenAt = async (postId: string) => (await env.DB.prepare('SELECT hidden_at FROM posts WHERE id = ?').bind(postId).first<{ hidden_at: string | null }>())!.hidden_at;
const outbox = async () => (await env.DB.prepare(`SELECT recipient_id, ref_id FROM email_outbox WHERE kind = 'report_review'`).all()).results;
const sessions = (...ids: string[]) =>
  env.DB.batch(ids.map((id, i) => env.DB.prepare(`INSERT INTO session (id, expiresAt, token, createdAt, updatedAt, userId) VALUES (?1, ?2, ?3, ?2, ?2, ?4)`).bind(`s${i}-${id}`, new Date(NOW.getTime() + 86_400_000).toISOString(), `t${i}-${id}`, id)));
const resolution = async (reportId: string) => (await env.DB.prepare('SELECT resolution, moderator_email FROM reports WHERE id = ?').bind(reportId).first())!;

const kinds = async () => (await env.DB.prepare('SELECT group_concat(kind) AS k FROM (SELECT kind FROM reaction ORDER BY kind)').first<{ k: string | null }>())!.k ?? '';

describe('ban notifications', () => {
  it('removes every notification about the banned person and keeps the rest', async () => {
    const { viewer, subject, reportId } = await scene();
    const third = await person();
    await notify(env.DB, viewer.id, 'accepted', subject.id);
    await notify(env.DB, third.id, 'match', subject.id);
    await notify(env.DB, viewer.id, 'match', third.id); // unrelated: stays
    expect((await act(reportId, 'ban')).status).toBe(200);
    expect(await count('notification')).toBe(1);
  });
});

describe('ban reactions', () => {
  it('removes every reaction by and on the banned person and keeps the rest', async () => {
    const { viewer, subject, reporter, postId, reportId } = await scene();
    const viewerPostId = (await env.DB.prepare('SELECT id FROM posts WHERE user_id = ?').bind(viewer.id).first<{ id: string }>())!.id;
    const third = await person();
    const thirdPost = await createPost(env.DB, third.id, { handle: 'Third Owl 04' });
    await react(env.DB, postId, viewer.id, 'heart'); // on the banned person's post
    await react(env.DB, postId, third.id, 'cheer'); // on the banned person's post
    await react(env.DB, viewerPostId, subject.id, 'fire'); // by the banned person
    await react(env.DB, thirdPost, subject.id, 'headphones'); // by the banned person
    await react(env.DB, thirdPost, viewer.id, 'sparkles'); // unrelated: stays
    expect(await kinds()).toBe('cheer,fire,headphones,heart,sparkles');
    expect((await act(reportId, 'ban')).status).toBe(200);
    expect(await kinds()).toBe('sparkles');
    expect(reporter.id).toBeTruthy();
  });
});

describe('ban', () => {
  it('stamps banned_at, deletes every session of the person, hides their post, audits, and their old cookie is signed out', async () => {
    const { subject, reporter, postId, reportId } = await scene();
    await sessions(subject.id, subject.id, reporter.id);
    const res = await act(reportId, 'ban');
    expect([res.status, await res.json()]).toEqual([200, { ok: true }]);

    expect((await env.DB.prepare('SELECT banned_at FROM account_state WHERE user_id = ?').bind(subject.id).first<{ banned_at: string }>())!.banned_at).toBe(NOW.toISOString());
    expect((await env.DB.prepare('SELECT userId FROM session').all()).results).toEqual([{ userId: reporter.id }]);
    expect(await hiddenAt(postId)).toBe(NOW.toISOString());
    expect(await resolution(reportId)).toEqual({ resolution: 'banned', moderator_email: MOD });
    expect((await env.DB.prepare('SELECT action, target_user_id FROM moderation_audit').all()).results).toEqual([{ action: 'ban', target_user_id: subject.id }]);
    expect(await outbox()).toEqual([{ recipient_id: reporter.id, ref_id: reportId }]);
    // The cookie would still decode to a session; the viewer loader refuses it.
    expect(await loadViewer(env.DB, { user: { id: subject.id, email: subject.email } }, '2026-01-01', () => {})).toBeNull();
  });

  it('a ban on a report about a deleted account writes a banned tombstone for the keyed hash', async () => {
    const { subject, reportId } = await scene();
    await deleteAccount(env.DB, subject.id, env.TOMBSTONE_HMAC_KEY, NOW);
    const hash = await tombstoneHash(env.TOMBSTONE_HMAC_KEY, subject.email);
    expect((await env.DB.prepare('SELECT banned FROM tombstone WHERE email_hmac = ?').bind(hash).first<{ banned: number }>())!.banned).toBe(0);
    expect((await act(reportId, 'ban')).status).toBe(200);
    expect((await env.DB.prepare('SELECT banned FROM tombstone WHERE email_hmac = ?').bind(hash).first<{ banned: number }>())!.banned).toBe(1);
    expect((await env.DB.prepare('SELECT target_user_id FROM moderation_audit').first<{ target_user_id: string | null }>())!.target_user_id).toBeNull();
  });
});

describe('restore and dismiss', () => {
  it('restore clears hidden_at, resolves the report as restored, audits, and queues no second mail', async () => {
    const { viewer, postId, reportId } = await scene();
    await act(reportId, 'hide');
    const res = await act(reportId, 'restore');
    expect([res.status, await res.json()]).toEqual([200, { ok: true }]);
    expect(await hiddenAt(postId)).toBeNull();
    expect(await handles(viewer.id)).toContain(postId);
    expect(await resolution(reportId)).toEqual({ resolution: 'restored', moderator_email: MOD });
    expect((await env.DB.prepare('SELECT action FROM moderation_audit ORDER BY created_at, rowid').all()).results.map((r) => r.action)).toEqual(['hide', 'restore']);
    expect(await outbox()).toHaveLength(1);
  });

  it('restore of a post that is not hidden is already_resolved once the report is resolved', async () => {
    const { reportId } = await scene();
    await act(reportId, 'dismiss');
    const res = await act(reportId, 'restore');
    expect([res.status, await res.json()]).toEqual([409, { ok: false, code: 'already_resolved' }]);
  });

  it('dismiss changes nothing else, resolves as dismissed and queues the review mail', async () => {
    const { subject, postId, reportId, reporter } = await scene();
    const res = await act(reportId, 'dismiss');
    expect([res.status, await res.json()]).toEqual([200, { ok: true }]);
    expect(await hiddenAt(postId)).toBeNull();
    expect(await count('account_state')).toBe(0);
    expect((await env.DB.prepare('SELECT 1 AS x FROM "user" WHERE id = ?').bind(subject.id).first())).not.toBeNull();
    expect(await resolution(reportId)).toEqual({ resolution: 'dismissed', moderator_email: MOD });
    expect(await outbox()).toEqual([{ recipient_id: reporter.id, ref_id: reportId }]);
  });

  it('a system scraping report resolves with an audit row and no review mail', async () => {
    const subject = await person();
    await env.DB.prepare(`INSERT INTO reports (id, reported_user_id, reason, created_at) VALUES ('scr1', ?, 'scraping', ?)`).bind(subject.id, NOW.toISOString()).run();
    expect((await act('scr1', 'dismiss')).status).toBe(200);
    expect(await count('moderation_audit')).toBe(1);
    expect(await outbox()).toEqual([]);
  });

  it('hide on a report whose subject has no post answers no_post and changes nothing', async () => {
    const subject = await person();
    await env.DB.prepare(`INSERT INTO reports (id, reported_user_id, reason, created_at) VALUES ('scr2', ?, 'scraping', ?)`).bind(subject.id, NOW.toISOString()).run();
    const res = await act('scr2', 'hide');
    expect([res.status, await res.json()]).toEqual([409, { ok: false, code: 'no_post' }]);
    expect(await count('moderation_audit')).toBe(0);
  });
});

describe('tombstone hash', () => {
  it('equals a pinned HMAC-SHA256 vector for a fixed key and address (the scheme the ban lookup and report rows share)', async () => {
    expect(await tombstoneHash('fixed-test-key', 'banned@example.com')).toBe('93572294a1167bae0348f7c3d88eb49d33e04b31e90065d8bc0c8c5c82a56276');
    expect(await tombstoneHash('fixed-test-key', ' BANNED@Example.com ')).toBe('93572294a1167bae0348f7c3d88eb49d33e04b31e90065d8bc0c8c5c82a56276');
  });
});

describe('the audit trail and account deletion', () => {
  it('deleting an account replaces its user id, and its address where it moderated, with the keyed hash; other rows are untouched', async () => {
    const { subject, reportId } = await scene();
    const other = await scene();
    await act(reportId, 'dismiss');
    await act(other.reportId, 'dismiss');
    const email = subject.email.toLowerCase();
    await env.DB.batch([
      env.DB.prepare(`INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) VALUES ('own-mod', NULL, ?, 'dismiss', NULL, ?)`).bind(email, NOW.toISOString()),
      env.DB.prepare(`INSERT INTO reports (id, reason, created_at, resolved_at, resolution, moderator_email) VALUES ('by-mod', 'spam', ?1, ?1, 'dismissed', ?2)`).bind(NOW.toISOString(), email),
    ]);
    await deleteAccount(env.DB, subject.id, env.TOMBSTONE_HMAC_KEY, NOW);

    const hash = await tombstoneHash(env.TOMBSTONE_HMAC_KEY, subject.email);
    const rows = (await env.DB.prepare('SELECT id, report_id, moderator_email, target_user_id FROM moderation_audit').all<Record<string, string | null>>()).results;
    expect(JSON.stringify(rows)).not.toContain(subject.id);
    expect(JSON.stringify(rows).toLowerCase()).not.toContain(email);
    expect(rows.find((r) => r.report_id === reportId)).toMatchObject({ target_user_id: hash, moderator_email: MOD });
    expect(rows.find((r) => r.id === 'own-mod')).toMatchObject({ moderator_email: hash });
    expect(rows.find((r) => r.report_id === other.reportId)).toMatchObject({ target_user_id: other.subject.id });
    expect((await env.DB.prepare(`SELECT moderator_email FROM reports WHERE id = 'by-mod'`).first<{ moderator_email: string }>())!.moderator_email).toBe(hash);
  });
});

// WR-05: the hide belongs to the user and season, not to the row, so the owner cannot undo it by deleting and writing again.
describe('a hide survives delete and recreate', () => {
  const side = (cc: string, city: string) => ({ cc, geonameId: null, cityText: city, cityNorm: city.toLowerCase(), lat: null, lon: null, age: null, sign: null, listens: null, listensOther: null, joinedMonth: null, joinedYear: null, artists: null, artistsDisplay: null, genre: null, genreNorm: null, song: null, songNorm: null });
  const input = { own: side('PT', 'Lisbon'), twin: side('ES', 'Barcelona'), contacts: { shareEmail: true, instagram: null, discord: null, other: null }, playlist: null };
  const hiddenAt = async (userId: string) => (await env.DB.prepare('SELECT hidden_at FROM posts WHERE user_id = ?').bind(userId).first<{ hidden_at: string | null }>())?.hidden_at;
  const rewrite = async (userId: string) => {
    expect(await deletePost(env.DB, userId, NOW)).toBe(true);
    expect(await createOwnPost(env.DB, userId, input, NOW)).toMatchObject({ ok: true });
  };

  it('a post written again after a hide starts hidden, and its owner sees no way round it', async () => {
    const { subject, reportId } = await scene();
    await act(reportId, 'hide');
    await rewrite(subject.id);
    expect(await hiddenAt(subject.id)).toBe(NOW.toISOString());
    // the same again: the marker is not used up
    await rewrite(subject.id);
    expect(await hiddenAt(subject.id)).toBe(NOW.toISOString());
  });

  it('a restore lifts the marker, so a later recreate is visible; another user is never touched', async () => {
    const { subject, reportId } = await scene();
    const bystander = await person();
    await act(reportId, 'hide');
    await act(reportId, 'restore');
    await rewrite(subject.id);
    expect(await hiddenAt(subject.id)).toBeNull();
    expect(await createOwnPost(env.DB, bystander.id, input, NOW)).toMatchObject({ ok: true });
    expect(await hiddenAt(bystander.id)).toBeNull();
  });

  it('account deletion erases the marker', async () => {
    const { subject, reportId } = await scene();
    await act(reportId, 'hide');
    const markers = async () => (await env.DB.prepare('SELECT count(*) AS n FROM post_hidden WHERE user_id = ?').bind(subject.id).first<{ n: number }>())!.n;
    expect(await markers()).toBe(1);
    await deleteAccount(env.DB, subject.id, env.TOMBSTONE_HMAC_KEY, NOW);
    expect(await markers()).toBe(0);
  });
});
