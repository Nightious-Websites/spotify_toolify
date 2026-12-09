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

/** SQL for reactions: rows are [postId, userId, kind]. Run it with execSql. */
const reactSql = (rows) => rows.map(([post, user, kind]) => `INSERT INTO reaction (post_id, user_id, kind, created_at) VALUES (${q(post)}, ${q(user)}, ${q(kind)}, ${q(new Date().toISOString())});`).join(' ');

/** Runs SQL against the same local D1 (a quota fixture, for instance). */
const execSql = (t, sql) => wrangler([...t.persist, '--command', sql]);


// The smoke sentinel scenario (scripts/smoke.sh, 02-14).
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


// Every finder state in one database (02-14, used by the a11y sweep and the glass suite): a viewer with a post and a feed of a mutual, a
// one-way and a country-only card; an inbox with a pending incoming, a pending outgoing, an accepted, a declined and a gone (expired post) row;
// a signed-in user without a post; one with an expired post; a moderator with a pending report. Countries BE and AT are used by no other flow,
// so the feed order other flows assert is untouched. Returns the session cookies.
async function statesScenario(t) {
  const playlist = { playlist_id: '37i9dQZF1DXcBWIGoYBM5M' }; // 02.1-13: the viewer's own post (editor, saved) and the mutual card (feed) carry a playlist
  const em = (n) => `states-${n}@example.com`;
  const day = 86_400_000;
  const past = { published_at: new Date(Date.now() - 40 * day).toISOString(), expires_at: new Date(Date.now() - day).toISOString() };
  const person = (n, handle, own, twin, more) => ({ email: em(n), handle, own: { cc: 'AT', ...own }, twin: { cc: 'BE', ...twin }, ...more });
  const seeded = await seedPosts(t, [
    { email: em('viewer'), signIn: true, handle: 'Quiet Heron 482', own: { cc: 'BE', city: 'Brussels', genre: 'jazz' }, twin: { cc: 'AT', city: 'Vienna', genre: 'pop' }, shareEmail: true, instagram: 'viewer_insta', post: playlist },
    person('mutual', 'Amber Piano 101', { city: 'Vienna', genre: 'pop' }, { city: 'Brussels', genre: 'jazz' }, { post: playlist }),
    person('oneway', 'Blue Lute 202', { city: 'Vienna' }, { city: 'Antwerp' }),
    person('country', 'Coral Oboe 303', { city: 'Graz' }, { city: 'Antwerp' }),
    person('in-pending', 'Reed Wren 733', { city: 'Vienna' }, { city: 'Brussels' }),
    person('out-pending', 'Cedar Finch 611', { city: 'Linz' }, { city: 'Ghent' }),
    person('accepted', 'Wick Dove 318', { city: 'Vienna' }, { city: 'Brussels' }, { shareEmail: true, instagram: null, discord: 'wick#1234' }),
    person('declined', 'Pine Crow 214', { city: 'Salzburg' }, { city: 'Ghent' }),
    { ...person('expired', 'Moss Lark 512', { city: 'Vienna' }, { city: 'Brussels' }), signIn: true, post: past },
    // 02.1-15: a live post nobody reacted to, far from the viewer's countries (no card in the viewer's feed): the editor's empty reactions tile.
    { email: em('quiet'), signIn: true, handle: 'Ash Fiddle 606', own: { cc: 'HR', city: 'Zagreb' }, twin: { cc: 'SI', city: 'Ljubljana' } },
  ]);
  const id = (n) => seeded[em(n)].id;
  const post = (n) => seeded[em(n)].postId;
  const at = new Date().toISOString();
  let k = 0;
  const conn = (from, to, state, note, contacts = []) => {
    const [lo, hi] = id(from) < id(to) ? [id(from), id(to)] : [id(to), id(from)];
    const cid = `seed-conn-${Date.now()}-${k++}`;
    return [
      `INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, note, created_at, decided_at) VALUES (${q(cid)}, ${q(lo)}, ${q(hi)}, ${q(id(from))}, ${q(id(to))}, ${q(state)}, ${q(note)}, ${q(at)}, ${state === 'pending' ? 'NULL' : q(at)});`,
      ...contacts.map(([side, kind, value]) => `INSERT INTO connection_contacts (connection_id, side, kind, value) VALUES (${q(cid)}, ${q(side)}, ${q(kind)}, ${q(value)});`),
    ];
  };
  execSql(t, [
    ...conn('in-pending', 'viewer', 'pending', 'Hello from Vienna.'),
    ...conn('viewer', 'out-pending', 'pending', null),
    ...conn('accepted', 'viewer', 'accepted', 'Hi there.', [['sender', 'email', 'wick@example.com'], ['sender', 'discord', 'wick#1234'], ['recipient', 'email', em('viewer')], ['recipient', 'instagram', 'viewer_insta']]),
    ...conn('declined', 'viewer', 'declined', null),
    ...conn('expired', 'viewer', 'pending', 'You may have seen my post.'),
    // 02.1-15 reactions: the mutual card has counts (nobody pressed for the viewer), the one-way card carries the viewer's own heart (pressed), the
    // country-only card has none; the viewer's own post has two (the editor tile); the pending incoming sender's post has one (the read-only inbox pills).
    reactSql([
      [post('mutual'), id('oneway'), 'heart'], [post('mutual'), id('country'), 'heart'], [post('mutual'), id('accepted'), 'fire'],
      [post('oneway'), id('viewer'), 'heart'],
      [post('viewer'), id('mutual'), 'headphones'], [post('viewer'), id('oneway'), 'sparkles'],
      [post('in-pending'), id('country'), 'cheer'],
    ]),
  ].join(' '));

  const viewer = seeded[em('viewer')].cookie;
  const mod = await t.signIn('mod@example.com');
  // A pending report for the moderator page (reporter: the viewer; subject: the mutual card).
  const filed = await fetch(`${t.base}/api/finder/report`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: t.base, cookie: viewer },
    body: JSON.stringify({ postId: seeded[em('mutual')].postId, reason: 'spam', details: 'Seeded by the states scenario.' }),
  });
  if (filed.status !== 201) throw new Error(`report answered ${filed.status}`);
  return { viewer_cookie: viewer, nopost_cookie: await t.signIn(em('nopost')), expired_cookie: seeded[em('expired')].cookie, quiet_cookie: seeded[em('quiet')].cookie, mod_cookie: mod };
}


