import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { getFeed, getFinderState } from '../src/lib/dal/feed';
import { blockPair, createPost, createUser, truncate } from './helpers/seed';

const NOW = new Date();
const SENTINEL = 'ZQSENTINEL7781';
const HOUR = 3_600_000;
const newUser = () => createUser(env.DB, { email: `u${crypto.randomUUID()}@example.com` });

beforeEach(() => truncate(env.DB, ['post_contacts', 'posts', 'blocks', 'account_state']));

// The viewer: Barcelona (ES), twin Lisbon (PT). Candidate seeds use these places.
const BARCELONA = { cc: 'ES', geoname_id: 3128760, city_text: 'Barcelona', city_norm: 'barcelona', lat: 41.38879, lon: 2.15899 };
const LISBON = { cc: 'PT', geoname_id: 2267057, city_text: 'Lisbon', city_norm: 'lisbon', lat: 38.71667, lon: -9.13333 };
const MADRID = { cc: 'ES', geoname_id: 3117735, city_text: 'Madrid', city_norm: 'madrid', lat: 40.4165, lon: -3.70256 };
const PORTO = { cc: 'PT', geoname_id: 2735943, city_text: 'Porto', city_norm: 'porto', lat: 41.14961, lon: -8.61099 };
const place = (p: 'own' | 'twin', c: typeof LISBON) => Object.fromEntries(Object.entries(c).map(([k, v]) => [`${p}_${k}`, v]));

const viewerPost = async () => {
  const id = await newUser();
  await createPost(env.DB, id, { handle: 'Viewer', own_age: 28, twin_age: 30, twin_genre: 'Jazz', twin_genre_norm: 'jazz' });
  return id;
};
const cand = async (handle: string, own: typeof LISBON, twin: typeof LISBON, over: Record<string, unknown> = {}) =>
  createPost(env.DB, await newUser(), { handle, ...place('own', own), ...place('twin', twin), ...over });
const keys = { cursor: env.CURSOR_HMAC_KEY };

describe('getFinderState', () => {
  it('gate without a post, feed with a live one, expired once it lapsed', async () => {
    const u = await newUser();
    expect(await getFinderState(env.DB, u, NOW)).toBe('gate');
    await createPost(env.DB, u);
    expect(await getFinderState(env.DB, u, NOW)).toBe('feed');
    expect(await getFinderState(env.DB, u, new Date(NOW.getTime() + 61 * 24 * HOUR))).toBe('expired');
  });
});

describe('getFeed tracer', () => {
  it('ranks mutual, one-way and country-only and drops other season, blocked and expired posts', async () => {
    const viewer = await viewerPost();
    await cand('country', PORTO, MADRID);
    await cand('oneway', LISBON, MADRID);
    await cand('mutual-lo', LISBON, BARCELONA, { own_age: 41 });
    await cand('mutual-hi', LISBON, BARCELONA, { own_age: 30 });
    await cand('season', LISBON, BARCELONA, { season: '2025' });
    await cand('expired', LISBON, BARCELONA, { expires_at: new Date(NOW.getTime() - HOUR).toISOString() });
    await cand('elsewhere', { ...LISBON, cc: 'FR' }, { ...BARCELONA, cc: 'FR' });
    const blocked = await newUser();
    await createPost(env.DB, blocked, { handle: 'blocked', ...place('own', LISBON), ...place('twin', BARCELONA) });
    await blockPair(env.DB, viewer, blocked);

    const page = await getFeed(env.DB, viewer, {}, NOW, keys);
    expect(page.cards.map((c) => c.handle)).toEqual(['mutual-hi', 'mutual-lo', 'oneway', 'country']);
    expect(page.cards.map((c) => c.tier)).toEqual([0, 0, 1, 2]);
    expect(page.cards[0]).toMatchObject({ mutual: true, location: { city: 'Lisbon', cc: 'PT', agrees: true } });
    expect(page.cards[0]!.rows).toContainEqual({ key: 'age', status: 'agrees', value: '30' });
    expect(page.cards[3]!.location).toEqual({ city: 'Porto', cc: 'PT', agrees: false });
    expect(page).toMatchObject({ nextCursor: null, quota: 'ok' });
  });

  it('a conflicting value never leaves: the sentinel is absent and the row is differs with no value key', async () => {
    const viewer = await viewerPost();
    await cand('sentinel', LISBON, BARCELONA, { own_genre: SENTINEL, own_genre_norm: SENTINEL.toLowerCase(), twin_genre: SENTINEL, own_song: SENTINEL });
    const page = await getFeed(env.DB, viewer, {}, NOW, keys);
    expect(page.cards).toHaveLength(1);
    expect(JSON.stringify(page)).not.toContain(SENTINEL);
    const row = page.cards[0]!.rows.find((r) => r.key === 'genre');
    expect(row).toEqual({ key: 'genre', status: 'differs' });
    expect('value' in row!).toBe(false);
  });

  it('the page carries no total or count of candidates', async () => {
    const viewer = await viewerPost();
    await cand('one', LISBON, BARCELONA);
    const page = await getFeed(env.DB, viewer, {}, NOW, keys);
    expect(Object.keys(page).sort()).toEqual(['cards', 'nextCursor', 'quota']);
    expect(JSON.stringify(page)).not.toMatch(/"(total|matches|candidates)/i);
  });

  it('a viewer without a live post gets nothing', async () => {
    const u = await newUser();
    await cand('one', LISBON, BARCELONA);
    expect(await getFeed(env.DB, u, {}, NOW, keys)).toEqual({ cards: [], nextCursor: null, quota: 'ok' });
  });
});
