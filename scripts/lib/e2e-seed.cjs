'use strict';
// Seeds posts for rendered flows (02-10): users are created through the real sign-in fixture (`signIn: true`, which also returns a cookie)
// or by a plain insert, then every post and contact goes in with one `wrangler d1 execute --local --file` call on a temp SQL file.
// Not a flow file (it lives under scripts/lib/, so the runner does not load it).
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const root = path.join(__dirname, '..', '..');
const HOUR = 3_600_000;
const SEASON = '2026'; // src/config/finder.ts

const wrangler = (args) => {
  const r = spawnSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', ...args], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`wrangler d1 execute failed:\n${r.stdout}\n${r.stderr}`);
  return r.stdout;
};

// Test values only (never request input), so quoting is enough.
const q = (v) => (v == null ? 'NULL' : typeof v === 'number' ? String(v) : `'${String(v).replace(/'/g, "''")}'`);
const norm = (s) => (s == null ? null : s.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase().split(/\s+/).filter(Boolean).join(' '));

// One side of a post from short names: { cc, city, genre, song, age, sign, ... } -> own_/twin_ columns (city_norm, genre_norm, song_norm derived).
function side(prefix, s) {
  const cols = { cc: s.cc, city_text: s.city ?? null, city_norm: norm(s.city) ?? '', geoname_id: null };
  for (const k of ['age', 'sign', 'listens', 'listens_other', 'joined_month', 'joined_year', 'artists', 'artists_display', 'lat', 'lon']) if (s[k] !== undefined) cols[k] = s[k];
  if (s.genre != null) Object.assign(cols, { genre: s.genre, genre_norm: norm(s.genre) });
  if (s.song != null) Object.assign(cols, { song: s.song, song_norm: norm(s.song) });
  return Object.fromEntries(Object.entries(cols).map(([k, v]) => [`${prefix}_${k}`, v]));
}

/**
 * specs: [{ email, signIn?, handle, own: {cc, city, ...}, twin: {...}, post?: { published_at, expires_at, hidden_at, ... }, shareEmail?, instagram?, discord?, other? }]
 * Contacts default to instagram 'seeded' only; pass `instagram: null` to clear it.
 * Returns { [email]: { id, postId, cookie? } }. Posts are published an hour ago and expire in 30 days unless `post` says otherwise.
 */
async function seedPosts(t, specs) {
  const now = Date.now();
  const out = {};
  for (const s of specs) if (s.signIn) out[s.email] = { cookie: await t.signIn(s.email) };

  const signed = specs.filter((s) => s.signIn).map((s) => q(s.email));
  if (signed.length) {
    const json = wrangler([...t.persist, '--json', '--command', `SELECT id, email FROM "user" WHERE email IN (${signed.join(',')})`]);
    for (const r of JSON.parse(json.slice(json.indexOf('[')))[0].results) out[r.email].id = r.id;
  }

  const at = new Date(now).toISOString();
  const sql = [];
  specs.forEach((s, i) => {
    out[s.email] ??= {};
    const o = out[s.email];
    if (!o.id) {
      o.id = `seed-user-${now}-${i}`;
      sql.push(`INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) VALUES (${q(o.id)}, '', ${q(s.email)}, 1, ${q(at)}, ${q(at)}, ${q(at)});`);
    }
    o.postId = `seed-post-${now}-${i}`;
    const row = {
      id: o.postId,
      user_id: o.id,
      season: SEASON,
      clue_schema_version: 1,
      handle: s.handle,
      created_at: new Date(now - HOUR - 600_000).toISOString(),
      published_at: new Date(now - HOUR).toISOString(),
      expires_at: new Date(now + 30 * 24 * HOUR).toISOString(),
      ...side('own', s.own),
      ...side('twin', s.twin),
      ...s.post,
    };
    const cols = Object.keys(row);
    sql.push(`INSERT INTO posts (${cols.join(', ')}) VALUES (${cols.map((c) => q(row[c])).join(', ')});`);
    sql.push(`INSERT INTO post_contacts (post_id, share_email, instagram, discord, other) VALUES (${q(o.postId)}, ${s.shareEmail ? 1 : 0}, ${q(s.instagram === undefined ? 'seeded' : s.instagram)}, ${q(s.discord)}, ${q(s.other)});`);
  });

  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'finder-e2e-seed-')), 'seed.sql');
  fs.writeFileSync(file, sql.join('\n'));
  try {
    wrangler([...t.persist, '--file', file]);
  } finally {
    fs.rmSync(path.dirname(file), { recursive: true, force: true });
  }
  return out;
}

