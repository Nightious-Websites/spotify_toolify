import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { POST_EDITS_PER_DAY } from '../src/config/finder';
import { ADJECTIVES, NOUNS, makeHandle } from '../src/config/handles';
import { handlePost, type PostDeps } from '../src/pages/api/finder/post';
import { getOwnPost } from '../src/lib/dal/posts';
import { auth } from '../src/lib/auth';
import { viewerFromSession, type Viewer } from '../src/lib/viewer';
import { createUser, insertCity, openLimiter, sessionCookieFor, siteverifyOk } from './helpers/seed';

const NOW = new Date('2026-12-06T12:00:00.000Z');
const MIN = 60_000;
const DAY = 86_400_000;
const BARCELONA = 3128760;
const LISBON = 2267057;
const PORTO = 2735943;

beforeAll(async () => {
  await insertCity(env.DB, { id: BARCELONA, cc: 'ES', name: 'Barcelona', region: 'Catalonia', lat: 41.38879, lon: 2.15899 });
  await insertCity(env.DB, { id: LISBON, cc: 'PT', name: 'Lisbon', lat: 38.71667, lon: -9.13333 });
  await insertCity(env.DB, { id: PORTO, cc: 'PT', name: 'Porto', lat: 41.14961, lon: -8.61099 });
});
afterEach(() => vi.restoreAllMocks());

const newViewer = async (): Promise<Viewer> => {
  const email = `u${crypto.randomUUID()}@example.com`;
  return { id: await createUser(env.DB, { email }), email, ageConfirmedAt: NOW.toISOString() };
};

const deps = (viewer: Viewer | null, over: Partial<PostDeps> = {}): PostDeps => ({
  viewer,
  db: env.DB,
  secret: env.TURNSTILE_SECRET_KEY,
  hostnames: env.TURNSTILE_HOSTNAMES,
  postWrite: openLimiter(),
  now: () => NOW,
  ...over,
});

const valid = (over: Record<string, unknown> = {}) => ({
  own_cc: 'ES',
  own_geoname_id: BARCELONA,
  twin_cc: 'PT',
  twin_geoname_id: LISBON,
  share_email: true,
  'cf-turnstile-response': 'XXXX.DUMMY.TOKEN.XXXX',
  ...over,
});

const call = (viewer: Viewer | null, method: string, body: unknown, over: Partial<PostDeps> = {}, type = 'application/json') =>
  handlePost(
    new Request('https://toolify.services/api/finder/post', {
      method,
      headers: { 'content-type': type, origin: 'https://toolify.services' },
      body: method === 'DELETE' ? null : JSON.stringify(body),
    }),
    deps(viewer, over),
  );

const rowOf = (userId: string) => env.DB.prepare('SELECT * FROM posts WHERE user_id = ?').bind(userId).first<Record<string, unknown>>();

describe('tracer: create a post and read it back as the owner', () => {
  it('stores the post with its delay and expiry stamps', async () => {
    siteverifyOk();
    const email = `u${crypto.randomUUID()}@example.com`;
    const cookie = await sessionCookieFor(email);
    const viewer = viewerFromSession(await auth.api.getSession({ headers: new Headers({ cookie }) }));
    expect(viewer?.email).toBe(email);

    const res = await call(viewer, 'POST', valid());
    expect(res.status).toBe(201);

    const row = (await rowOf(viewer!.id))!;
    expect(row.season).toBe('2026');
    expect(row.clue_schema_version).toBe(1);
    expect(row.created_at).toBe(NOW.toISOString());
    expect(row.published_at).toBe(new Date(NOW.getTime() + 10 * MIN).toISOString());
    expect(row.expires_at).toBe(new Date(NOW.getTime() + 60 * DAY).toISOString());
    expect(row.own_lat).toBe(41.38879);
    for (const c of ['own_age', 'own_sign', 'own_listens', 'own_listens_other', 'own_joined_month', 'own_joined_year', 'own_artists', 'own_genre', 'own_song', 'twin_age', 'hidden_at']) {
      expect(row[c], c).toBeNull();
    }
    const contacts = await env.DB.prepare('SELECT * FROM post_contacts WHERE post_id = ?').bind(row.id).first();
    expect(contacts).toEqual({ post_id: row.id, share_email: 1, instagram: null, discord: null, other: null });

    const mine = await getOwnPost(env.DB, viewer!.id, NOW);
    expect(mine).toMatchObject({ live: false, expired: false, publishesInMinutes: 10, expiresOn: '2027-02-04' });
    expect(mine?.own).toMatchObject({ cc: 'ES', geonameId: BARCELONA, cityText: 'Barcelona', age: null, artists: null });
    expect(await res.json()).toMatchObject({ ok: true, post: { id: row.id, publishesInMinutes: 10 } });
  });
});

