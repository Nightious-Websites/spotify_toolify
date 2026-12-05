'use strict';
// Anti-stripe gate (Phase 01.2, D-03, D-19): the guard against the 01.1 rejection ("striped layers"). Local verification only.
//   node scripts/layout-stripes.cjs --base http://127.0.0.1:PORT [--routes /,/remove] [--families 3]
//   node scripts/layout-stripes.cjs --self-check
// Definitions:
//   Art       = an <img> or a CSS background-image url() on an element or its ::before/::after (SVG data-URI grain excluded).
//   Full-bleed = at least 90% of the viewport width. Page-level = position or attachment fixed, or at least 80% of the document height.
//   Band      = a non-fixed element or ::before/::after at least 90% of the viewport wide with a *-gradient background-image,
//               or a solid background-colour whose RGB differs from the page ground (GROUND). A translucent ground-coloured
//               surface (the rail, the footer) is not a band.
//   Family    = the nearest [data-art-family] value; there is no fallback, art without one fails.
//   Adjacency = two plates of the same family (distinct image stems) whose top edges are less than 900px apart in the
//               document, so both fit one 1440x900 window; ADJ_OK lists the declared pairs (red apples versus yellow nets).
// Checks per page: at most 1 page-level art field, no full-bleed section art, no band, every art has a family, each image
// stem once, no same-family adjacency, at least N families. Scanned at 320, 390, 1440 and 2560.
const B = require('./lib/browser.cjs');

const WIDTHS = [320, 390, 1440, 2560];
const WINDOW_PX = 900;
const GROUND = [8, 8, 11];
const ADJ_OK = [['ev-step1', 'ev2-step3']];
// Failure categories by message prefix; the self-check asserts the set of these.
const CATS = ['page-level art fields', 'full-bleed section art', 'gradient or solid band', 'art without data-art-family', 'image shown twice', 'same family in one window', 'art families'];

