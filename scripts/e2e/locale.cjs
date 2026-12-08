'use strict';
// Pseudo-locale crawl (02.1-07; B-03, R-48 to R-50, QUAL-01). Renders finder routes in en-XA (Accept-Language en-XA, the server's draft switch on)
// at 320 and 390 wide. Every string in the deck arrives wrapped in ⟦ ⟧, so any run of plain English letters left outside the marks is a
// hard-coded literal. Also checks <html lang>, horizontal overflow and 48px targets, and proves the detector is live (a literal injected into
// the page must be reported). Runs after a11y (see finder-e2e.cjs); prints `LOCALE <route> <width> ok` per pass.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { seedPosts, execSql, reactSql, updatesScenario } = require('../lib/e2e-seed.cjs');
const { unsubToken } = require('../lib/unsub-token.cjs');

const root = path.join(__dirname, '..', '..');
const LOCALE = 'en-XA';
const SIZES = [{ width: 320, height: 800 }, { width: 390, height: 844 }];
// 02.1-11: the machine-drafted decks. They are real languages, so there is no literal detector; each crawls every route at 320, 390 and 1440.
const DRAFTS = ['es', 'pt-BR'];
const DRAFT_SIZES = [{ width: 320, height: 800 }, { width: 390, height: 844 }, { width: 1440, height: 900 }];

// Routes the crawl renders. `cookie` names a key of the seed below (none: signed out); `open` lists dialog ids to open one at a time and check;
// `has` is a selector (or a list) the page must hold (so a crawl never passes on an empty or wrong page).
const ROUTES = [
  { path: '/finder/sign-in', name: 'sign-in signed out', has: 'form[data-finder-form="sign-in"]' },
  { path: '/finder', name: 'signed-out preview, concealed cards', has: 'article.concealed' },
  { path: '/finder', name: 'gate, no post, concealed cards', cookie: 'nopost', has: 'article.concealed' },
  { path: '/finder', name: 'feed, evidence cards and filters', cookie: 'viewer', has: ['article.evidence.is-mutual a.playlist-link', 'form.filters', 'button.reaction[aria-pressed="true"]', 'button.reaction .count'], open: ['dlg-request', 'dlg-report', 'dlg-block'] },
  // 02.1-10: the inbox (one incoming and one outgoing pending request, one accepted connection, one declined; seeded below), the editor and settings.
  { path: '/finder/requests', name: 'requests, pending', cookie: 'viewer', has: ['[data-inbox] ol.rows article.evidence', 'form[data-decide]', '[data-inbox] ul.reactions > li.reaction'], open: ['dlg-report', 'dlg-block'] },
  { path: '/finder/requests?state=accepted', name: 'requests, accepted', cookie: 'viewer', has: '[data-inbox] .details dl', open: ['dlg-report'] },
  { path: '/finder/requests?state=declined', name: 'requests, declined', cookie: 'viewer', has: '[data-inbox] ol.rows .state' },
  // 02.1-16: the notification centre, unread rows with the button, and a 45-row list with the paging link.
  { path: '/finder/requests?state=updates', name: 'updates, unread', cookie: 'updUnread', has: ['[data-inbox] ol.updates > li.unread .new', '[data-inbox] ol.updates time[datetime]', 'form[action="/api/finder/updates-read"] button', 'nav[aria-label] .badge'] },
  { path: '/finder/requests?state=updates', name: 'updates, paged', cookie: 'updPaged', has: ['[data-inbox] ol.updates > li', 'a[rel="next"]'] },
  { path: '/finder/post', name: 'editor, new post', cookie: 'nopost', has: ['form[data-finder-form="post"][data-mode="create"]', '#post-playlist-panel'] },
  { path: '/finder/post', name: 'editor, edit a saved post', cookie: 'viewer', has: ['form[data-finder-form="post"][data-mode="edit"]', '#post-playlist-panel input[name="playlist"]', '.own-reactions ul.reactions > li'] },
  // 02.1-19: the language, match updates (off with the English consent line, on with the date) and export panels, and the two failure states.
  { path: '/finder/settings', name: 'settings', cookie: 'viewer', has: ['form[data-signout]', 'form.lang-form select[name="locale"]', 'form[action="/api/finder/match-updates"] .btn-primary', 'p.consent[lang="en"]', 'form[action="/api/finder/export"] .btn-primary'], open: ['dlg-delete-account'] },
  { path: '/finder/settings', name: 'settings, match updates on', cookie: 'matchOn', has: ['form[action="/api/finder/match-updates"] .btn-outline', '.state .caption:not(.state-label)'] },
  { path: '/finder/settings?status=exportLimit', name: 'settings, export limit', cookie: 'viewer', has: '[data-finder-status]:not(:empty)' },
  { path: '/finder/settings?status=rateLimited', name: 'settings, match updates alert', cookie: 'viewer', has: '[data-alert="match"]:not(:empty)' },
  // 02.1-18: the signed-out unsubscribe page, which takes its language from Accept-Language (a GET only verifies the token's signature).
  { path: `/finder/unsubscribe?t=${encodeURIComponent(unsubToken('locale-unsub'))}`, name: 'unsubscribe, confirm', has: 'form[data-unsub] button' },
  { path: '/finder/unsubscribe?done=1', name: 'unsubscribe, done', has: 'h1[data-focus]' },
];