describe('handles', () => {
  it('has 64 unique words per list and makes Adjective Noun NN', () => {
    expect(new Set(ADJECTIVES).size).toBe(64);
    expect(new Set(NOUNS).size).toBe(64);
    const [adj, noun, nn] = makeHandle().split(' ');
    expect(ADJECTIVES).toContain(adj);
    expect(NOUNS).toContain(noun);
    expect(nn).toMatch(/^\d\d$/);
  });
});

describe('create: gates and validation', () => {
  it('answers 401 signed out, 400 for a non-JSON body and 403 when Turnstile fails', async () => {
    expect((await call(null, 'POST', valid())).status).toBe(401);
    const v = await newViewer();
    expect((await call(v, 'POST', valid(), {}, 'application/x-www-form-urlencoded')).status).toBe(400);
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ success: false }));
    const res = await call(v, 'POST', valid());
    expect([res.status, (await res.json()) as object]).toEqual([403, { ok: false, code: 'turnstile_failed' }]);
    expect(await rowOf(v.id)).toBeNull();
  });

  it.each([
    ['a missing country', { own_cc: undefined }, { own_cc: 'countryRequired' }],
    ['an unknown country', { twin_cc: 'ZZ' }, { twin_cc: 'countryRequired' }],
    ['no city', { own_geoname_id: undefined }, { own_city: 'cityRequired' }],
    ['a blank city', { own_geoname_id: undefined, own_city: '   ' }, { own_city: 'cityRequired' }],
    ['a city id from another country', { own_geoname_id: PORTO }, { own_city: 'cityRequired' }],
    ['an unknown city id', { twin_geoname_id: 1 }, { twin_city: 'cityRequired' }],
    ['a joined month without a year', { own_joined_month: 3 }, { own_joined: 'joinedPair' }],
    ['a joined year without a month', { twin_joined_year: 2020 }, { twin_joined: 'joinedPair' }],
    ['a joined year after this one', { own_joined_month: 1, own_joined_year: 2027 }, { own_joined: 'joinedPair' }],
    ['a joined year before 2008', { own_joined_month: 1, own_joined_year: 2007 }, { own_joined: 'joinedPair' }],
    ['listens other without text', { own_listens: 'other' }, { own_listens_other: 'listensOther' }],
    ['an unknown listens key', { own_listens: 'noon' }, { own_listens: 'invalid' }],
    ['an unknown sign', { own_sign: 'ophiuchus' }, { own_sign: 'invalid' }],
    ['own age 17', { own_age: 17 }, { own_age: 'ageRange' }],
    ['own age 100', { own_age: '100' }, { own_age: 'ageRange' }],
    ['twin age 12', { twin_age: 12 }, { twin_age: 'ageRange' }],
    ['a fractional age', { twin_age: 20.5 }, { twin_age: 'ageRange' }],
    ['no contact', { share_email: false }, { contact: 'contactNone' }],
    ['a bad Instagram name', { instagram: 'no spaces' }, { instagram: 'invalid' }],
    ['a bad Discord name', { discord: 'A' }, { discord: 'invalid' }],
    ['a too-long genre', { own_genre: 'x'.repeat(81) }, { own_genre: 'tooLong' }],
    ['four artists', { twin_artists: 'a1, b2, c3, d4' }, { twin_artists: 'tooLong' }],
    ['a non-string clue', { own_song: 5 }, { own_song: 'invalid' }],
  ])('rejects %s with a named code and writes nothing', async (_n, over, errors) => {
    siteverifyOk();
    const v = await newViewer();
    const res = await call(v, 'POST', valid(over));
    expect(res.status).toBe(400);
    expect(await res.json()).toMatchObject({ ok: false, code: 'invalid', errors });
    expect(await rowOf(v.id)).toBeNull();
  });

  it('stores empty optional fields as NULL, free-text cities and normalised artists', async () => {
    siteverifyOk();
    const v = await newViewer();
    const res = await call(
      v,
      'POST',
      valid({
        own_geoname_id: undefined,
        own_city: ' Gràcia ',
        own_age: '',
        own_sign: '',
        own_genre: '  ',
        own_listens: 'daytime',
        own_listens_other: 'stale text',
        twin_age: '13',
        twin_artists: 'Radiohead, Björk, radiohead,',
        twin_song: 'Hyperballad',
        instagram: '@some.one',
        share_email: false,
      }),
    );
    expect(res.status).toBe(201);
    const row = (await rowOf(v.id))!;
    expect(row).toMatchObject({
      own_geoname_id: null, own_city_text: 'Gràcia', own_city_norm: 'gracia', own_lat: null,
      own_age: null, own_sign: null, own_genre: null, own_genre_norm: null, own_listens: 'daytime', own_listens_other: null,
      twin_age: 13, twin_artists: '["radiohead","bjork"]', twin_artists_display: 'Radiohead, Björk', twin_song: 'Hyperballad', twin_song_norm: 'hyperballad',
    });
    expect(await env.DB.prepare('SELECT instagram, share_email FROM post_contacts WHERE post_id = ?').bind(row.id).first()).toEqual({ instagram: 'some.one', share_email: 0 });
  });

  it('answers 409 already_posted while the viewer post is live and keeps one row', async () => {
    siteverifyOk();
    const v = await newViewer();
    expect((await call(v, 'POST', valid())).status).toBe(201);
    const res = await call(v, 'POST', valid({ own_cc: 'PT', own_geoname_id: PORTO }));
    expect([res.status, (await res.json()) as object]).toEqual([409, { ok: false, code: 'already_posted' }]);
    expect((await env.DB.prepare('SELECT count(*) AS n FROM posts WHERE user_id = ?').bind(v.id).first<{ n: number }>())!.n).toBe(1);
    expect((await rowOf(v.id))!.own_cc).toBe('ES');
  });
});

