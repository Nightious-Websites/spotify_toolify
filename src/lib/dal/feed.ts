import { CITY_RADIUS_KM, PAGE_SIZE, POOL_CAP } from '../../config/finder';
import { toCard, type CardView, type Candidate, type DisplaySide } from '../disclose';
import { compareRanked, scoreCandidate, type ScoreSide } from '../score';
import { liveWhere } from './live';
import { getOwnPost } from './posts';

// Scoring columns of a side, plus the display columns of the candidate's own side (names it may show when a clue agrees).
const SCORE_COLS = ['cc', 'geoname_id', 'city_norm', 'lat', 'lon', 'age', 'sign', 'listens', 'listens_other', 'joined_month', 'joined_year', 'artists', 'genre_norm', 'song_norm'];
const OWN_DISPLAY_COLS = ['city_text', 'artists_display', 'genre', 'song'];
const POOL_COLS = ['p.id', 'p.handle', 'p.published_at', 'p.expires_at', ...SCORE_COLS.map((c) => `p.own_${c}`), ...OWN_DISPLAY_COLS.map((c) => `p.own_${c}`), ...SCORE_COLS.map((c) => `p.twin_${c}`)].join(', ');

type Row = Record<string, any>;
const scoreSide = (r: Row, p: 'own' | 'twin'): ScoreSide => ({
  cc: r[`${p}_cc`], geonameId: r[`${p}_geoname_id`], cityNorm: r[`${p}_city_norm`], lat: r[`${p}_lat`], lon: r[`${p}_lon`],
  age: r[`${p}_age`], sign: r[`${p}_sign`], listens: r[`${p}_listens`], listensOther: r[`${p}_listens_other`],
  joinedMonth: r[`${p}_joined_month`], joinedYear: r[`${p}_joined_year`], artists: r[`${p}_artists`] ? JSON.parse(r[`${p}_artists`]) : null,
  genreNorm: r[`${p}_genre_norm`], songNorm: r[`${p}_song_norm`],
});
const candidate = (r: Row): Candidate => ({
  id: r.id, handle: r.handle, publishedAt: r.published_at, expiresAt: r.expires_at,
  own: { ...scoreSide(r, 'own'), cityText: r.own_city_text, artistsDisplay: r.own_artists_display, genre: r.own_genre, song: r.own_song } satisfies DisplaySide,
  twin: scoreSide(r, 'twin'),
});

/** 'gate' without a post, 'expired' once it lapsed, else 'feed' (a pending post counts; a moderator-hidden one does not). */
export async function getFinderState(db: D1Database, viewerId: string, now: Date): Promise<'gate' | 'expired' | 'feed'> {
  const p = await getOwnPost(db, viewerId, now);
  if (!p) return 'gate';
  if (p.expired) return 'expired';
  return p.live || p.publishesInMinutes > 0 ? 'feed' : 'gate';
}

export type FeedPage = { cards: CardView[]; nextCursor: string | null; quota: 'ok' | 'cards' | 'filters' };

export async function getFeed(db: D1Database, viewerId: string, _opts: object, now: Date, _keys: { cursor: string }): Promise<FeedPage> {
  const own = await getOwnPost(db, viewerId, now);
  if (!own || own.expired) return { cards: [], nextCursor: null, quota: 'ok' }; // a viewer without a live post never gets data
  const w = liveWhere('p', viewerId, now);
  const { results } = await db
    .prepare(`SELECT ${POOL_COLS} FROM posts p WHERE ${w.sql} AND (p.own_cc = ? OR p.twin_cc = ?) ORDER BY p.published_at DESC LIMIT ?`)
    .bind(...w.binds, own.twin.cc, own.own.cc, POOL_CAP)
    .all<Row>();
  const ranked = results
    .map(candidate)
    .map((c) => ({ c, s: scoreCandidate(own, c, CITY_RADIUS_KM) }))
    .map(({ c, s }) => ({ c, s, tier: s.tier, score: s.score, publishedAt: c.publishedAt, id: c.id }))
    .sort(compareRanked);
  return { cards: ranked.slice(0, PAGE_SIZE).map((r) => toCard(r.s, r.c, own.twin, now)), nextCursor: null, quota: 'ok' };
}
