import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { EXPORTS_PER_DAY } from '../src/config/finder';
import { playlistUrl } from '../src/lib/playlist';
import type { Viewer } from '../src/lib/viewer';
import { handleExport } from '../src/pages/api/finder/export';
import { createPost, createUser, react, truncate } from './helpers/seed';

const NOW = new Date('2026-12-08T10:00:00Z');
const ORIGIN = 'https://toolify.services';
const PLAYLIST = 'abcdefghij0123456789AB';
const SENTINEL = 'zzDiffClueSentinelQx9'; // D-09: a differing clue value of someone else's post must never leave the server
const KEYS = ['exportedAt', 'account', 'post', 'connections', 'reactions', 'notifications', 'blocks', 'reportsFiled', 'dataRequests'];

beforeEach(() =>
  truncate(env.DB, [
    'reaction', 'notification', 'notification_prefs', 'email_outbox', 'rate_counter', 'connection_contacts', 'connections', 'reports', 'data_request', 'blocks',
    'card_view', 'post_contacts', 'posts', 'account_state', 'session', 'tombstone', 'moderation_audit',
  ]),
);

const newViewer = async (): Promise<Viewer> => {
  const email = `u${crypto.randomUUID()}@example.com`;
  return { id: await createUser(env.DB, { email }), email, ageConfirmedAt: NOW.toISOString() };
};
const exportAs = (viewer: Viewer | null, headers: Record<string, string> = {}, method = 'POST') =>
  handleExport(new Request(`${ORIGIN}/api/finder/export`, { method, headers }), { viewer, db: env.DB, now: () => NOW });
const run = (sql: string, ...args: unknown[]) => env.DB.prepare(sql).bind(...args).run();
const t = NOW.toISOString();