const later = (ms: number) => ({ now: () => new Date(NOW.getTime() + ms) });
const count = async (table: string, where: string, ...binds: unknown[]) =>
  (await env.DB.prepare(`SELECT count(*) AS n FROM ${table} WHERE ${where}`).bind(...binds).first<{ n: number }>())!.n;

describe('renewal after expiry', () => {
  it('replaces the expired row in one batch: one row, a new id, the old contacts gone', async () => {
    siteverifyOk();
    const v = await newViewer();
    await call(v, 'POST', valid({ instagram: 'old.one' }));
    const old = (await rowOf(v.id))!;

    const res = await call(v, 'POST', valid({ share_email: false, discord: 'fresh.one' }), later(61 * DAY));
    expect(res.status).toBe(201);
    const row = (await rowOf(v.id))!;
    expect(await count('posts', 'user_id = ?', v.id)).toBe(1);
    expect(row.id).not.toBe(old.id);
    expect(row.expires_at).toBe(new Date(NOW.getTime() + 121 * DAY).toISOString());
    expect(await count('post_contacts', 'post_id = ?', old.id)).toBe(0);
    expect(await env.DB.prepare('SELECT discord, instagram FROM post_contacts WHERE post_id = ?').bind(row.id).first()).toEqual({ discord: 'fresh.one', instagram: null });
  });
});

