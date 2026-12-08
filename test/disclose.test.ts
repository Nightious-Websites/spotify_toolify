import { describe, expect, it } from 'vitest';
import { toCard, type Candidate, type DisplaySide } from '../src/lib/disclose';
import { scoreCandidate } from '../src/lib/score';

const NOW = new Date('2026-12-06T12:00:00Z');
const SENTINEL = 'ZQSENTINEL7781';

const side = (over: Partial<DisplaySide> = {}): DisplaySide => ({
  cc: 'PT', geonameId: 2267057, cityNorm: 'lisbon', lat: 38.71667, lon: -9.13333, age: null, sign: null, listens: null, listensOther: null,
  joinedMonth: null, joinedYear: null, artists: null, genreNorm: null, songNorm: null, cityText: 'Lisbon', artistsDisplay: null, genre: null, song: null, ...over,
});
const viewer = (twin: Partial<DisplaySide>, own: Partial<DisplaySide> = {}) => ({ own: side({ cc: 'ES', geonameId: 3128760, cityNorm: 'barcelona', ...own }), twin: side(twin) });
const cand = (own: Partial<DisplaySide>, twin: Partial<DisplaySide> = {}): Candidate => ({
  id: 'p1', handle: 'Quiet Heron 482', publishedAt: '2026-12-06T09:30:00Z', expiresAt: '2027-01-30T09:30:00Z', playlistId: null, own: side(own), twin: side({ cc: 'ES', geonameId: 3128760, cityNorm: 'barcelona', ...twin }),
});
const card = (v: ReturnType<typeof viewer>, c: Candidate) => toCard(scoreCandidate(v, c), c, v.twin, NOW);

describe('toCard playlist', () => {
  const PL = 'ZQPLAYLIST7781ZQPLAYLI';
  it('copies the candidate playlist id to the card, or null without one', () => {
    const v = viewer({ age: 30 });
    expect(card(v, { ...cand({ age: 30 }), playlistId: PL }).playlistId).toBe(PL);
    expect(card(v, cand({ age: 30 })).playlistId).toBeNull();
  });

  it('is not a clue: rows, counts and tier are the same with and without a playlist', () => {
    const v = viewer({ age: 30, sign: 'leo' });
    const { playlistId: _drop, ...withPl } = card(v, { ...cand({ age: 30, sign: 'leo' }), playlistId: PL });
    const { playlistId: _none, ...without } = card(v, cand({ age: 30, sign: 'leo' }));
    expect(withPl).toEqual(without);
  });
});

describe('toCard reactions', () => {
  it('starts every card with five zero counts and no own kind; the feed fills it in', () => {
    const c = card(viewer({ age: 30 }), cand({ age: 30 }));
    expect(c.reactions?.mine).toBeNull();
    expect(c.reactions).toEqual({ counts: { headphones: 0, heart: 0, fire: 0, sparkles: 0, cheer: 0 }, mine: null });
  });
});

describe('toCard', () => {
  it('a differing clue has a status and no value key anywhere in the card', () => {
    const c = card(viewer({ genreNorm: 'jazz', genre: 'Jazz' }), cand({ genreNorm: SENTINEL.toLowerCase(), genre: SENTINEL }));
    expect(c.rows).toEqual([{ key: 'genre', status: 'differs' }]);
    expect('value' in c.rows[0]!).toBe(false);
    expect(JSON.stringify(c)).not.toContain(SENTINEL);
  });

  it('an agreeing clue carries the candidate display value; a missing one carries none', () => {
    const c = card(viewer({ age: 30, song: 'x', songNorm: 'x' }), cand({ age: 30, genre: SENTINEL }));
    expect(c.rows).toEqual([{ key: 'age', status: 'agrees', value: '30' }, { key: 'song', status: 'missing' }]);
    expect(c.agreeCount).toBe(1);
    expect(c.comparableCount).toBe(2);
  });

  it('shows a row only for twin clues the viewer gave', () => {
    const c = card(viewer({ sign: 'leo' }), cand({ sign: 'leo', age: 29 }));
    expect(c.rows.map((r) => r.key)).toEqual(['sign']);
  });

  it('artists show only the names both sides share', () => {
    const c = card(viewer({ artists: ['bjork', 'sade'] }), cand({ artists: ['bjork', SENTINEL.toLowerCase()], artistsDisplay: `Björk, ${SENTINEL}` }));
    expect(c.rows).toEqual([{ key: 'artists', status: 'agrees', value: 'Björk' }]);
    expect(JSON.stringify(c)).not.toContain(SENTINEL);
  });

  it('the reverse direction is counts only', () => {
    const v = viewer({}, { age: 30, sign: 'leo' });
    const c = card(v, cand({}, { age: 30, sign: 'virgo', genreNorm: SENTINEL.toLowerCase(), genre: SENTINEL }));
    expect(c.reverse).toEqual({ agrees: 1, comparable: 2, differs: 1, missing: 1 });
    expect(JSON.stringify(c)).not.toContain(SENTINEL);
  });

  it('location is the candidate city and country with the forward agreement; hours and days are rounded down and up', () => {
    const c = card(viewer({}), cand({ cityText: 'Lisbon' }));
    expect(c.location).toEqual({ city: 'Lisbon', cc: 'PT', agrees: true, sameCountry: true });
    expect(c.mutual).toBe(true);
    expect(c.postedHoursAgo).toBe(2);
    expect(c.expiresInDays).toBe(55);
  });

  it('a one-way card matched only in reverse says whether the country is the viewer\'s twin country (the label cannot read Country only for another country)', () => {
    const v = viewer({});
    const paris = { cc: 'FR', geonameId: 2988507, cityNorm: 'paris', lat: 48.85341, lon: 2.3488, cityText: 'Paris' };
    const abroad = card(v, cand(paris));
    expect(abroad.tier).toBe(1);
    expect(abroad.location).toEqual({ city: 'Paris', cc: 'FR', agrees: false, sameCountry: false });
    const porto = { geonameId: 2735943, cityNorm: 'porto', lat: 41.14961, lon: -8.61099, cityText: 'Porto' };
    const home = card(v, cand(porto));
    expect(home.tier).toBe(1);
    expect(home.location).toEqual({ city: 'Porto', cc: 'PT', agrees: false, sameCountry: true });
  });

  it('copies no other candidate field', () => {
    const c = card(viewer({ age: 30 }), cand({ age: 30 }));
    expect(Object.keys(c).sort()).toEqual(['agreeCount', 'comparableCount', 'expiresInDays', 'handle', 'location', 'mutual', 'playlistId', 'postId', 'postedHoursAgo', 'reactions', 'reverse', 'rows', 'tier']);
  });
});