// A viewer whose feed holds a mutual card with agreeing clues (so the star sign, listening time and joined month render as values), a one-way card
// and a country-only card, plus a signed-in user with no post. Own countries (DK, NO) are used by no other flow.
const clues = { age: 30, sign: 'aries', listens: 'late_night', joined_month: 5, joined_year: 2019 };
// 02.1-13: the viewer's own post and the mutual card carry a playlist, so the playlist panel (saved) and the card row render in every locale.
const playlist = { playlist_id: '37i9dQZF1DXcBWIGoYBM5M' };
const SEED = [
  { email: 'locale-viewer@example.com', signIn: true, handle: 'Violet Lark 931', own: { cc: 'DK', city: 'Copenhagen', genre: 'jazz', ...clues }, twin: { cc: 'NO', city: 'Oslo', genre: 'pop', ...clues }, post: playlist },
  { email: 'locale-mutual@example.com', handle: 'Slate Heron 872', own: { cc: 'NO', city: 'Oslo', genre: 'pop', ...clues }, twin: { cc: 'DK', city: 'Copenhagen', genre: 'jazz', ...clues }, post: playlist },
  { email: 'locale-oneway@example.com', handle: 'Coral Swift 643', own: { cc: 'NO', city: 'Oslo' }, twin: { cc: 'DK', city: 'Aarhus' } },
  { email: 'locale-country@example.com', handle: 'Amber Wren 517', own: { cc: 'NO', city: 'Bergen' }, twin: { cc: 'DK', city: 'Aarhus' } },
  { email: 'locale-declined@example.com', handle: 'Fern Pike 204', own: { cc: 'NO', city: 'Oslo' }, twin: { cc: 'DK', city: 'Copenhagen' } },
];

// Connections for the inbox, written after the seed: the viewer is asked by the mutual user (incoming, with a note) and asks the one-way user
// (outgoing); the country-only user has accepted the viewer (the contact block); the fifth declined. Their note and contact values are user text.
const NOTE = 'Hello from Bergen, long time listener';
const CONTACTS = { instagram: 'locale_insta', discord: 'locale#1234', other: 'locale on signal' };
const inboxSql = (seeded) => {
  const v = seeded['locale-viewer@example.com'].id;
  const at = new Date().toISOString();
  const rows = [];
  const conn = (email, i, from, state, note) => {
    const o = seeded[email].id;
    const [lo, hi] = v < o ? [v, o] : [o, v];
    const [s, r] = from === 'them' ? [o, v] : [v, o];
    rows.push(`INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, note, created_at, decided_at) VALUES ('locale-conn-${i}', '${lo}', '${hi}', '${s}', '${r}', '${state}', ${note ? `'${note}'` : 'NULL'}, '${at}', ${state === 'pending' ? 'NULL' : `'${at}'`});`);
  };
  conn('locale-mutual@example.com', 1, 'them', 'pending', NOTE);
  conn('locale-oneway@example.com', 2, 'me', 'pending', NOTE);
  conn('locale-country@example.com', 3, 'me', 'accepted', null);
  conn('locale-declined@example.com', 4, 'them', 'declined', null);
  for (const [kind, value] of Object.entries(CONTACTS)) for (const side of ['sender', 'recipient']) rows.push(`INSERT INTO connection_contacts (connection_id, side, kind, value) VALUES ('locale-conn-3', '${side}', '${kind}', '${value}');`);
  return rows.join(' ');
};

