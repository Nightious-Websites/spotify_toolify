// Scorer benchmark (02-19, D-08): 20,000 deterministic fixtures through the real score.ts, median of 20 runs.
// Needs Node type stripping (Node 22.18+); score.ts is erasable TypeScript with no imports.
// Ceiling 250 ms is generous for the 5,000-row production pool; workerd clocks are too coarse for a vitest assertion.
const [major, minor] = process.versions.node.split('.').map(Number);
if (major < 22 || (major === 22 && minor < 18)) {
  console.error(`BENCH FAIL: Node ${process.versions.node} cannot strip types; use Node 22.18 or newer.`);
  process.exit(2);
}
const { scoreCandidate, compareRanked } = await import('../src/lib/score.ts');

const N = 20000;
const RUNS = 20;
const CEILING_MS = 250;

let seed = 42;
const rnd = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
const pick = (xs) => xs[Math.floor(rnd() * xs.length)];

const CITIES = [
  [3128760, 'barcelona', 41.38879, 2.15899],
  [3129470, 'badalona', 41.45004, 2.24741],
  [3117735, 'madrid', 40.4165, -3.70256],
  [2267057, 'lisbon', 38.71667, -9.13333],
  [2988507, 'paris', 48.85341, 2.3488],
];
const ARTISTS = ['bjork', 'sade', 'radiohead', 'abba', 'queen', 'blur'];

const side = () => {
  const free = rnd() < 0.15;
  const [id, name, lat, lon] = pick(CITIES);
  const some = (v) => (rnd() < 0.7 ? v : null);
  return {
    cc: rnd() < 0.8 ? 'ES' : 'PT',
    geonameId: free ? null : id,
    cityNorm: free ? pick(['springfield', 'nowhere', name]) : name,
    lat: free ? null : lat + (rnd() - 0.5) * 0.2,
    lon: free ? null : lon + (rnd() - 0.5) * 0.2,
    age: some(20 + Math.floor(rnd() * 30)),
    sign: some(pick(['leo', 'virgo', 'aries'])),
    listens: some(pick(['playlists', 'albums', 'other'])),
    listensOther: some(pick(['radio', 'vinyl'])),
    joinedMonth: some(1 + Math.floor(rnd() * 12)),
    joinedYear: some(2015 + Math.floor(rnd() * 10)),
    artists: rnd() < 0.7 ? [pick(ARTISTS), pick(ARTISTS)] : null,
    genreNorm: some(pick(['jazz', 'pop', 'rock'])),
    songNorm: some(pick(['a', 'b', 'c'])),
  };
};

const viewer = { own: side(), twin: side() };
const pool = Array.from({ length: N }, (_, i) => ({
  id: `p${String(i).padStart(5, '0')}`,
  publishedAt: new Date(1.78e12 - Math.floor(rnd() * 1e8)).toISOString(),
  own: side(),
  twin: side(),
}));

const runOnce = () => {
  const t0 = performance.now();
  const ranked = pool.map((c) => {
    const s = scoreCandidate(viewer, c);
    return { tier: s.tier, score: s.score, publishedAt: c.publishedAt, id: c.id };
  });
  ranked.sort(compareRanked);
  return performance.now() - t0;
};

runOnce(); // warm-up, not counted
const times = Array.from({ length: RUNS }, runOnce).sort((a, b) => a - b);
const median = (times[RUNS / 2 - 1] + times[RUNS / 2]) / 2;
console.log(`scored and sorted ${N} fixtures x ${RUNS} runs: median ${median.toFixed(1)} ms (min ${times[0].toFixed(1)}, max ${times[RUNS - 1].toFixed(1)}, ceiling ${CEILING_MS})`);
if (median >= CEILING_MS) {
  console.error('BENCH FAIL: median over the ceiling');
  process.exit(1);
}
console.log('BENCH OK');