// The Updates states of the notification centre (02.1-16), one signed-in user per state: empty (none), unread (a request, an accepted, a match and a
// gone row), read (the same four, all read), one (a single unread accepted), paged (45 rows, so page 3 holds the retention caption) and long (a
// 60-character handle). `tag` keeps the emails and handles of two callers apart in one database. Own countries (CZ, PL) are used by no other flow.
async function updatesScenario(t, tag) {
  const em = (n) => `${tag}-upd-${n}@example.com`;
  const person = (n, handle) => ({ email: em(n), handle, own: { cc: 'CZ', city: 'Prague' }, twin: { cc: 'PL', city: 'Warsaw' } });
  const LONG = `Extraordinarilylongadjective Extraordinarilylongnoun ${tag}`.padEnd(60, '7').slice(0, 60); // one 60-character handle, unique per tag
  const seeded = await seedPosts(t, [
    ...['empty', 'unread', 'read', 'one', 'paged', 'long'].map((n) => ({ ...person(n, `Updates Viewer ${tag}-${n}`), signIn: true })),
    person('p1', `Quiet Heron ${tag} 482`),
    person('p2', `Calm Otter ${tag} 120`),
    person('p3', `Bright Finch ${tag} 305`),
    person('p4', `Amber Wren ${tag} 710`),
    person('p5', `Slate Plover ${tag} 826`),
    person('p6', `Mossy Teal ${tag} 934`),
    person('plong', LONG),
  ]);
  const id = (n) => seeded[em(n)].id;
  const now = Date.now();
  const iso = (hoursAgo) => new Date(now - hoursAgo * 3_600_000).toISOString();
  const row = (user, kind, ref, hoursAgo, read) => `INSERT INTO notification (id, user_id, kind, ref_id, created_at, read_at) VALUES (${q(`n-${tag}-${user}-${kind}-${ref}`)}, ${q(id(user))}, ${q(kind)}, ${q(ref)}, ${q(iso(hoursAgo))}, ${read ? q(iso(0)) : 'NULL'});`;
  const four = (user, read) => [row(user, 'request', id('p1'), 2, read), row(user, 'match', id('p3'), 5, read), row(user, 'accepted', id('p2'), 72, read), row(user, 'match', `gone-${tag}-user`, 216, read)];
  // 45 rows: the first 12 are live (six people, an accepted and a match row each, so the Updates badge is two digits: 12), the rest are gone rows.
  const live6 = ['p1', 'p2', 'p3', 'p4', 'p5', 'p6'];
  const paged = Array.from({ length: 45 }, (_, i) => (i < 12 ? row('paged', i < 6 ? 'accepted' : 'match', id(live6[i % 6]), i + 1, false) : row('paged', 'accepted', `gone-${tag}-${i}`, i + 1, false)));
  execSql(t, [...four('unread', false), ...four('read', true), row('one', 'accepted', id('p2'), 3, false), ...paged, row('long', 'accepted', id('plong'), 1, false)].join(' '));
  return Object.fromEntries(['empty', 'unread', 'read', 'one', 'paged', 'long'].map((n) => [n, seeded[em(n)].cookie]));
}

module.exports = { seedPosts, execSql, reactSql, statesScenario, updatesScenario };

// CLI (02-14): node scripts/lib/e2e-seed.cjs --base URL --log FILE --scenario sentinel|states [--persist-to DIR]
// Prints key=value lines; without --persist-to it seeds .wrangler/state, which a plain `wrangler dev` serves.
if (require.main === module) {
  const session = require('./finder-session.cjs');
  const arg = (name) => process.argv[process.argv.indexOf(`--${name}`) + 1];
  const base = arg('base');
  const logPath = arg('log');
  let n = 100; // client IPs distinct from the runner's, so the per-IP sign-in burst limiter never throttles
  const persist = process.argv.includes('--persist-to') ? ['--persist-to', arg('persist-to')] : [];
  const t = { base, persist, signIn: async (email) => (await session.signIn({ base, logPath, email, ip: `198.51.100.${++n}` })).cookie };
  const run = { sentinel: sentinelScenario, states: statesScenario }[arg('scenario')];
  if (!run) {
    console.error('e2e-seed: --scenario sentinel or states');
    process.exit(2);
  }
  run(t).then(
    (out) => Object.entries(out).forEach(([k, v]) => console.log(`${k}=${v}`)),
    (e) => {
      console.error(`e2e-seed: ${e.message}`);
      process.exit(1);
    },
  );
}
