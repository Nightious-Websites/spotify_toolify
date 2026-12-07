import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isModerator } from '../src/lib/admin';
import { createReport } from '../src/lib/dal/safety';
import { getFeed } from '../src/lib/dal/feed';
import { getPreview } from '../src/lib/dal/preview';
import { handleReportAction, type ReportActionDeps } from '../src/pages/api/admin/report-action';
import type { Viewer } from '../src/lib/viewer';
import { createPost, createUser, truncate } from './helpers/seed';

const NOW = new Date();
const ORIGIN = 'https://toolify.services';
const MOD = 'mod@example.com';
const LISBON = { own_cc: 'PT', own_geoname_id: 2267057, own_city_text: 'Lisbon', own_city_norm: 'lisbon', own_lat: 38.71667, own_lon: -9.13333 };
const BARCELONA = { twin_cc: 'ES', twin_geoname_id: 3128760, twin_city_text: 'Barcelona', twin_city_norm: 'barcelona', twin_lat: 41.38879, twin_lon: 2.15899 };

beforeEach(() =>
  truncate(env.DB, ['moderation_audit', 'reports', 'email_outbox', 'tombstone', 'session', 'post_contacts', 'posts', 'account_state', 'rate_counter']),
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
    expect(res.headers.get('location')).toBe('/admin/reports?status=done');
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