/** Runs SQL against the same local D1 (a quota fixture, for instance). */
const execSql = (t, sql) => wrangler([...t.persist, '--command', sql]);

module.exports = { seedPosts, execSql };

// CLI for scripts/smoke.sh (02-14): node scripts/lib/e2e-seed.cjs --base URL --log FILE --scenario sentinel
// Seeds against the default .wrangler/state (what a plain `wrangler dev` serves) and prints key=value lines.
const SENTINEL = 'ZQSENTINEL7781';

// A viewer with a live post; a candidate whose genre and song both conflict with the viewer's (so every byte the viewer is served must hide
// ZQSENTINEL7781); an accepted connection between two other users whose contacts also carry it; and a signed-in user with no post.
async function sentinelScenario(t) {
  const seeded = await seedPosts(t, [
    { email: 'smoke-viewer@example.com', signIn: true, handle: 'Quiet Heron 482', own: { cc: 'ES', city: 'Barcelona', genre: 'jazz', song: 'Viewer Own Song' }, twin: { cc: 'PT', city: 'Lisbon', genre: 'pop', song: 'Viewer Twin Song' } },
    { email: 'smoke-candidate@example.com', handle: 'Dusk Harp 404', own: { cc: 'PT', city: 'Lisbon', genre: SENTINEL, song: SENTINEL }, twin: { cc: 'ES', city: 'Barcelona', genre: SENTINEL, song: SENTINEL } },
    { email: 'smoke-pair-a@example.com', handle: 'Reed Wren 733', own: { cc: 'IE', city: 'Dublin' }, twin: { cc: 'NL', city: 'Amsterdam' } },
    { email: 'smoke-pair-b@example.com', handle: 'Cedar Finch 611', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' } },
  ]);
  const a = seeded['smoke-pair-a@example.com'].id;
  const b = seeded['smoke-pair-b@example.com'].id;
  const [lo, hi] = a < b ? [a, b] : [b, a];
  const at = new Date().toISOString();
  const id = `seed-conn-${Date.now()}`;
  execSql(t, [
    `INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, created_at, decided_at) VALUES (${q(id)}, ${q(lo)}, ${q(hi)}, ${q(a)}, ${q(b)}, 'accepted', ${q(at)}, ${q(at)});`,
    `INSERT INTO connection_contacts (connection_id, side, kind, value) VALUES (${q(id)}, 'sender', 'instagram', ${q(SENTINEL)}), (${q(id)}, 'recipient', 'other', ${q(SENTINEL)});`,
  ].join(' '));
  return {
    viewer_cookie: seeded['smoke-viewer@example.com'].cookie,
    other_cookie: await t.signIn('smoke-nopost@example.com'),
    sentinel_post_id: seeded['smoke-candidate@example.com'].postId,
  };
}

if (require.main === module) {
  const session = require('./finder-session.cjs');
  const arg = (name) => process.argv[process.argv.indexOf(`--${name}`) + 1];
  const base = arg('base');
  const logPath = arg('log');
  let n = 100; // client IPs distinct from the runner's, so the per-IP sign-in burst limiter never throttles
  const t = { persist: [], signIn: async (email) => (await session.signIn({ base, logPath, email, ip: `198.51.100.${++n}` })).cookie };
  if (arg('scenario') !== 'sentinel') {
    console.error('e2e-seed: --scenario sentinel is the only scenario');
    process.exit(2);
  }
  sentinelScenario(t).then(
    (out) => Object.entries(out).forEach(([k, v]) => console.log(`${k}=${v}`)),
    (e) => {
      console.error(`e2e-seed: ${e.message}`);
      process.exit(1);
    },
  );
}
