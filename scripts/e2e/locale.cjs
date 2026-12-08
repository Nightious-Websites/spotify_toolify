'use strict';
// Pseudo-locale crawl (02.1-07; B-03, R-48 to R-50, QUAL-01). Renders finder routes in en-XA (Accept-Language en-XA, the server's draft switch on)
// at 320 and 390 wide. Every string in the deck arrives wrapped in ⟦ ⟧, so any run of plain English letters left outside the marks is a
// hard-coded literal. Also checks <html lang>, horizontal overflow and 48px targets, and proves the detector is live (a literal injected into
// the page must be reported). Runs after a11y (see finder-e2e.cjs); prints `LOCALE <route> <width> ok` per pass.
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { seedPosts } = require('../lib/e2e-seed.cjs');

const root = path.join(__dirname, '..', '..');
const LOCALE = 'en-XA';
const SIZES = [{ width: 320, height: 800 }, { width: 390, height: 844 }];

// Routes the crawl renders. `cookie` names a key of the seed below (none: signed out); `open` lists dialog ids to open one at a time and check;
// `has` is a selector (or a list) the page must hold (so a crawl never passes on an empty or wrong page). 02.1-10 appends the requests, editor and settings routes.
const ROUTES = [
  { path: '/finder/sign-in', name: 'sign-in signed out', has: 'form[data-finder-form="sign-in"]' },
  { path: '/finder', name: 'signed-out preview, concealed cards', has: 'article.concealed' },
  { path: '/finder', name: 'gate, no post, concealed cards', cookie: 'nopost', has: 'article.concealed' },
  { path: '/finder', name: 'feed, evidence cards and filters', cookie: 'viewer', has: ['article.evidence.is-mutual', 'form.filters'], open: ['dlg-request', 'dlg-report', 'dlg-block'] },
];

// A viewer whose feed holds a mutual card with agreeing clues (so the star sign, listening time and joined month render as values), a one-way card
// and a country-only card, plus a signed-in user with no post. Own countries (DK, NO) are used by no other flow.
const clues = { age: 30, sign: 'aries', listens: 'late_night', joined_month: 5, joined_year: 2019 };
const SEED = [
  { email: 'locale-viewer@example.com', signIn: true, handle: 'Violet Lark 931', own: { cc: 'DK', city: 'Copenhagen', genre: 'jazz', ...clues }, twin: { cc: 'NO', city: 'Oslo', genre: 'pop', ...clues } },
  { email: 'locale-mutual@example.com', handle: 'Slate Heron 872', own: { cc: 'NO', city: 'Oslo', genre: 'pop', ...clues }, twin: { cc: 'DK', city: 'Copenhagen', genre: 'jazz', ...clues } },
  { email: 'locale-oneway@example.com', handle: 'Coral Swift 643', own: { cc: 'NO', city: 'Oslo' }, twin: { cc: 'DK', city: 'Aarhus' } },
  { email: 'locale-country@example.com', handle: 'Amber Wren 517', own: { cc: 'NO', city: 'Bergen' }, twin: { cc: 'DK', city: 'Aarhus' } },
];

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
    clipped: [...document.querySelectorAll('main h1, main h2, main h3, main p, main dt, main dd, main a[href], main button, main input, main select, main textarea, main summary')]
      .filter((e) => e.checkVisibility() && !e.closest('.sr-only, dialog') && e.getBoundingClientRect().width > 0)
      .filter((e) => e.getBoundingClientRect().left < -1 || e.getBoundingClientRect().right > innerWidth + 1)
      .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 20)}" ${Math.round(e.getBoundingClientRect().left)}..${Math.round(e.getBoundingClientRect().right)} of ${innerWidth}`),
  };
}

// Opens one dialog, runs the same checks on it, and closes it.
async function inDialog(t, page, id, where, allow) {
  await page.evaluate((d) => document.getElementById(d).showModal(), id);
  const found = await page.evaluate(literals, allow);
  t.check(found.length === 0, `${where} #${id}: hard-coded text outside the marks: ${found.slice(0, 6).join(' | ')}`);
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

module.exports = async function locale(t) {
  const seeded = await seedPosts(t, SEED);
  const allow = allowlist(userText(t));
  const cookies = { viewer: seeded['locale-viewer@example.com'].cookie, nopost: await t.signIn('locale-nopost@example.com') };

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
      const small = await page.evaluate(undersized, FOCUSABLE);
      t.check(small.length === 0, `${where}: targets under 48x48: ${small.join('; ')}`);
      for (const id of route.open ?? []) await inDialog(t, page, id, where, allow);
      console.log(`LOCALE ${route.path} ${viewport.width} ok`);
      await page.context().close();
    }
  }
};