// What may legitimately appear outside ⟦ ⟧: words of the public handles, the brand name and domain, Intl's English month, weekday and region
// names (generated here, in Node), and whatever user text the route's seed holds (a city, a genre). Numerals have no letters, so they pass.
const wordsOf = (s) => s.match(/[A-Za-z]{2,}/g) ?? [];
function allowlist(extra = []) {
  const set = new Set();
  const add = (s) => wordsOf(String(s)).forEach((w) => set.add(w.toLowerCase()));
  add(fs.readFileSync(path.join(root, 'src/config/handles.ts'), 'utf8').match(/'[A-Za-z]+'/g).join(' '));
  const site = fs.readFileSync(path.join(root, 'src/config/site.ts'), 'utf8');
  for (const m of site.matchAll(/^const (?:name|domain) = '([^']+)'/gm)) add(m[1]);
  for (const style of ['long', 'short']) {
    for (let m = 0; m < 12; m++) add(new Intl.DateTimeFormat('en', { month: style, timeZone: 'UTC' }).format(Date.UTC(2026, m, 1)));
    for (let d = 1; d <= 7; d++) add(new Intl.DateTimeFormat('en', { weekday: style, timeZone: 'UTC' }).format(Date.UTC(2026, 0, d)));
  }
  const regions = new Intl.DisplayNames('en', { type: 'region' });
  for (let a = 65; a <= 90; a++) for (let b = 65; b <= 90; b++) {
    const code = String.fromCharCode(a, b);
    try { const n = regions.of(code); if (n && n !== code) add(n); } catch { /* not a region code */ }
  }
  // The server runs in workerd, whose ICU names a few regions differently from Node's (the editor's country list renders them).
  ['Falkland Islands (Islas Malvinas)', 'Palestine'].forEach(add);
  extra.forEach(add);
  return [...set];
}

// In the page: every rendered text run and every aria-label, title, placeholder and alt value that still holds two or more English letters once
// the ⟦ ⟧ spans are gone, skipping script, style, template, noscript and anything under [lang="en"] (the header, footer and frozen English).
// Hidden steps and closed dialogs are checked too: their text is in the DOM and appears the moment a script reveals it.
function literals(allow) {
  const ok = new Set(allow);
  const out = [];
  // Innermost span first, repeatedly: a deck function given an already-bracketed argument (a handle fallback) wraps it again.
  const strip = (s) => {
    for (let p = ''; p !== s; ) { p = s; s = s.replace(/⟦[^⟦⟧]*⟧/g, ' '); }
    return s;
  };
  const test = (s, where) => {
    for (const w of strip(s).match(/[A-Za-z]{2,}/g) ?? []) if (!ok.has(w.toLowerCase())) out.push(`${where}: "${w}" in "${s.trim().slice(0, 50)}"`);
  };
  const skip = (e) => e.closest('script, style, template, noscript, [lang="en"]');
  const name = (e) => `${e.tagName.toLowerCase()}${e.className && typeof e.className === 'string' ? `.${e.className.split(' ')[0]}` : ''}`;
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    if (n.parentElement && !skip(n.parentElement)) test(n.nodeValue, name(n.parentElement));
  }
  for (const e of document.body.querySelectorAll('[aria-label], [title], [placeholder], [alt]')) {
    if (skip(e)) continue;
    for (const a of ['aria-label', 'title', 'placeholder', 'alt']) if (e.hasAttribute(a)) test(e.getAttribute(a), `${name(e)}[${a}]`);
  }
  if (!document.documentElement.matches('[lang="en"]')) test(document.title, 'title');
  return out;
}

