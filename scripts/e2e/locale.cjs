'use strict';
// Pseudo-locale crawl (02.1-07; B-03, R-48 to R-50, QUAL-01). Renders finder routes in en-XA (Accept-Language en-XA, the server's draft switch on)
// at 320 and 390 wide. Every string in the deck arrives wrapped in ⟦ ⟧, so any run of plain English letters left outside the marks is a
// hard-coded literal. Also checks <html lang>, horizontal overflow and 48px targets, and proves the detector is live (a literal injected into
// the page must be reported). Runs after a11y (see finder-e2e.cjs); prints `LOCALE <route> <width> ok` per pass.
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..', '..');
const LOCALE = 'en-XA';
const SIZES = [{ width: 320, height: 800 }, { width: 390, height: 844 }];

// Routes the crawl renders. `cookie` names a key of the seed this flow creates (none: signed out); `open` lists dialog ids to open in turn.
// 02.1-07 task 2 and 02.1-10 append here.
const ROUTES = [{ path: '/finder/sign-in', name: 'sign-in signed out' }];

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
  const strip = (s) => s.replace(/⟦[^⟧]*⟧/g, ' ');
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
  return {
    sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
    clipped: [...document.querySelectorAll('main h1, main h2, main h3, main p, main dt, main dd, main a[href], main button, main input, main select, main textarea, main summary')]
      .filter((e) => e.checkVisibility() && !e.closest('.sr-only, dialog') && e.getBoundingClientRect().width > 0)
      .filter((e) => e.getBoundingClientRect().left < -1 || e.getBoundingClientRect().right > innerWidth + 1)
      .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 20)}"`),
  };
}

module.exports = async function locale(t) {
  const allow = allowlist();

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
      const page = await t.page({ locale: LOCALE, viewport });
      const res = await page.goto(t.base + route.path, { waitUntil: 'load' });
      const where = `${route.path} (${route.name}) ${viewport.width}`;
      t.check(res.status() === 200, `${where}: answered ${res.status()}`);
      await page.evaluate(() => document.fonts.ready);
      t.check((await page.evaluate(() => document.documentElement.lang)) === LOCALE, `${where}: <html lang> is not ${LOCALE}`);
      const found = await page.evaluate(literals, allow.concat(allowlist(route.words)));
      t.check(found.length === 0, `${where}: hard-coded text outside the marks: ${found.slice(0, 6).join(' | ')}`);
      const o = await page.evaluate(overflow);
      t.check(!o.sideways, `${where}: scrolls sideways`);
      t.check(o.clipped.length === 0, `${where}: reaches past the viewport edge: ${o.clipped.slice(0, 4).join('; ')}`);
      const small = await page.evaluate(undersized, FOCUSABLE);
      t.check(small.length === 0, `${where}: targets under 48x48: ${small.join('; ')}`);
      console.log(`LOCALE ${route.path} ${viewport.width} ok`);
      await page.context().close();
    }
  }
};