describe('export tracer', () => {
  it('answers a signed-in POST with a no-store JSON attachment named for the UTC day', async () => {
    const v = await newViewer();
    const res = await exportAs(v);
    expect(res.status).toBe(200);
    expect(res.headers.get('content-type')).toBe('application/json; charset=utf-8');
    expect(res.headers.get('content-disposition')).toBe('attachment; filename="toolify-data-2026-12-08.json"');
    expect(res.headers.get('cache-control')).toBe('no-store');
    expect(res.headers.get('x-content-type-options')).toBe('nosniff');
    expect(Object.keys(await res.json())).toEqual(KEYS);
  });

  it('answers 401 signed out', async () => {
    expect((await exportAs(null)).status).toBe(401);
  });

  it('exports every documented section for a fully seeded user, and nothing about anyone else', async () => {
    const v = await newViewer();
    const c = await newViewer(); // accepted counterpart
    const d = await newViewer(); // pending, blocked
    const vPost = await createPost(env.DB, v.id, { handle: 'Alder Fox 01', playlist_id: PLAYLIST, own_genre: 'jazz' }, { share_email: 1, instagram: 'viewer_ig' });
    // The counterpart's post carries the sentinel in a clue that differs from the viewer's.
    const cPost = await createPost(env.DB, c.id, { handle: 'Birch Owl 02', twin_genre: SENTINEL, own_song: SENTINEL, own_artists_display: SENTINEL });
    await run('INSERT INTO account_state (user_id, last_seen_day, locale) VALUES (?, ?, ?)', v.id, '2026-12-08', 'es');
    await run('INSERT INTO notification_prefs (user_id, digest_opt_in, consented_at, consent_version) VALUES (?, 1, ?, ?)', v.id, t, 'v1');
    const [lo, hi] = [v.id, c.id].sort() as [string, string];
    await run('INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, note, created_at, decided_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', 'conn1', lo, hi, v.id, c.id, 'accepted', 'hello', t, t);
    await run(`INSERT INTO connection_contacts (connection_id, side, kind, value) VALUES ('conn1', 'sender', 'instagram', 'viewer_ig'), ('conn1', 'recipient', 'instagram', 'counterpart_ig'), ('conn1', 'recipient', 'email', ?)`, c.email);
    const [lo2, hi2] = [v.id, d.id].sort() as [string, string];
    await run('INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', 'conn2', lo2, hi2, d.id, v.id, 'pending', null, t);
    await react(env.DB, cPost, v.id, 'heart', t);
    await run('INSERT INTO notification (id, user_id, kind, ref_id, created_at) VALUES (?, ?, ?, ?, ?)', 'n1', v.id, 'request', 'conn2', t);
    await run('INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (?, ?, ?)', v.id, d.id, t);
    await run('INSERT INTO reports (id, reporter_id, reported_user_id, post_id, reason, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', 'r1', v.id, c.id, cPost, 'spam', 'viewer filed this', t);
    await run('INSERT INTO reports (id, reporter_id, reported_user_id, post_id, reason, details, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)', 'r2', c.id, v.id, vPost, 'other', 'ABOUT-VIEWER-DETAILS', t);
    await run('INSERT INTO data_request (id, user_id, requested_at) VALUES (?, ?, ?)', 'dr1', v.id, t);
    await run('INSERT INTO session (id, expiresAt, token, createdAt, updatedAt, userId) VALUES (?, ?, ?, ?, ?, ?)', 's1', t, 'SESSION-SECRET', t, t, v.id);
    await run('INSERT INTO email_outbox (id, kind, to_role, recipient_id, dedupe_key, created_at) VALUES (?, ?, ?, ?, ?, ?)', 'o1', 'request', 'user', v.id, 'k1', t);
    await run('INSERT INTO tombstone (email_hmac, banned, created_at) VALUES (?, 0, ?)', 'TOMBHASH', t);
    await run('INSERT INTO card_view (viewer_id, day, post_id) VALUES (?, ?, ?)', v.id, '2026-12-08', cPost);
    await run('INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) VALUES (?, ?, ?, ?, ?, ?)', 'a1', 'r1', 'mod@example.com', 'hide', c.id, t);

    const text = await (await exportAs(v)).text();
    const doc = JSON.parse(text);
    expect(Object.keys(doc)).toEqual(KEYS);
    expect(doc.account).toMatchObject({ email: v.email, locale: 'es', matchUpdates: { optedIn: true, consentedAt: t, consentVersion: 'v1', optedOutAt: null } });
    expect(doc.account.createdAt).toBeTruthy();
    expect(doc.post).toMatchObject({ handle: 'Alder Fox 01', playlist: playlistUrl(PLAYLIST), contacts: { email: true, instagram: 'viewer_ig' } });
    expect(doc.post.own).toMatchObject({ cc: 'ES', genre: 'jazz' });
    expect(doc.post.twin).toMatchObject({ cc: 'PT' });
    expect(doc.connections).toEqual([
      { direction: 'sent', state: 'accepted', note: 'hello', createdAt: t, decidedAt: t, counterpartContacts: [{ kind: 'instagram', value: 'counterpart_ig' }] },
      { direction: 'received', state: 'pending', note: null, createdAt: t, decidedAt: null, counterpartContacts: [] },
    ]);
    expect(doc.reactions).toEqual([{ postHandle: 'Birch Owl 02', kind: 'heart', createdAt: t }]);
    expect(doc.notifications).toEqual([{ kind: 'request', createdAt: t, readAt: null }]);
    expect(doc.blocks).toEqual([{ createdAt: t }]);
    expect(doc.reportsFiled).toEqual([{ reason: 'spam', details: 'viewer filed this', createdAt: t }]);
    expect(doc.dataRequests).toEqual([{ requestedAt: t, fulfilledAt: null }]);

    const lower = text.toLowerCase();
    for (const banned of ['session', 'token', 'tombstone', 'email_hmac', 'outbox', 'rate_counter', 'card_view', 'moderation_audit', 'reporter', 'reported_user_id', 'tombhash', 'mod@example.com', 'about-viewer-details', c.id, c.email, d.id, d.email]) {
      expect(lower, banned).not.toContain(banned.toLowerCase());
    }
    expect(text).not.toContain(SENTINEL); // D-09
  });

  it('exports every key as null or empty arrays for a user with nothing', async () => {
    const v = await newViewer();
    const doc = await (await exportAs(v)).json<any>();
    expect(Object.keys(doc)).toEqual(KEYS);
    expect(doc.post).toBeNull();
    expect(doc.account).toMatchObject({ email: v.email, locale: null, matchUpdates: { optedIn: false, consentedAt: null, consentVersion: null, optedOutAt: null } });
    for (const k of ['connections', 'reactions', 'notifications', 'blocks', 'reportsFiled', 'dataRequests']) expect(doc[k]).toEqual([]);
  });

  it('is inclusive: the 3rd export of a UTC day succeeds and the 4th is refused', async () => {
    const v = await newViewer();
    for (let i = 1; i <= EXPORTS_PER_DAY; i++) expect((await exportAs(v)).status, `export ${i}`).toBe(200);
    const form = await exportAs(v, { accept: 'text/html' });
    expect(form.status).toBe(303);
    expect(form.headers.get('location')).toBe('/finder/settings?status=exportLimit#data-alert');
    const json = await exportAs(v, { accept: 'application/json' });
    expect(json.status).toBe(429);
    expect(await exportAs(await newViewer())).toHaveProperty('status', 200); // the cap is per viewer
  });

  it('303s a form post to exportFailed when the build throws', async () => {
    const v = await newViewer();
    const broken = { prepare: () => { throw new Error('boom'); }, batch: () => { throw new Error('boom'); } } as unknown as D1Database;
    const res = await handleExport(new Request(`${ORIGIN}/api/finder/export`, { method: 'POST', headers: { accept: 'text/html' } }), { viewer: v, db: broken, now: () => NOW });
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/finder/settings?status=exportFailed#data-alert');
  });
});