// Targets under 48x48 that are not exempt: the same rule as a11y.cjs (kept as a copy, because that gate file is untouched and exports no helper).
const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';
function undersized(selector) {
  const out = [];
  for (const e of [...document.querySelectorAll(selector)].filter((x) => !x.disabled && x.checkVisibility({ visibilityProperty: true }))) {
    if (e.classList.contains('skip-link')) continue;
    const wrapped = /^(checkbox|radio)$/.test(e.type) ? e.labels?.[0] ?? e.closest('label') : null;
    const r = (wrapped ?? e).getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.width >= 47.5 && r.height >= 47.5) continue;
    const inlineLink = e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.parentElement.textContent.trim().length > e.textContent.trim().length;
    if (inlineLink) continue;
    out.push(`${e.tagName.toLowerCase()}${e.className ? `.${String(e.className).split(' ')[0]}` : ''} "${(e.textContent || e.getAttribute('aria-label') || e.name || '').trim().slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return out;
}

// `sideways` is the page scrolling; `clipped` is text or a control poking past the viewport edge (the root clips overflow, so the first alone misses it).
function overflow() {
  document.getAnimations().forEach((x) => x.cancel()); // a scroll-driven reveal holds an entry transform on text below the fold (as a11y.cjs)
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    // 02.1-19 backstop: a button, label, select or panel whose content is wider than its own box is text clipped inside it.
    spilled: [...document.querySelectorAll('main button, main label, main select, main .panel')].filter((e) => e.checkVisibility() && !e.closest('dialog') && e.scrollWidth > e.clientWidth + 1).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 20)}" ${e.scrollWidth}>${e.clientWidth}`),
    clipped: [...document.querySelectorAll('main h1, main h2, main h3, main p, main dt, main dd, main a[href], main button, main input, main select, main textarea, main summary, main label, main .panel')]
      .filter((e) => e.checkVisibility() && !e.closest('.sr-only, dialog') && e.getBoundingClientRect().width > 0)
      .filter((e) => e.getBoundingClientRect().left < -1 || e.getBoundingClientRect().right > innerWidth + 1)
      .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 20)}" ${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)} of ${innerWidth}`),
  };
}

// Opens one dialog, runs the same checks on it, and closes it.
async function inDialog(t, page, id, where, allow) {
  await page.evaluate((d) => document.getElementById(d).showModal(), id);
  if (allow) {
    const found = await page.evaluate(literals, allow);
    t.check(found.length === 0, `${where} #${id}: hard-coded text outside the marks: ${found.slice(0, 6).join(' | ')}`);
  }
  const small = await page.evaluate(undersized, FOCUSABLE);
  t.check(small.length === 0, `${where} #${id}: targets under 48x48: ${small.join('; ')}`);
  await page.evaluate((d) => document.getElementById(d).close(), id);
}

// User text the local database holds (handles, cities, genres, songs, artists, contact values) is data, not deck text, and every flow before this
// one has seeded some of it. It is read here, after the seed, so the allowlist never needs a per-flow list.
function userText(t) {
  const sql = `SELECT handle, own_city_text, twin_city_text, own_genre, twin_genre, own_song, twin_song, own_artists_display, twin_artists_display, instagram, discord, other FROM posts LEFT JOIN post_contacts ON post_id = posts.id`;
  const r = spawnSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', ...t.persist, '--json', '--command', sql], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`reading the seeded user text failed:\n${r.stdout}\n${r.stderr}`);
  return JSON.parse(r.stdout.slice(r.stdout.indexOf('[')))[0].results.flatMap((row) => Object.values(row));
}

