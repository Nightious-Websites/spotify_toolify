import { env } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';
import { CARD_VIEWS_PER_DAY, FILTERS_PER_HOUR } from '../src/config/finder';
import { cardsByPostId, getFeed, getFinderState } from '../src/lib/dal/feed';
import { getPreview } from '../src/lib/dal/preview';
import { windowStart } from '../src/lib/limits';
import { blockPair, bulkPosts, clearBulk, createPost, createUser, react, truncate } from './helpers/seed';

const NOW = new Date();
const SENTINEL = 'ZQSENTINEL7781';
const HOUR = 3_600_000;
const newUser = () => createUser(env.DB, { email: `u${crypto.randomUUID()}@example.com` });

beforeEach(async () => {
  await truncate(env.DB, ['reaction', 'card_view', 'rate_counter', 'reports', 'post_contacts', 'posts', 'blocks', 'account_state']);
  await clearBulk(env.DB);
});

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

// IN-05: the gate holds in the DAL, so a caller that skips getFinderState cannot serve data to a hidden or lapsed viewer.
describe('the gate is enforced inside getFeed and cardsByPostId', () => {
  const theirs = async () => cand('mutual', LISBON, BARCELONA);

  it.each([
    ['live and hidden', {}],
    ['still pending and hidden', { published_at: new Date(NOW.getTime() + HOUR).toISOString() }],
  ])('a viewer whose own post is %s gets no cards and no state "feed"', async (_name, over) => {
    const viewer = await newUser();
    await createPost(env.DB, viewer, { handle: 'Viewer', hidden_at: NOW.toISOString(), ...over });
    const post = await theirs();
    expect(await getFeed(env.DB, viewer, {}, NOW, keys)).toEqual({ cards: [], nextCursor: null, quota: 'ok' });
    expect(await cardsByPostId(env.DB, viewer, [post], NOW)).toEqual(new Map());
    expect(await getFinderState(env.DB, viewer, NOW)).toBe('gate');
  });

  it('a viewer whose post is pending, not hidden, still passes; so does a live one', async () => {
    const pending = await newUser();
    await createPost(env.DB, pending, { handle: 'Pending', published_at: new Date(NOW.getTime() + HOUR).toISOString() });
    const post = await theirs();
    expect(await getFinderState(env.DB, pending, NOW)).toBe('feed');
    expect([...(await cardsByPostId(env.DB, pending, [post], NOW)).keys()]).toEqual([post]);
    expect((await getFeed(env.DB, await viewerPost(), {}, NOW, keys)).cards.length).toBeGreaterThan(0);
  });

  it('an expired viewer post gets nothing either', async () => {
    const viewer = await newUser();
    await createPost(env.DB, viewer, { handle: 'Old', expires_at: new Date(NOW.getTime() - HOUR).toISOString() });
    const post = await theirs();
    expect((await getFeed(env.DB, viewer, {}, NOW, keys)).cards).toEqual([]);
    expect(await cardsByPostId(env.DB, viewer, [post], NOW)).toEqual(new Map());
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
    expect(page.cards[3]!.location).toEqual({ city: 'Porto', cc: 'PT', agrees: false, sameCountry: true });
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

const DAY = 24 * HOUR;
const fourTiers = async () => {
  const viewer = await viewerPost();
  await cand('country', PORTO, MADRID);
  await cand('oneway', LISBON, MADRID);
  await cand('mutual', LISBON, BARCELONA);
  return viewer;
};
const handles = (p: { cards: { handle: string }[] }) => p.cards.map((c) => c.handle);

describe('paging', () => {
  it('45 candidates give pages of 20, 20 and 5 without duplicates', async () => {
    const viewer = await viewerPost();
    await bulkPosts(env.DB, 45, NOW);
    const seen: string[] = [];
    let cursor: string | undefined;
    const sizes: number[] = [];
    let last = null as string | null;
    for (let i = 0; i < 3; i++) {
      const page = await getFeed(env.DB, viewer, { cursor }, NOW, keys);
      sizes.push(page.cards.length);
      seen.push(...page.cards.map((c) => c.postId));
      last = page.nextCursor;
      cursor = page.nextCursor ?? undefined;
    }
    expect(sizes).toEqual([20, 20, 5]);
    expect(new Set(seen).size).toBe(45);
    expect(last).toBeNull();
  });

  it('a tampered, malformed or another viewer\'s cursor returns page 1', async () => {
    const viewer = await viewerPost();
    await bulkPosts(env.DB, 45, NOW);
    const first = await getFeed(env.DB, viewer, {}, NOW, keys);
    const next = first.nextCursor!;
    const other = await newUser();
    await createPost(env.DB, other, { handle: 'Other', ...place('own', BARCELONA), ...place('twin', LISBON) });
    const foreign = (await getFeed(env.DB, other, {}, NOW, keys)).nextCursor ?? (await getFeed(env.DB, other, {}, NOW, { cursor: 'x' })).nextCursor;
    for (const cursor of [next.slice(0, -2) + 'AA', 'junk', '', foreign ?? 'foreign']) {
      expect((await getFeed(env.DB, viewer, { cursor }, NOW, keys)).cards.map((c) => c.postId)).toEqual(first.cards.map((c) => c.postId));
    }
    const second = await getFeed(env.DB, viewer, { cursor: next }, NOW, keys);
    expect(second.cards[0]!.postId).not.toBe(first.cards[0]!.postId);
  });
});

describe('filters', () => {
  it('tier city keeps mutual and one-way, country keeps country only, mutual keeps mutual', async () => {
    const viewer = await fourTiers();
    expect(handles(await getFeed(env.DB, viewer, { tier: 'city' }, NOW, keys))).toEqual(['mutual', 'oneway']);
    expect(handles(await getFeed(env.DB, viewer, { tier: 'country' }, NOW, keys))).toEqual(['country']);
    expect(handles(await getFeed(env.DB, viewer, { mutualOnly: true }, NOW, keys))).toEqual(['mutual']);
  });

  it('the 61st filter query in an hour returns the filters quota and no cards; page one without filters is free', async () => {
    const viewer = await fourTiers();
    await env.DB.prepare('INSERT INTO rate_counter (key, window, n) VALUES (?, ?, ?)').bind(`filter:${viewer}`, windowStart(NOW, 'hour'), FILTERS_PER_HOUR - 1).run();
    const sixty = await getFeed(env.DB, viewer, { tier: 'city' }, NOW, keys);
    expect(sixty).toMatchObject({ quota: 'ok', filtersRemaining: 0 });
    expect(sixty.cards.length).toBeGreaterThan(0);
    expect(await getFeed(env.DB, viewer, { tier: 'city' }, NOW, keys)).toEqual({ cards: [], nextCursor: null, quota: 'filters', filtersRemaining: 0 });
    expect((await getFeed(env.DB, viewer, {}, NOW, keys)).quota).toBe('ok');
  });

  it('a junk cursor does not dodge the filter quota', async () => {
    const viewer = await fourTiers();
    await env.DB.prepare('INSERT INTO rate_counter (key, window, n) VALUES (?, ?, ?)').bind(`filter:${viewer}`, windowStart(NOW, 'hour'), FILTERS_PER_HOUR).run();
    expect((await getFeed(env.DB, viewer, { tier: 'city', cursor: 'junk' }, NOW, keys)).quota).toBe('filters');
  });

  it('paging within a filter (a valid cursor) does not count as a new filter query', async () => {
    const viewer = await viewerPost();
    await bulkPosts(env.DB, 45, NOW);
    const first = await getFeed(env.DB, viewer, { mutualOnly: true }, NOW, keys);
    await env.DB.prepare('UPDATE rate_counter SET n = ? WHERE key = ?').bind(FILTERS_PER_HOUR, `filter:${viewer}`).run();
    const second = await getFeed(env.DB, viewer, { mutualOnly: true, cursor: first.nextCursor! }, NOW, keys);
    expect(second.quota).toBe('ok');
    expect(second.cards).toHaveLength(20);
  });

  // WR-03: a cursor from an unfiltered page is not a pass for filtered queries, and it does not live forever.
  it('a valid cursor replayed under other filters is charged and refused once the filter quota is spent', async () => {
    const viewer = await viewerPost();
    await bulkPosts(env.DB, 45, NOW);
    const saved = (await getFeed(env.DB, viewer, {}, NOW, keys)).nextCursor!;
    expect(saved).toBeTruthy();
    await env.DB.prepare('INSERT INTO rate_counter (key, window, n) VALUES (?, ?, ?)').bind(`filter:${viewer}`, windowStart(NOW, 'hour'), FILTERS_PER_HOUR).run();
    for (const opts of [{ tier: 'city' as const }, { tier: 'country' as const }, { mutualOnly: true }]) {
      expect((await getFeed(env.DB, viewer, { ...opts, cursor: saved }, NOW, keys)).quota).toBe('filters');
    }
    expect((await getFeed(env.DB, viewer, { cursor: saved }, NOW, keys)).quota).toBe('ok'); // under its own filters it still pages
  });

  it('a cursor older than an hour is page 1 again, and a filtered one is charged', async () => {
    const viewer = await viewerPost();
    await bulkPosts(env.DB, 45, NOW);
    const first = await getFeed(env.DB, viewer, { mutualOnly: true }, NOW, keys);
    const later = new Date(NOW.getTime() + 61 * 60_000);
    const stale = await getFeed(env.DB, viewer, { mutualOnly: true, cursor: first.nextCursor! }, later, keys);
    expect(stale.cards.map((c) => c.postId)).toEqual(first.cards.map((c) => c.postId));
    expect(stale.filtersRemaining).toBe(FILTERS_PER_HOUR - 1); // a fresh page-1 filter query in the new hour
  });
});

describe('card quota', () => {
  // 400 candidates: the viewer's first page is bp0, bp1, bp10... and the pre-filled views are the 300 highest ids.
  const prefill = (viewer: string, now: Date, n = CARD_VIEWS_PER_DAY) =>
    env.DB.prepare('INSERT INTO card_view (viewer_id, day, post_id) SELECT ?1, ?2, id FROM posts WHERE user_id LIKE \'bulk%\' ORDER BY id DESC LIMIT ?3').bind(viewer, now.toISOString().slice(0, 10), n).run();

  it('after 300 distinct cards the next page is the quota state; a seen card does not count again', async () => {
    const viewer = await viewerPost();
    await bulkPosts(env.DB, 400, NOW);
    await prefill(viewer, NOW);
    expect(await getFeed(env.DB, viewer, {}, NOW, keys)).toEqual({ cards: [], nextCursor: null, quota: 'cards' });
    // the prefilled ids are the ones a page of the highest ids would show; they are already seen, so they still pass
    await env.DB.prepare('DELETE FROM card_view').run();
    const first = await getFeed(env.DB, viewer, {}, NOW, keys);
    expect(first.cards).toHaveLength(20);
    await env.DB.prepare('INSERT INTO card_view (viewer_id, day, post_id) SELECT ?1, ?2, id FROM posts WHERE user_id LIKE \'bulk%\' AND id NOT IN (SELECT post_id FROM card_view) ORDER BY id DESC LIMIT 280').bind(viewer, NOW.toISOString().slice(0, 10)).run();
    expect((await getFeed(env.DB, viewer, {}, NOW, keys)).cards).toHaveLength(20); // all seen: still admitted
    expect((await getFeed(env.DB, viewer, { cursor: first.nextCursor! }, NOW, keys)).quota).toBe('cards');
  });

  it('three quota days within seven flag the viewer once with an open scraping report', async () => {
    const viewer = await viewerPost();
    await bulkPosts(env.DB, 400, NOW);
    for (const d of [0, 1, 2, 3]) {
      const now = new Date(NOW.getTime() + d * DAY);
      await prefill(viewer, now);
      expect((await getFeed(env.DB, viewer, {}, now, keys)).quota).toBe('cards');
    }
    const r = await env.DB.prepare(`SELECT reason, reporter_id, resolved_at FROM reports WHERE reported_user_id = ?`).bind(viewer).all();
    expect(r.results).toEqual([{ reason: 'scraping', reporter_id: null, resolved_at: null }]);
  });
});

describe('playlist id on cards (B-06)', () => {
  const PL = 'ZQPLAYLIST7781ZQPLAYLI';

  it('reaches a browsing viewer in the feed and in cardsByPostId; null without a playlist', async () => {
    const viewer = await viewerPost();
    const withPl = await cand('with', LISBON, BARCELONA, { playlist_id: PL });
    await cand('without', LISBON, BARCELONA);
    const page = await getFeed(env.DB, viewer, {}, NOW, keys);
    expect(Object.fromEntries(page.cards.map((c) => [c.handle, c.playlistId]))).toEqual({ with: PL, without: null });
    expect((await cardsByPostId(env.DB, viewer, [withPl], NOW)).get(withPl)!.playlistId).toBe(PL);
  });

  it('never reaches a viewer without a live post or the signed-out preview', async () => {
    await cand('with', LISBON, BARCELONA, { playlist_id: PL });
    const gated = await newUser();
    expect(JSON.stringify(await getFeed(env.DB, gated, {}, NOW, keys))).not.toMatch(/playlist/i);
    expect(JSON.stringify(await cardsByPostId(env.DB, gated, [], NOW))).not.toContain(PL);
    const preview = JSON.stringify(await getPreview(env.DB, NOW));
    expect(preview).not.toContain(PL);
    expect(preview).not.toMatch(/playlist/i);
  });

  it('does not change scores, tiers or order', async () => {
    const viewer = await viewerPost();
    const a = await cand('a', LISBON, BARCELONA, { own_age: 30 });
    await cand('b', LISBON, MADRID);
    await cand('c', PORTO, MADRID);
    const strip = (p: Awaited<ReturnType<typeof getFeed>>) => p.cards.map(({ playlistId: _p, ...c }) => c);
    const before = strip(await getFeed(env.DB, viewer, {}, NOW, keys));
    await env.DB.prepare('UPDATE posts SET playlist_id = ? WHERE id = ?').bind(PL, a).run();
    expect(strip(await getFeed(env.DB, viewer, {}, NOW, keys))).toEqual(before);
  });
});

describe('reactions on cards', () => {
  const ZERO = { headphones: 0, heart: 0, fire: 0, sparkles: 0, cheer: 0 };

  it('a feed card and an inbox card carry five counts and mine, counting several reactors', async () => {
    const viewer = await viewerPost();
    const a = await cand('a', LISBON, BARCELONA, { own_age: 30 });
    const b = await cand('b', LISBON, MADRID);
    await react(env.DB, a, viewer, 'heart');
    await react(env.DB, a, await newUser(), 'heart');
    await react(env.DB, a, await newUser(), 'fire');
    await react(env.DB, b, await newUser(), 'cheer'); // someone else's: mine stays null

    const { cards } = await getFeed(env.DB, viewer, {}, NOW, keys);
    expect(cards.find((c) => c.postId === a)?.reactions).toEqual({ counts: { ...ZERO, heart: 2, fire: 1 }, mine: 'heart' });
    expect(cards.find((c) => c.postId === b)?.reactions).toEqual({ counts: { ...ZERO, cheer: 1 }, mine: null });

    const inbox = await cardsByPostId(env.DB, viewer, [a, b], NOW);
    expect(inbox.get(a)?.reactions).toEqual({ counts: { ...ZERO, heart: 2, fire: 1 }, mine: 'heart' });
    expect(inbox.get(b)?.reactions.mine).toBeNull();
  });

  it('a post nobody reacted to reads all zero, and the page holds no reactor identity', async () => {
    const viewer = await viewerPost();
    const a = await cand('a', LISBON, BARCELONA);
    const other = await newUser();
    await react(env.DB, a, other, 'sparkles');
    const { cards } = await getFeed(env.DB, viewer, {}, NOW, keys);
    expect(JSON.stringify(cards)).not.toContain(other);
    await cand('b', LISBON, MADRID);
    const again = await getFeed(env.DB, viewer, {}, NOW, keys);
    expect(again.cards.find((c) => c.handle === 'b')?.reactions).toEqual({ counts: ZERO, mine: null });
  });

  it('feed order and tiers are identical before and after reacting to the same posts', async () => {
    const viewer = await viewerPost();
    const a = await cand('a', LISBON, BARCELONA, { own_age: 30 });
    const b = await cand('b', LISBON, MADRID);
    const c = await cand('c', PORTO, MADRID);
    const order = async () => (await getFeed(env.DB, viewer, {}, NOW, keys)).cards.map((x) => [x.postId, x.tier, x.mutual]);
    const before = await order();
    for (const id of [c, b]) for (let i = 0; i < 3; i++) await react(env.DB, id, await newUser(), 'fire');
    await react(env.DB, a, viewer, 'heart');
    expect(await order()).toEqual(before);
  });

  it('the signed-out preview card has no reaction key', async () => {
    const owner = await newUser();
    const id = await createPost(env.DB, owner, { handle: 'Preview Owl' });
    await react(env.DB, id, await newUser(), 'heart');
    const cards = await getPreview(env.DB, NOW);
    expect(cards.length).toBeGreaterThan(0);
    expect(JSON.stringify(cards)).not.toMatch(/reaction/i);
  });
});

describe('getPreview', () => {
  it('0 posts gives none, 2 give 2, 10 give 3, each with only handle and postedHoursAgo', async () => {
    expect(await getPreview(env.DB, NOW)).toEqual([]);
    await bulkPosts(env.DB, 2, NOW);
    expect(await getPreview(env.DB, NOW)).toHaveLength(2);
    await clearBulk(env.DB);
    await bulkPosts(env.DB, 10, NOW);
    const cards = await getPreview(env.DB, NOW);
    expect(cards).toHaveLength(3);
    for (const c of cards) {
      expect(Object.keys(c).sort()).toEqual(['handle', 'postedHoursAgo']);
      expect(c.postedHoursAgo).toBe(1);
    }
  });

  it('shows only live posts', async () => {
    await createPost(env.DB, await newUser(), { handle: 'gone', expires_at: new Date(NOW.getTime() - HOUR).toISOString() });
    expect(await getPreview(env.DB, NOW)).toEqual([]);
  });
});