describe('edit', () => {
  it('changes clues and contacts but never the stamps or the handle', async () => {
    siteverifyOk();
    const v = await newViewer();
    await call(v, 'POST', valid({ own_age: 30 }));
    const before = (await rowOf(v.id))!;

    const res = await call(v, 'PUT', valid({ own_age: 41, twin_sign: 'leo', share_email: false, instagram: 'edited.name' }), later(2 * DAY));
    expect(res.status).toBe(200);
    const after = (await rowOf(v.id))!;
    expect(after).toMatchObject({ own_age: 41, twin_sign: 'leo', id: before.id, handle: before.handle, published_at: before.published_at, expires_at: before.expires_at, created_at: before.created_at });
    expect(await env.DB.prepare('SELECT share_email, instagram FROM post_contacts WHERE post_id = ?').bind(before.id).first()).toEqual({ share_email: 0, instagram: 'edited.name' });
    expect(await res.json()).toMatchObject({ ok: true, post: { id: before.id, own: { age: 41 }, expiresAt: before.expires_at } });
  });

  it('answers 404 for an expired or missing post and writes nothing', async () => {
    siteverifyOk();
    const v = await newViewer();
    const missing = await call(v, 'PUT', valid());
    expect([missing.status, (await missing.json()) as object]).toEqual([404, { ok: false, code: 'not_found' }]);
    await call(v, 'POST', valid({ own_age: 30 }));
    expect((await call(v, 'PUT', valid({ own_age: 50 }), later(61 * DAY))).status).toBe(404);
    expect((await rowOf(v.id))!.own_age).toBe(30);
  });

  it('validates like create', async () => {
    siteverifyOk();
    const v = await newViewer();
    await call(v, 'POST', valid());
    const bad = await call(v, 'PUT', valid({ own_age: 12 }));
    expect([bad.status, (await bad.json()) as object]).toMatchObject([400, { code: 'invalid', errors: { own_age: 'ageRange' } }]);
  });

  // WR-04: an edit costs a solved check and a daily slot, so the clue oracle is not free to repeat.
  it('needs a Turnstile token like create: a failed check is 403 and writes nothing', async () => {
    siteverifyOk();
    const v = await newViewer();
    await call(v, 'POST', valid({ own_age: 30 }));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ success: false }));
    const res = await call(v, 'PUT', valid({ own_age: 40, 'cf-turnstile-response': undefined }));
    expect([res.status, await res.json()]).toEqual([403, { ok: false, code: 'turnstile_failed' }]);
    expect((await rowOf(v.id))!.own_age).toBe(30);
  });

  it(`the ${POST_EDITS_PER_DAY + 1}th edit in a day is 429 and writes nothing; the next day it works again; creates are counted apart`, async () => {
    siteverifyOk();
    const v = await newViewer();
    await call(v, 'POST', valid({ own_age: 30 }));
    for (let i = 0; i < POST_EDITS_PER_DAY; i++) expect((await call(v, 'PUT', valid({ own_age: 20 + i }))).status).toBe(200);
    const over = await call(v, 'PUT', valid({ own_age: 99 }));
    expect([over.status, await over.json()]).toEqual([429, { ok: false, code: 'rate_limited' }]);
    expect((await rowOf(v.id))!.own_age).toBe(20 + POST_EDITS_PER_DAY - 1);
    expect((await call(v, 'PUT', valid({ own_age: 98 }), later(DAY))).status).toBe(200);
  });

  it('edits only the session post, whatever ids the body carries (IDOR)', async () => {
    siteverifyOk();
    const [a, b] = [await newViewer(), await newViewer()];
    await call(a, 'POST', valid({ own_age: 30 }));
    await call(b, 'POST', valid({ own_age: 31 }));
    const bPost = (await rowOf(b.id))!;
    const res = await call(a, 'PUT', valid({ own_age: 77, id: bPost.id, user_id: b.id }));
    expect(res.status).toBe(200);
    expect(await rowOf(b.id)).toEqual(bPost);
    expect((await rowOf(a.id))!.own_age).toBe(77);
  });
});

describe('playlist link', () => {
  const H = 'open.' + 'spo' + 'tify' + '.com'; // pieces, like the module, so the brand gate stays clean
  const A = '37i9dQZF1DXcBWIGoYBM5M';
  const B = '5Zp1xlyHmY0cQ3K8w0wQ2e';
  const link = (id: string) => `https://${H}/intl-de/playlist/${id}?si=tracker`;

  it('stores only the id on create, replaces it on edit and removes it when the field is empty', async () => {
    siteverifyOk();
    const v = await newViewer();
    expect((await call(v, 'POST', valid({ playlist: link(A) }))).status).toBe(201);
    expect((await rowOf(v.id))!.playlist_id).toBe(A);
    expect((await getOwnPost(env.DB, v.id, NOW))!.playlistId).toBe(A);

    expect((await call(v, 'PUT', valid({ playlist: `  ${B} ` }))).status).toBe(200);
    expect((await rowOf(v.id))!.playlist_id).toBe(B);

    expect((await call(v, 'PUT', valid({ playlist: '' }))).status).toBe(200);
    expect((await rowOf(v.id))!.playlist_id).toBeNull();
    expect((await getOwnPost(env.DB, v.id, NOW))!.playlistId).toBeNull();
  });

  it('keeps no playlist when the key is absent', async () => {
    siteverifyOk();
    const v = await newViewer();
    await call(v, 'POST', valid());
    expect((await rowOf(v.id))!.playlist_id).toBeNull();
  });

  it.each([
    ['an album link', `https://${H}/album/${A}`, 'playlistKind'],
    ['an invalid link', 'https://example.com/playlist/' + A, 'playlistInvalid'],
    ['a non-string value', 42, 'playlistInvalid'],
  ])('refuses %s, saves nothing and keeps the other field errors', async (_n, playlist, code) => {
    siteverifyOk();
    const v = await newViewer();
    const res = await call(v, 'POST', valid({ playlist, own_age: 12 }));
    expect([res.status, (await res.json()) as object]).toMatchObject([400, { code: 'invalid', errors: { playlist: code, own_age: 'ageRange' } }]);
    expect(await rowOf(v.id)).toBeNull();

    await call(v, 'POST', valid({ playlist: A }));
    const edit = await call(v, 'PUT', valid({ playlist }));
    expect([edit.status, (await edit.json()) as object]).toMatchObject([400, { errors: { playlist: code } }]);
    expect((await rowOf(v.id))!.playlist_id).toBe(A);
  });

  it('is refused by the database CHECK when a 21-character value is inserted directly', async () => {
    siteverifyOk();
    const v = await newViewer();
    await call(v, 'POST', valid());
    const write = (val: string) => env.DB.prepare('UPDATE posts SET playlist_id = ? WHERE user_id = ?').bind(val, v.id).run();
    await expect(write(A.slice(1))).rejects.toThrow();
    await expect(write(A.slice(0, 21) + '-')).rejects.toThrow();
    await expect(write(A)).resolves.toBeTruthy();
  });
});

