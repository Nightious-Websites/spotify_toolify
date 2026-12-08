import { CITY_RADIUS_KM, PAGE_SIZE, POOL_CAP } from '../../config/finder';
import { decodeCursor, encodeCursor, filterTag } from '../cursor';
import { toCard, type CardView, type Candidate, type DisplaySide } from '../disclose';
import { compareRanked, scoreCandidate, type ScoreSide } from '../score';
import { liveWhere, livePreviewWhere } from './live';
import { admitCards, admitFilter, flagRepeatOffender } from '../quota';
import { getOwnPost, type OwnerPost } from './posts';
import { reactionCounts } from './reactions';

// Scoring columns of a side, plus the display columns of the candidate's own side (names it may show when a clue agrees).
export const SCORE_COLS = ['cc', 'geoname_id', 'city_norm', 'lat', 'lon', 'age', 'sign', 'listens', 'listens_other', 'joined_month', 'joined_year', 'artists', 'genre_norm', 'song_norm'];
const OWN_DISPLAY_COLS = ['city_text', 'artists_display', 'genre', 'song'];
const POOL_COLS = ['p.id', 'p.handle', 'p.published_at', 'p.expires_at', 'p.playlist_id', ...SCORE_COLS.map((c) => `p.own_${c}`), ...OWN_DISPLAY_COLS.map((c) => `p.own_${c}`), ...SCORE_COLS.map((c) => `p.twin_${c}`)].join(', ');

const IN_CHUNK = 90; // plus the 3 live binds stays under D1's 100

type Row = Record<string, any>;
export const scoreSide = (r: Row, p: 'own' | 'twin'): ScoreSide => ({
  cc: r[`${p}_cc`], geonameId: r[`${p}_geoname_id`], cityNorm: r[`${p}_city_norm`], lat: r[`${p}_lat`], lon: r[`${p}_lon`],
  age: r[`${p}_age`], sign: r[`${p}_sign`], listens: r[`${p}_listens`], listensOther: r[`${p}_listens_other`],
  joinedMonth: r[`${p}_joined_month`], joinedYear: r[`${p}_joined_year`], artists: r[`${p}_artists`] ? JSON.parse(r[`${p}_artists`]) : null,
  genreNorm: r[`${p}_genre_norm`], songNorm: r[`${p}_song_norm`],
});
const candidate = (r: Row): Candidate => ({
  id: r.id, handle: r.handle, publishedAt: r.published_at, expiresAt: r.expires_at, playlistId: r.playlist_id,
  own: { ...scoreSide(r, 'own'), cityText: r.own_city_text, artistsDisplay: r.own_artists_display, genre: r.own_genre, song: r.own_song } satisfies DisplaySide,
  twin: scoreSide(r, 'twin'),
});

/** The one gate rule (D-09, IN-05): an unexpired post that is live or about to publish. Hidden, expired and missing posts do not pass. */
const mayBrowse = (p: OwnerPost | null): p is OwnerPost => !!p && !p.expired && (p.live || p.publishesInMinutes > 0);

/** 'gate' without a post, 'expired' once it lapsed, else 'feed' (a pending post counts; a moderator-hidden one does not). */
export async function getFinderState(db: D1Database, viewerId: string, now: Date): Promise<'gate' | 'expired' | 'feed'> {
  const p = await getOwnPost(db, viewerId, now);
  if (!p) return 'gate';
  if (p.expired) return 'expired';
  return mayBrowse(p) ? 'feed' : 'gate';
}

export type FeedOpts = { tier?: 'city' | 'country'; mutualOnly?: boolean; cursor?: string };
export type FeedPage = { cards: CardView[]; nextCursor: string | null; quota: 'ok' | 'cards' | 'filters'; filtersRemaining?: number };

