import { noReactions, type ReactionCounts } from './dal/reactions';
import { CLUE_KEYS, type ClueKey, type Scored, type ScoreSide, type Status } from './score';

// The only place a candidate becomes a card (D-09). A value is copied only for an agreeing clue; differing and
// missing rows have no `value` key at all, so a conflicting value can never reach a template, JSON or attribute.
export type DisplaySide = ScoreSide & { cityText: string | null; artistsDisplay: string | null; genre: string | null; song: string | null };
export type Candidate = { id: string; handle: string; publishedAt: string; expiresAt: string; playlistId: string | null; own: DisplaySide; twin: ScoreSide };
export type CardRow = { key: ClueKey; status: Status; value?: string };
export type CardView = {
  postId: string;
  handle: string;
  postedHoursAgo: number;
  expiresInDays: number;
  playlistId: string | null; // not a clue; set only here, for viewers who pass mayBrowse
  tier: 0 | 1 | 2;
  mutual: boolean;
  location: { city: string; cc: string; agrees: boolean; sameCountry: boolean }; // agrees: their own city is close to the viewer's twin city; sameCountry: they are in the viewer's twin country (a one-way card matched only in reverse can be in another country)
  rows: CardRow[]; // one per twin clue the viewer gave
  agreeCount: number;
  comparableCount: number; // rows.length
  reverse: { agrees: number; comparable: number; differs: number; missing: number }; // counts only: their twin clues against the viewer's own
  reactions: ReactionCounts; // anonymous counts and the viewer's own kind; toCard starts it empty and the feed reads fill it (never part of scoring)
};

const HOUR = 3_600_000;
const given = (s: ScoreSide, k: ClueKey) =>
  ({ age: s.age, sign: s.sign, listens: s.listens, joined: s.joinedMonth, artists: s.artists?.length ? 1 : null, genre: s.genreNorm, song: s.songNorm })[k] != null;

// Display text of an agreeing clue, from the candidate's own side. Artists show only the names both sides share.
function show(k: ClueKey, c: DisplaySide, viewerTwin: ScoreSide): string | null {
  switch (k) {
    case 'age': return String(c.age);
    case 'sign': return c.sign;
    case 'listens': return c.listens === 'other' ? c.listensOther : c.listens;
    case 'joined': return `${c.joinedYear}-${String(c.joinedMonth).padStart(2, '0')}`;
    case 'artists': {
      const names = c.artistsDisplay?.split(', ') ?? [];
      const shared = (c.artists ?? []).flatMap((a, i) => (viewerTwin.artists?.includes(a) ? [names[i] ?? a] : []));
      return shared.join(', ') || null;
    }
    case 'genre': return c.genre;
    case 'song': return c.song;
  }
}

export function toCard(scored: Scored, cand: Candidate, viewerTwin: ScoreSide, now: Date): CardView {
  const rows = CLUE_KEYS.filter((k) => given(viewerTwin, k)).map((k): CardRow => {
    const status = scored.forward[k];
    const value = status === 'agrees' ? show(k, cand.own, viewerTwin) : null;
    return value ? { key: k, status, value } : { key: k, status };
  });
  const rev = CLUE_KEYS.filter((k) => given(cand.twin, k)).map((k) => scored.reverse[k]);
  const agrees = rev.filter((s) => s === 'agrees').length;
  const differs = rev.filter((s) => s === 'differs').length;
  return {
    postId: cand.id,
    handle: cand.handle,
    postedHoursAgo: Math.max(0, Math.floor((now.getTime() - Date.parse(cand.publishedAt)) / HOUR)),
    expiresInDays: Math.max(0, Math.ceil((Date.parse(cand.expiresAt) - now.getTime()) / (24 * HOUR))),
    playlistId: cand.playlistId,
    tier: scored.tier,
    mutual: scored.tier === 0,
    location: { city: cand.own.cityText ?? '', cc: cand.own.cc, agrees: scored.forwardCity, sameCountry: cand.own.cc === viewerTwin.cc },
    rows,
    agreeCount: rows.filter((r) => r.status === 'agrees').length,
    comparableCount: rows.length,
    reverse: { agrees, comparable: agrees + differs, differs, missing: rev.length - agrees - differs },
    reactions: noReactions(),
  };
}
