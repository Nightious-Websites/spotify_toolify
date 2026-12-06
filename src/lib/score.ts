// Pure directional scoring (D-08). Erasable TypeScript only and no imports, so Node can run this file with type
// stripping (scripts/bench-score.mjs, 02-19). Weights: score = (agrees - differs) forward + (agrees - differs) reverse.

export type ScoreSide = {
  cc: string;
  geonameId: number | null;
  cityNorm: string;
  lat: number | null;
  lon: number | null;
  age: number | null;
  sign: string | null;
  listens: string | null;
  listensOther: string | null;
  joinedMonth: number | null;
  joinedYear: number | null;
  artists: string[] | null;
  genreNorm: string | null;
  songNorm: string | null;
};
export type Place = { geonameId: number | null; norm: string; lat: number | null; lon: number | null };
export type Status = 'agrees' | 'differs' | 'missing';
export const CLUE_KEYS = ['age', 'sign', 'listens', 'joined', 'artists', 'genre', 'song'] as const;
export type ClueKey = (typeof CLUE_KEYS)[number];
export type Clues = Record<ClueKey, Status>;
export type Scored = { tier: 0 | 1 | 2; score: number; forward: Clues; reverse: Clues; forwardCity: boolean; reverseCity: boolean };
export type Ranked = { tier: number; score: number; publishedAt: string; id: string };

const EARTH_KM = 6371.0088;
const rad = (d: number) => (d * Math.PI) / 180;

export function haversineKm(a: { lat: number; lon: number }, b: { lat: number; lon: number }): number {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Same id agrees; two GeoNames cities agree within the radius; free text agrees only with equal free text (a null id is free text). */
export function cityAgrees(a: Place, b: Place, radiusKm = 60): boolean {
  if (a.geonameId !== null && a.geonameId === b.geonameId) return true;
  if (a.geonameId === null || b.geonameId === null) return a.geonameId === null && b.geonameId === null && a.norm !== '' && a.norm === b.norm;
  if (a.lat === null || a.lon === null || b.lat === null || b.lon === null) return false;
  // 1e-6 km (1 mm) absorbs float error so a point exactly on the radius agrees (60.0 km agrees, 60.1 km does not).
  return haversineKm({ lat: a.lat, lon: a.lon }, { lat: b.lat, lon: b.lon }) <= radiusKm + 1e-6;
}

const norm = (s: string) => s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().split(/\s+/).filter(Boolean).join(' ');
const eq = (a: unknown, b: unknown): Status => (a == null || b == null ? 'missing' : a === b ? 'agrees' : 'differs');

/** Per-clue comparison of two sides; missing when either side did not give the clue. */
export function compareClues(s: ScoreSide, t: ScoreSide): Clues {
  const bothOther = s.listens === 'other' && t.listens === 'other';
  const sa = s.artists ?? [];
  const ta = t.artists ?? [];
  return {
    age: eq(s.age, t.age),
    sign: eq(s.sign, t.sign),
    listens: bothOther ? eq(s.listensOther && norm(s.listensOther), t.listensOther && norm(t.listensOther)) : eq(s.listens, t.listens),
    joined: s.joinedMonth == null || t.joinedMonth == null ? 'missing' : s.joinedMonth === t.joinedMonth && s.joinedYear === t.joinedYear ? 'agrees' : 'differs',
    artists: !sa.length || !ta.length ? 'missing' : sa.some((x) => ta.includes(x)) ? 'agrees' : 'differs',
    genre: eq(s.genreNorm, t.genreNorm),
    song: eq(s.songNorm, t.songNorm),
  };
}

const place = (s: ScoreSide): Place => ({ geonameId: s.geonameId, norm: s.cityNorm, lat: s.lat, lon: s.lon });
const net = (c: Clues) => CLUE_KEYS.reduce((n, k) => n + (c[k] === 'agrees' ? 1 : c[k] === 'differs' ? -1 : 0), 0);

/** Forward: the candidate's own side against the viewer's twin clues. Reverse: the viewer's own side against the candidate's twin clues. */
export function scoreCandidate(
  viewer: { own: ScoreSide; twin: ScoreSide },
  cand: { own: ScoreSide; twin: ScoreSide },
  radiusKm = 60,
): Scored {
  // A city only agrees inside the same country, so equal free text in two countries never counts.
  const forwardCity = cand.own.cc === viewer.twin.cc && cityAgrees(place(cand.own), place(viewer.twin), radiusKm);
  const reverseCity = viewer.own.cc === cand.twin.cc && cityAgrees(place(viewer.own), place(cand.twin), radiusKm);
  const forward = compareClues(cand.own, viewer.twin);
  const reverse = compareClues(viewer.own, cand.twin);
  return { tier: forwardCity && reverseCity ? 0 : forwardCity || reverseCity ? 1 : 2, score: net(forward) + net(reverse), forward, reverse, forwardCity, reverseCity };
}

/** Total order: tier, score descending, published_at descending, id ascending. */
export function compareRanked(a: Ranked, b: Ranked): number {
  return a.tier - b.tier || b.score - a.score || (a.publishedAt < b.publishedAt ? 1 : a.publishedAt > b.publishedAt ? -1 : 0) || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}