/** One page of ranked, redacted cards. The page never carries a total, and `keys.cursor` is CURSOR_HMAC_KEY. */
export async function getFeed(db: D1Database, viewerId: string, opts: FeedOpts, now: Date, keys: { cursor: string }): Promise<FeedPage> {
  const own = await getOwnPost(db, viewerId, now);
  if (!mayBrowse(own)) return { cards: [], nextCursor: null, quota: 'ok' }; // a viewer without a live post never gets data, whoever calls

  // The signature also covers the viewer, so a cursor is only good for the session that was given it.
  const cursorKey = `${keys.cursor}:${viewerId}`;
  // It also covers the filter set and the issue time, so a cursor saved under one filter cannot page (or skip the filter charge) under another.
  const tag = filterTag(opts);
  const pos = opts.cursor ? await decodeCursor(opts.cursor, cursorKey, tag, now) : null;
  // A filter request that is not a continuation counts, so a junk cursor cannot dodge the cap.
  let filters: { filtersRemaining?: number } = {};
  if ((opts.tier || opts.mutualOnly) && !pos) {
    const f = await admitFilter(db, viewerId, now);
    if (!f.ok) return { cards: [], nextCursor: null, quota: 'filters', filtersRemaining: 0 };
    filters = { filtersRemaining: f.remaining };
  }

  const w = liveWhere('p', viewerId, now);
  const { results } = await db
    .prepare(`SELECT ${POOL_COLS} FROM posts p WHERE ${w.sql} AND (p.own_cc = ? OR p.twin_cc = ?) ORDER BY p.published_at DESC LIMIT ?`)
    .bind(...w.binds, own.twin.cc, own.own.cc, POOL_CAP)
    .all<Row>();
  const ranked = results
    .map((r) => {
      const c = candidate(r);
      const s = scoreCandidate(own, c, CITY_RADIUS_KM);
      return { c, s, tier: s.tier, score: s.score, publishedAt: c.publishedAt, id: c.id };
    })
    .filter((r) => (opts.tier === 'city' ? r.tier < 2 : opts.tier === 'country' ? r.tier === 2 : true) && (!opts.mutualOnly || r.tier === 0))
    .sort(compareRanked)
    .filter((r) => !pos || compareRanked(r, pos) > 0);

  const page = ranked.slice(0, PAGE_SIZE);
  const admitted = new Set(await admitCards(db, viewerId, page.map((r) => r.id), now));
  if (page.length && !admitted.size) {
    await flagRepeatOffender(db, viewerId, now);
    return { cards: [], nextCursor: null, quota: 'cards', ...filters };
  }
  const last = page.at(-1);
  // Counts join after scoring and ordering, so ranking never sees them (B-07).
  const cards = page.filter((r) => admitted.has(r.id)).map((r) => toCard(r.s, r.c, own.twin, now));
  const counts = await reactionCounts(db, viewerId, cards.map((c) => c.postId));
  for (const c of cards) c.reactions = counts.get(c.postId) ?? c.reactions;
  return {
    cards,
    nextCursor: ranked.length > PAGE_SIZE && last ? await encodeCursor({ tier: last.s.tier, score: last.score, publishedAt: last.publishedAt, id: last.id }, cursorKey, tag, now) : null,
    quota: 'ok',
    ...filters,
  };
}

/**
 * Evidence cards for specific live posts (inbox rows), keyed by post id. Not ranked, not paged and not counted against the daily card
 * quota: the viewer already chose to talk to these people. Empty unless the viewer has an unexpired, unhidden post of their own.
 */
export async function cardsByPostId(db: D1Database, viewerId: string, postIds: string[], now: Date): Promise<Map<string, CardView>> {
  const out = new Map<string, CardView>();
  const own = await getOwnPost(db, viewerId, now);
  if (!postIds.length || !mayBrowse(own)) return out;
  const w = livePreviewWhere('p', now);
  // D1 allows 100 bound parameters a statement and each chunk also carries the live binds, so a long inbox is read in chunks (WR-07).
  const statements = [];
  for (let i = 0; i < postIds.length; i += IN_CHUNK) {
    const ids = postIds.slice(i, i + IN_CHUNK);
    statements.push(db.prepare(`SELECT ${POOL_COLS} FROM posts p WHERE p.id IN (${ids.map(() => '?').join(',')}) AND ${w.sql}`).bind(...ids, ...w.binds));
  }
  for (const { results } of await db.batch<Row>(statements)) {
    for (const r of results) {
      const c = candidate(r);
      out.set(c.id, toCard(scoreCandidate(own, c, CITY_RADIUS_KM), c, own.twin, now));
    }
  }
  const counts = await reactionCounts(db, viewerId, [...out.keys()]);
  for (const [id, card] of out) card.reactions = counts.get(id) ?? card.reactions;
  return out;
}