// R-52: per font face, did it finish loading after first paint, and did a layout shift follow it? Measured on cold contexts (an empty HTTP cache each).
// A face is `family/style/weight`; "late" is its `loadingdone` time after the first-paint entry; a shift is attributed to the face whose load finished
// within the 250 ms before it (the swap re-lays out in the next frame). Prints `FONTSWAP <face> <late>/<loads> <max-shift>` per face; informative, the
// a11y flow holds the layout-shift gate at exactly 0.
const SWAP_RUNS = 5;
const watchFonts = () => {
  window.__fonts = [];
  window.__shifts = [];
  document.fonts.addEventListener('loadingdone', (e) => {
    for (const f of e.fontfaces) window.__fonts.push({ face: `${f.family.replace(/["\s]+/g, '-')}/${f.style}/${f.weight.replace(/\s+/g, '-')}`, at: e.timeStamp });
  });
  new PerformanceObserver((l) => {
    for (const e of l.getEntries()) if (!e.hadRecentInput) window.__shifts.push({ value: e.value, at: e.startTime });
  }).observe({ type: 'layout-shift', buffered: true });
};
async function fontSwap(t, routes) {
  const faces = new Map();
  for (const r of routes) {
    for (let i = 0; i < SWAP_RUNS; i++) {
      const page = await t.page({ cookie: r.cookie, viewport: { width: 390, height: 844 } });
      await page.addInitScript(watchFonts);
      await page.goto(t.base + r.path, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(800);
      const m = await page.evaluate(() => ({ fonts: window.__fonts, shifts: window.__shifts, paint: performance.getEntriesByName('first-paint')[0]?.startTime ?? 0 }));
      await page.context().close();
      t.check(m.paint > 0, `${r.path}: no first-paint entry`);
      for (const f of m.fonts) {
        const c = faces.get(f.face) ?? { loads: 0, late: 0, shift: 0 };
        c.loads++;
        if (f.at > m.paint) c.late++;
        for (const s of m.shifts) if (s.at >= f.at && s.at - f.at <= 250) c.shift = Math.max(c.shift, s.value);
        faces.set(f.face, c);
      }
    }
  }
  t.check(faces.size > 0, 'FONTSWAP: no font face finished loading in any run');
  for (const [face, c] of [...faces].sort()) console.log(`FONTSWAP ${face} ${c.late}/${c.loads} ${c.shift.toFixed(4)}`);
}

// A drafted locale over every route: <html lang>, overflow, 48px targets (dialogs too) and axe (zero serious or critical).
async function draftPass(t, tag, routes, cookies) {
  let slowest = { ms: 0, where: '' };
  for (const route of routes) {
    for (const viewport of DRAFT_SIZES) {
      const started = Date.now();
      const page = await t.page({ locale: tag, viewport, cookie: route.cookie && cookies[route.cookie] });
      const res = await page.goto(t.base + route.path, { waitUntil: 'load' });
      const where = `${tag} ${route.path} (${route.name}) ${viewport.width}`;
      t.check(res.status() === 200, `${where}: answered ${res.status()}`);
      await page.evaluate(() => document.fonts.ready);
      for (const sel of [].concat(route.has)) t.check((await page.locator(sel).count()) > 0, `${where}: expected ${sel} on the page`);
      t.check((await page.evaluate(() => document.documentElement.lang)) === tag, `${where}: <html lang> is not ${tag}`);
      const o = await page.evaluate(overflow);
      t.check(!o.sideways, `${where}: scrolls sideways`);
      t.check(o.clipped.length === 0, `${where}: reaches past the viewport edge: ${o.clipped.slice(0, 4).join('; ')}`);
      t.check(o.spilled.length === 0, `${where}: text clipped inside its box: ${o.spilled.slice(0, 4).join('; ')}`);
      const small = await page.evaluate(undersized, FOCUSABLE);
      t.check(small.length === 0, `${where}: targets under 48x48: ${small.join('; ')}`);
      for (const id of route.open ?? []) await inDialog(t, page, id, where, null);
      await t.axe(page, where);
      console.log(`LOCALE ${tag} ${route.path} ${viewport.width} ok`);
      await page.context().close();
      if (Date.now() - started > slowest.ms) slowest = { ms: Date.now() - started, where };
    }
  }
  console.log(`LOCALE ${tag} slowest route ${slowest.ms} ms: ${slowest.where}`);
}

module.exports = async function locale(t) {
  const seeded = await seedPosts(t, SEED);
  execSql(t, inboxSql(seeded));
  // 02.1-15: counts on the mutual card (feed and the pending inbox row), the viewer's own pressed chip on the country card, two reactions on the viewer's own post.
  const [post, user] = [(n) => seeded[`locale-${n}@example.com`].postId, (n) => seeded[`locale-${n}@example.com`].id];
  execSql(t, reactSql([[post('mutual'), user('oneway'), 'heart'], [post('mutual'), user('country'), 'fire'], [post('country'), user('viewer'), 'sparkles'], [post('viewer'), user('mutual'), 'headphones'], [post('viewer'), user('oneway'), 'cheer']]));
  const upd = await updatesScenario(t, 'locale'); // before userText: its handles are data, not deck text
  const allow = allowlist([...userText(t), NOTE, ...Object.values(CONTACTS), 'locale-viewer@example.com', 'English Español Português Brasil']); // the language options are each named in their own language, never translated
  const matchOn = await t.signIn('locale-match-on@example.com');
  const turnedOn = await fetch(`${t.base}/api/finder/match-updates`, { method: 'POST', redirect: 'manual', headers: { cookie: matchOn, origin: t.base, 'content-type': 'application/x-www-form-urlencoded' }, body: 'on=1' });
  if (turnedOn.status !== 303) throw new Error(`locale: turning match updates on answered ${turnedOn.status}`);
  const cookies = { viewer: seeded['locale-viewer@example.com'].cookie, nopost: await t.signIn('locale-nopost@example.com'), updUnread: upd.unread, updPaged: upd.paged, matchOn };

  // The detector must be live: a literal injected into the page is reported, or the crawl proves nothing.
  const probe = await t.page({ locale: LOCALE, viewport: SIZES[1] });
  await probe.goto(`${t.base}/finder/sign-in`);
  await probe.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<p id="literal-probe">Hard coded literal</p>'));
  const caught = await probe.evaluate(literals, allow);
  t.check(caught.some((m) => m.includes('"Hard"')), `locale self-check: an injected English literal was not reported (got ${caught.length} finding(s): ${caught.slice(0, 8).join(" | ")})`);
  console.log(`LOCALE self-check ok: injected "Hard coded literal" reported (${caught.length} finding(s): ${caught.slice(0, 3).join('; ')})`);
  await probe.context().close();

  for (const route of ROUTES) {
    for (const viewport of SIZES) {
      const page = await t.page({ locale: LOCALE, viewport, cookie: route.cookie && cookies[route.cookie] });
      const res = await page.goto(t.base + route.path, { waitUntil: 'load' });
      const where = `${route.path} (${route.name}) ${viewport.width}`;
      t.check(res.status() === 200, `${where}: answered ${res.status()}`);
      await page.evaluate(() => document.fonts.ready);
      for (const sel of [].concat(route.has)) t.check((await page.locator(sel).count()) > 0, `${where}: expected ${sel} on the page`);
      t.check((await page.evaluate(() => document.documentElement.lang)) === LOCALE, `${where}: <html lang> is not ${LOCALE}`);
      const found = await page.evaluate(literals, allow);
      t.check(found.length === 0, `${where}: hard-coded text outside the marks: ${found.slice(0, 6).join(' | ')}`);
      const o = await page.evaluate(overflow);
      t.check(!o.sideways, `${where}: scrolls sideways`);
      t.check(o.clipped.length === 0, `${where}: reaches past the viewport edge: ${o.clipped.slice(0, 4).join('; ')}`);
      t.check(o.spilled.length === 0, `${where}: text clipped inside its box: ${o.spilled.slice(0, 4).join('; ')}`);
      const small = await page.evaluate(undersized, FOCUSABLE);
      t.check(small.length === 0, `${where}: targets under 48x48: ${small.join('; ')}`);
      for (const id of route.open ?? []) await inDialog(t, page, id, where, allow);
      console.log(`LOCALE ${route.path} ${viewport.width} ok`);
      await page.context().close();
    }
  }

  for (const tag of DRAFTS) await draftPass(t, tag, ROUTES, cookies);

  // R-43: /admin/* stays English whatever the visitor's language and the draft switch (the moderator is MODERATOR_EMAILS in .dev.vars, as in the admin flow).
  const mod = await t.signIn('mod@example.com');
  for (const tag of DRAFTS) {
    const admin = await t.page({ locale: tag, cookie: mod, viewport: SIZES[1] });
    const res = await admin.goto(`${t.base}/admin/reports`);
    t.check(res.status() === 200, `${tag} /admin/reports answered ${res.status()}`);
    t.check((await admin.evaluate(() => document.documentElement.lang)) === 'en', `${tag} /admin/reports: <html lang> is not en`);
    t.check((await admin.locator('h1').textContent()).trim() === 'Reports', `${tag} /admin/reports: the heading is not English`);
    console.log(`LOCALE ${tag} /admin/reports stays en`);
    await admin.context().close();
  }

  await fontSwap(t, [{ path: '/finder/sign-in' }, { path: '/finder' }, { path: '/finder', cookie: cookies.viewer }]);
};