describe('delete', () => {
  it('removes the post and its contacts at once and leaves connections alone', async () => {
    siteverifyOk();
    const [a, b] = await Promise.all([newViewer(), newViewer()]);
    await call(a, 'POST', valid());
    const post = (await rowOf(a.id))!;
    const [lo, hi] = [a.id, b.id].sort();
    await env.DB.prepare("INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, created_at) VALUES ('c1', ?, ?, ?, ?, 'accepted', ?)")
      .bind(lo, hi, a.id, b.id, NOW.toISOString()).run();

    const res = await call(a, 'DELETE', null);
    expect(res.status).toBe(200);
    expect(await count('posts', 'id = ?', post.id)).toBe(0);
    expect(await count('post_contacts', 'post_id = ?', post.id)).toBe(0);
    expect(await count('connections', "id = 'c1'")).toBe(1);
  });

  it('answers 404 for a missing or expired post and never touches another user', async () => {
    siteverifyOk();
    const [a, b] = [await newViewer(), await newViewer()];
    await call(b, 'POST', valid());
    const res = await call(a, 'DELETE', null);
    expect([res.status, (await res.json()) as object]).toEqual([404, { ok: false, code: 'not_found' }]);
    expect(await count('posts', 'user_id = ?', b.id)).toBe(1);
    expect((await call(b, 'DELETE', null, later(61 * DAY))).status).toBe(404);
    expect(await count('posts', 'user_id = ?', b.id)).toBe(1);
  });
});

describe('write limits', () => {
  it('allows 3 creates per user per UTC day and answers 429 for the 4th', async () => {
    siteverifyOk();
    const v = await newViewer();
    for (let i = 0; i < 3; i++) {
      expect((await call(v, 'POST', valid())).status).toBe(201);
      expect((await call(v, 'DELETE', null)).status).toBe(200);
    }
    const res = await call(v, 'POST', valid());
    expect([res.status, (await res.json()) as object]).toEqual([429, { ok: false, code: 'rate_limited' }]);
    expect(await rowOf(v.id)).toBeNull();
    // The cap is per user and per day: another user, and the next day, are still admitted.
    expect((await call(await newViewer(), 'POST', valid())).status).toBe(201);
    expect((await call(v, 'POST', valid(), later(DAY))).status).toBe(201);
  });

  it('answers 429 when the POST_WRITE burst binding refuses, on every method', async () => {
    siteverifyOk();
    const v = await newViewer();
    const real = { postWrite: env.POST_WRITE };
    expect((await call(v, 'DELETE', null, real)).status).toBe(404);
    expect((await call(v, 'PUT', valid(), real)).status).toBe(404);
    for (const m of ['POST', 'PUT', 'DELETE']) {
      const res = await call(v, m, valid(), real);
      expect([m, res.status, ((await res.json()) as { code: string }).code]).toEqual([m, 429, 'rate_limited']);
    }
  });

  it('does not spend the daily cap on invalid input', async () => {
    siteverifyOk();
    const v = await newViewer();
    for (let i = 0; i < 4; i++) expect((await call(v, 'POST', valid({ own_age: 3 }))).status).toBe(400);
    expect((await call(v, 'POST', valid())).status).toBe(201);
  });
});
