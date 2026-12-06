import { env } from 'cloudflare:workers';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { ADJECTIVES, NOUNS, makeHandle } from '../src/config/handles';
import { handlePost, type PostDeps } from '../src/pages/api/finder/post';
import { getOwnPost } from '../src/lib/dal/posts';
import { auth } from '../src/lib/auth';
import { viewerFromSession, type Viewer } from '../src/lib/viewer';
import { createUser, insertCity, sessionCookieFor, siteverifyOk } from './helpers/seed';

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