function scan(GROUND) {
  const vw = innerWidth, dh = document.documentElement.scrollHeight;
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.classList.length ? `.${[...e.classList].slice(0, 2).join('.')}` : ''}`;
  const urlOf = (bg) => { const m = /url\(["']?([^"')]+)/.exec(bg); return m && !/^data:image\/svg/.test(m[1]) ? m[1] : null; };
  const stem = (u) => u.split(/[?#]/)[0].split('/').pop().replace(/(-\d+)?\.[a-z0-9]+$/i, '');
  const out = [], band = [];
  for (const e of document.querySelectorAll('body, body *')) {
    const r = e.getBoundingClientRect();
    if (r.width < 2 || r.height < 2) continue;
    const srcs = [];
    if (e.tagName === 'IMG' && e.currentSrc) srcs.push([e.currentSrc, getComputedStyle(e)]);
    for (const p of [null, '::before', '::after']) {
      const cs = getComputedStyle(e, p);
      if (p && cs.content === 'none') continue;
      const u = urlOf(cs.backgroundImage);
      if (u) srcs.push([u, cs]);
      // Band: width of an auto-sized pseudo falls back to the host box (RESEARCH P7).
      const w = parseFloat(cs.width) || r.width;
      const [cr, cg, cb] = (cs.backgroundColor.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number);
      const alpha = cs.backgroundColor.match(/[\d.]+/g)?.[3];
      const solid = (alpha === undefined || Number(alpha) > 0) && cs.backgroundColor !== 'rgba(0, 0, 0, 0)' && (cr !== GROUND[0] || cg !== GROUND[1] || cb !== GROUND[2]);
      if (cs.position !== 'fixed' && w >= 0.9 * vw && (/-gradient\(/.test(cs.backgroundImage) || solid)) band.push(name(e) + (p || ''));
    }
    for (const [u, cs] of srcs) {
      const host = e.closest('[data-art-family]');
      const fixed = cs.position === 'fixed' || cs.backgroundAttachment === 'fixed' || getComputedStyle(e).position === 'fixed';
      const sec = e.closest('section, header, footer, aside, article');
      out.push({
        el: name(e), section: sec ? name(sec) : '(page)', family: host ? host.dataset.artFamily : null, missing: !host,
        full: r.width >= 0.9 * vw, page: fixed || r.height >= 0.8 * dh,
        stem: stem(u), top: r.top + scrollY, bottom: r.bottom + scrollY,
      });
    }
  }
  return { art: out, band };
}

function judge({ art, band }, minFamilies) {
  const res = [];
  const fields = [...new Set(art.filter((i) => i.full && i.page).map((i) => i.el))];
  res.push([fields.length <= 1, `page-level art fields ${fields.length} (at most 1${fields.length ? `: ${fields.join(', ')}` : ''})`]);
  const stripes = art.filter((i) => i.full && !i.page);
  for (const s of stripes) res.push([false, `full-bleed section art: ${s.el} in ${s.section} (${s.family})`]);
  if (!stripes.length) res.push([true, 'no section paints its own full-bleed art']);
  for (const b of band) res.push([false, `gradient or solid band: ${b}`]);
  if (!band.length) res.push([true, 'no gradient or solid band']);
  const missing = art.filter((i) => i.missing);
  for (const m of missing) res.push([false, `art without data-art-family: ${m.el} (${m.stem})`]);
  if (!missing.length) res.push([true, 'every art has a data-art-family']);
  const seen = new Map(), dups = new Set();
  for (const i of art) { if (seen.has(i.stem)) dups.add(i.stem); seen.set(i.stem, 1); }
  for (const d of dups) res.push([false, `image shown twice: ${d}`]);
  if (!dups.size) res.push([true, 'each image once']);
  // Adjacency: one plate per stem, page-level fields excluded, families from tagged art only.
  const plates = [...new Map(art.filter((i) => i.family && !i.page).map((i) => [i.stem, i])).values()];
  const adj = [];
  for (let a = 0; a < plates.length; a++) for (let b = a + 1; b < plates.length; b++) {
    const p = plates[a], q = plates[b];
    if (p.family !== q.family || Math.abs(p.top - q.top) >= WINDOW_PX) continue;
    if (ADJ_OK.some(([x, y]) => (x === p.stem && y === q.stem) || (x === q.stem && y === p.stem))) continue;
    adj.push([false, `same family in one window: ${p.family} ${p.stem} ${q.stem}`]);
  }
  res.push(...adj);
  if (!adj.length) res.push([true, 'no same-family plates in one window']);
  const fam = [...new Set(art.map((i) => i.family).filter(Boolean))];
  res.push([fam.length >= minFamilies, `art families ${fam.length} (at least ${minFamilies}: ${fam.join(', ') || 'none'})`]);
  return res;
}

const cat = (msg) => CATS.find((c) => msg.startsWith(c));

// Bad page: one of each failure (inline style is fine here, the strings are never served).
const SELF_BAD = `<!doctype html><style>body{margin:0;height:3000px;background:#08080b}
section{height:300px}.raster{background:url(/a/bd-one-800.webp) center/cover}
.grad{height:40px;background:linear-gradient(#123,#456)}
.sb::before{content:'';display:block;height:30px;background:#223344}
.tile{width:200px;height:120px;display:inline-block}</style>
<section class="raster" data-art-family="a1"></section>
<div class="grad"></div>
<section class="sb"></section>
<section><img class="tile" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></section>
<section><div class="tile" data-art-family="d1" style="background:url(/a/dup-800.webp)"></div><div class="tile" data-art-family="d2" style="background:url(/a/dup-1600.webp)"></div></section>
<section><div class="tile" data-art-family="same" style="background:url(/a/s-one.webp)"></div><div class="tile" data-art-family="same" style="background:url(/a/s-two.webp)"></div></section>`;
// Good page: a full-width ground-coloured translucent surface, the declared pair close together, one family repeated far apart.
const SELF_GOOD = `<!doctype html><style>body{margin:0;height:3000px;background:#08080b}
.rail{height:56px;background:rgb(8 8 11 / .92)}
.tile{width:200px;height:120px;display:inline-block}.far{margin-top:1500px}</style>
<div class="rail"></div>
<section><div class="tile" data-art-family="melon" style="background:url(/a/ev-step1-800.webp)"></div><div class="tile" data-art-family="melon" style="background:url(/a/ev2-step3-800.webp)"></div>
<img class="tile" data-art-family="pink" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><div class="tile" data-art-family="beanie" style="background:url(/a/x.webp)"></div></section>
<section class="far"><div class="tile" data-art-family="pink" style="background:url(/a/p-two.webp)"></div></section>`;

async function selfCheck() {
  const browser = await B.launch();
  const ctx = await B.context(browser, { viewport: { width: 800, height: 600 } });
  const page = await ctx.newPage();
  const bad = [];
  const want = new Set(CATS.filter((c) => c !== 'page-level art fields'));
  await page.setContent(SELF_BAD);
  const rb = judge(await page.evaluate(scan, GROUND), 6).filter(([o]) => !o);
  const got = new Set(rb.map(([, m]) => cat(m)));
  if (got.size !== want.size || [...want].some((c) => !got.has(c))) bad.push(`bad page: want categories ${[...want].join(' | ')}, got ${JSON.stringify(rb)}`);
  const msgs = rb.map(([, m]) => m).join('\n');
  for (const k of ['gradient or solid band: div.grad', 'gradient or solid band: section.sb::before']) if (!msgs.includes(k)) bad.push(`bad page: missing "${k}" in ${msgs}`);
  await page.setContent(SELF_GOOD);
  const rg = judge(await page.evaluate(scan, GROUND), 3);
  if (rg.some(([o]) => !o)) bad.push(`good page: want all pass, got ${JSON.stringify(rg)}`);
  await browser.close();
  for (const m of bad) console.log(`MISMATCH: ${m}`);
  if (bad.length) { process.exitCode = 1; return; }
  console.log('SELF-CHECK OK');
}

async function run(base, routes, minFamilies) {
  const r = B.reporter('STRIPES');
  const browser = await B.launch();
  for (const route of routes) for (const w of WIDTHS) {
    const ctx = await B.context(browser, { viewport: { width: w, height: w <= 390 ? 844 : 900 } });
    const page = await ctx.newPage();
    await page.goto(base + route, { waitUntil: 'load' });
    // Step through the page so loading="lazy" art resolves before the scan, then return to the top.
    await page.evaluate(async () => {
      for (let y = 0; y < document.documentElement.scrollHeight; y += innerHeight / 2) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      scrollTo(0, document.documentElement.scrollHeight);
      // shortcut: 5 s cap per page; raise it if slow art ever reports as missing families.
      await Promise.race([
        Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.addEventListener('load', r); i.addEventListener('error', r); })))),
        new Promise((r) => setTimeout(r, 5000)),
      ]);
      scrollTo(0, 0);
    });
    // No networkidle wait: the Turnstile widget keeps requests open, so it never settles; every <img> is awaited above.
    for (const [ok, msg] of judge(await page.evaluate(scan, GROUND), minFamilies)) r.check(ok, `${route} ${w}: ${msg}`);
    await ctx.close();
  }
  await browser.close();
  r.summary();
}

(async () => {
  const argv = process.argv.slice(2);
  let base = 'http://localhost:4321', routes = ['/'], fam = 3, self = false;
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--self-check') self = true;
    else if (k === '--base') base = argv[++i].replace(/\/$/, '');
    else if (k === '--routes') routes = argv[++i].split(',').filter(Boolean);
    else if (k === '--families') fam = Number(argv[++i]);
    else throw new Error(`unknown argument ${k}`);
  }
  if (self) await selfCheck(); else await run(base, routes, fam);
})().catch((e) => { console.error(`FAIL: ${e.message}`); process.exit(1); });
