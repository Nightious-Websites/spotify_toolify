'use strict';
// Anti-stripe gate (Phase 01.2, D-03 as amended 2026-12-05, D-19): the guard against the 01.1 rejection ("striped layers"). Local verification only.
//   node scripts/layout-stripes.cjs --base http://127.0.0.1:PORT [--routes /,/remove] [--families 3]
//   node scripts/layout-stripes.cjs --self-check
// Definitions:
//   Art       = an <img> or a CSS background-image url() on an element or its ::before/::after (SVG data-URI grain excluded).
//   Full-bleed = at least 90% of the viewport width. Page-level = position or attachment fixed, or at least 80% of the document height.
//   Band      = a non-fixed element or ::before/::after at least 90% of the viewport wide with a *-gradient background-image,
//               or a solid background-colour whose RGB differs from the page ground (GROUND). A translucent ground-coloured
//               surface (the rail, the footer) is not a band. Bands are reported, never failed on their own.
//   Family    = the nearest [data-art-family] value; there is no fallback, art without one fails.
//   Palette   = the nearest [data-art-palette] value, the coarse colourway of a full-bleed surface (a Field prop or a section attribute).
//   Surface   = a full-bleed non-page art item, or a band (a band counts as family "band" and as its nearest palette, else palette "band").
//   Adjacency = two plates of the same family (distinct image stems) whose top edges are less than 900px apart in the
//               document, so both fit one 1440x900 window; ADJ_OK lists the declared pairs (red apples versus yellow nets).
// Checks per page: at most 1 page-level art field; every full-bleed art has a palette; no two consecutive top-level sections that
// both hold a full-bleed surface share a family or a palette (a section without one breaks the chain); at 960px and up every
// opener h2 (outside .ch-next, whose opener is centred) has a visible picture.field or .tile starting at or right of its right edge
// and overlapping it vertically (F12 / O1 option A: no opener beside an empty column); every art has a family; each image stem once; no same-family adjacency; at least N
// families. Bands are reported only. Scanned at 320, 390, 960, 1440 and 2560.
const B = require('./lib/browser.cjs');

const WIDTHS = [320, 390, 960, 1440, 2560];
const WINDOW_PX = 900;
const GROUND = [8, 8, 11];
const ADJ_OK = [['ev-step1', 'ev2-step3']];
// Failure categories by message prefix; the self-check asserts the set of these.
const CATS = ['page-level art fields', 'art without data-art-palette', 'adjacent full-bleed same family or palette', 'opener without art beside it', 'art without data-art-family', 'image shown twice', 'same family in one window', 'art families'];

function scan(GROUND) {
  const vw = innerWidth, dh = document.documentElement.scrollHeight;
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.classList.length ? `.${[...e.classList].slice(0, 2).join('.')}` : ''}`;
  const urlOf = (bg) => { const m = /url\(["']?([^"')]+)/.exec(bg); return m && !/^data:image\/svg/.test(m[1]) ? m[1] : null; };
  const stem = (u) => u.split(/[?#]/)[0].split('/').pop().replace(/(-\d+)?\.[a-z0-9]+$/i, '');
  // The outermost <section>: the receipt <article> inside a section must not count as its own section.
  const tops = [...document.querySelectorAll('section')].filter((s) => !s.parentElement.closest('section'));
  const topOf = (e) => { let s = e.closest('section'); while (s && s.parentElement.closest('section')) s = s.parentElement.closest('section'); return s ? tops.indexOf(s) : -1; };
  const palOf = (e) => { const h = e.closest('[data-art-palette]'); return h ? h.dataset.artPalette : null; };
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
      if (cs.position !== 'fixed' && w >= 0.9 * vw && (/-gradient\(/.test(cs.backgroundImage) || solid)) band.push({ el: name(e) + (p || ''), si: topOf(e), palette: palOf(e) });
    }
    for (const [u, cs] of srcs) {
      const host = e.closest('[data-art-family]');
      const fixed = cs.position === 'fixed' || cs.backgroundAttachment === 'fixed' || getComputedStyle(e).position === 'fixed';
      const sec = e.closest('section, header, footer, aside, article');
      out.push({
        el: name(e), section: sec ? name(sec) : '(page)', si: topOf(e), family: host ? host.dataset.artFamily : null, missing: !host, palette: palOf(e),
        full: r.width >= 0.9 * vw, page: fixed || r.height >= 0.8 * dh,
        stem: stem(u), top: r.top + scrollY, bottom: r.bottom + scrollY,
      });
    }
  }
  // Opener check (F12): a visible picture.field or .tile that starts at or right of the h2's right edge (1px tolerance) and overlaps it vertically.
  const beside = [...document.querySelectorAll('picture.field, .tile')].map((c) => c.getBoundingClientRect()).filter((c) => c.width > 2 && c.height > 2);
  const openers = [...document.querySelectorAll('.opener h2')].filter((h) => !h.closest('.ch-next')).map((h) => {
    const r = h.getBoundingClientRect();
    return { id: h.id || name(h), ok: beside.some((c) => c.left >= r.right - 1 && c.top < r.bottom && c.bottom > r.top) };
  });
  return { art: out, band, openers, vw, sections: tops.map((s, i) => `${i}:${name(s)}`) };
}

function judge({ art, band, sections, openers, vw }, minFamilies) {
  const res = [];
  const fields = [...new Set(art.filter((i) => i.full && i.page).map((i) => i.el))];
  res.push([fields.length <= 1, `page-level art fields ${fields.length} (at most 1${fields.length ? `: ${fields.join(', ')}` : ''})`]);
  // Full-bleed surfaces (D-03 amended): full-bleed section art is allowed, but it must declare a palette and may not repeat
  // its family or palette in the next section. CSS bands are reported only; they still take part in adjacency.
  const full = art.filter((i) => i.full && !i.page);
  const nopal = full.filter((i) => !i.palette);
  for (const n of nopal) res.push([false, `art without data-art-palette: ${n.el} in ${n.section} (${n.family})`]);
  if (!nopal.length) res.push([true, 'every full-bleed art has a data-art-palette']);
  res.push([true, `report: ${band.length} gradient or solid band(s)${band.length ? `: ${band.map((b) => b.el).join(', ')}` : ''}`]);
  const surf = new Map();
  for (const i of full) if (i.si >= 0) (surf.get(i.si) || surf.set(i.si, []).get(i.si)).push({ family: i.family, palette: i.palette });
  for (const b of band) if (b.si >= 0) (surf.get(b.si) || surf.set(b.si, []).get(b.si)).push({ family: 'band', palette: b.palette || 'band' });
  const adjBad = [];
  for (let k = 0; k + 1 < sections.length; k++) {
    const x = surf.get(k), y = surf.get(k + 1);
    if (!x || !y) continue;
    const fam = [...new Set(x.map((v) => v.family).filter((f) => f && y.some((w) => w.family === f)))];
    const pal = [...new Set(x.map((v) => v.palette).filter((f) => f && y.some((w) => w.palette === f)))];
    if (fam.length || pal.length) adjBad.push([false, `adjacent full-bleed same family or palette: ${sections[k]} / ${sections[k + 1]} (${[...fam.map((f) => `family ${f}`), ...pal.map((p) => `palette ${p}`)].join(', ')})`]);
  }
  res.push(...adjBad);
  if (!adjBad.length) res.push([true, 'no two adjacent full-bleed sections share a family or palette']);
  if (vw >= 960) {
    const lone = openers.filter((o) => !o.ok);
    for (const o of lone) res.push([false, `opener without art beside it: #${o.id}`]);
    if (!lone.length) res.push([true, `every opener h2 has art beside it (${openers.length})`]);
  }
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

// Bad page: one of each failure (inline style is fine here, the strings are never served). Plain <section></section> breaks the chain.
const SELF_BAD = `<!doctype html><style>body{margin:0;background:#08080b}
section{height:300px}.raster{background-size:cover}
.grad{height:40px;background:linear-gradient(#123,#456)}
.gb::before{content:'';display:block;height:30px;background:linear-gradient(#123,#456)}
.sb::before{content:'';display:block;height:30px;background:#223344}
.tile{width:200px;height:120px;display:inline-block}</style>
<div class="grad"></div>
<section class="raster" data-art-family="fa" data-art-palette="pa" style="background-image:url(/a/fam-one.webp)"></section>
<section class="raster" data-art-family="fa" data-art-palette="pb" style="background-image:url(/a/fam-two.webp)"></section>
<section></section>
<section class="raster" data-art-family="fb" data-art-palette="pc" style="background-image:url(/a/pal-one.webp)"></section>
<section class="raster" data-art-family="fc" data-art-palette="pc" style="background-image:url(/a/pal-two.webp)"></section>
<section></section>
<section class="gb"></section>
<section class="gb"></section>
<section></section>
<section class="raster" data-art-family="np" style="background-image:url(/a/nopal.webp)"></section>
<section></section>
<section class="sb"></section>
<section><div class="opener"><h2 id="lone">Lonely opener</h2></div></section>
<section><img class="tile" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="></section>
<section><div class="tile" data-art-family="d1" style="background:url(/a/dup-800.webp)"></div><div class="tile" data-art-family="d2" style="background:url(/a/dup-1600.webp)"></div></section>
<section><div class="tile" data-art-family="same" style="background:url(/a/s-one.webp)"></div><div class="tile" data-art-family="same" style="background:url(/a/s-two.webp)"></div></section>`;
// Good page: full-bleed / none / full-bleed with different families and palettes; a gradient-band section with a palette next to a
// raster full-bleed section of another family and palette (the hero case: passes and is reported); a full-width ground-coloured
// translucent surface, the declared pair close together, one family repeated far apart.
const SELF_GOOD = `<!doctype html><style>body{margin:0;background:#08080b}
section{height:300px}.raster{background-size:cover}
.gb::before{content:'';display:block;height:30px;background:linear-gradient(#123,#456)}
.rail{height:56px;background:rgb(8 8 11 / .92)}
.tile{width:200px;height:120px;display:inline-block}.far{margin-top:1500px}.op2{display:grid;grid-template-columns:1fr 1fr}</style>
<div class="rail"></div>
<section class="raster" data-art-family="gx" data-art-palette="px" style="background-image:url(/a/gx.webp)"></section>
<section></section>
<section class="raster" data-art-family="gy" data-art-palette="py" style="background-image:url(/a/gy.webp)"></section>
<section class="gb" data-art-palette="pz"></section>
<section class="raster" data-art-family="gw" data-art-palette="pw" style="background-image:url(/a/gw.webp)"></section>
<section><div class="tile" data-art-family="melon" style="background:url(/a/ev-step1-800.webp)"></div><div class="tile" data-art-family="melon" style="background:url(/a/ev2-step3-800.webp)"></div>
<img class="tile" data-art-family="pink" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><div class="tile" data-art-family="beanie" style="background:url(/a/x.webp)"></div></section>
<section class="far"><div class="tile" data-art-family="pink" style="background:url(/a/p-two.webp)"></div></section>
<section><div class="opener op2"><h2 id="paired">Paired opener</h2><div class="tile"></div></div></section>
<section class="ch-next"><div class="opener"><h2 id="exempt">Centred opener</h2></div></section>`;

async function selfCheck() {
  const browser = await B.launch();
  const ctx = await B.context(browser, { viewport: { width: 1000, height: 700 } });
  const page = await ctx.newPage();
  const bad = [];
  const want = new Set(CATS.filter((c) => c !== 'page-level art fields'));
  await page.setContent(SELF_BAD);
  const all = judge(await page.evaluate(scan, GROUND), 99);
  const rb = all.filter(([o]) => !o);
  const got = new Set(rb.map(([, m]) => cat(m)));
  if (got.size !== want.size || [...want].some((c) => !got.has(c))) bad.push(`bad page: want categories ${[...want].join(' | ')}, got ${JSON.stringify(rb)}`);
  const msgs = rb.map(([, m]) => m).join('\n');
  // The family, palette and CSS-band branches must each have produced their own adjacency message.
  for (const k of ['(family fa)', '(palette pc)', '(family band, palette band)']) if (!msgs.includes(k)) bad.push(`bad page: missing adjacency "${k}" in ${msgs}`);
  if (!msgs.includes('opener without art beside it: #lone') || msgs.includes('#paired') || msgs.includes('#exempt')) bad.push(`bad page: opener branch wrong in ${msgs}`);
  if (!msgs.includes('art without data-art-palette: ')) bad.push(`bad page: missing the no-palette message in ${msgs}`);
  // Bands never fail on their own: the report row names all four, and no failure message names a band host alone.
  const rep = all.find(([, m]) => m.startsWith('report: '));
  if (!rep || !rep[0] || !rep[1].startsWith('report: 4 gradient or solid band(s)') || !rep[1].includes('div.grad')) bad.push(`bad page: band report row wrong: ${JSON.stringify(rep)}`);
  await page.setContent(SELF_GOOD);
  const rg = judge(await page.evaluate(scan, GROUND), 3);
  if (rg.some(([o]) => !o)) bad.push(`good page: want all pass, got ${JSON.stringify(rg.filter(([o]) => !o))}`);
  if (!rg.some(([, m]) => m.startsWith('report: 1 gradient or solid band(s)'))) bad.push(`good page: want the hero-like band reported, got ${JSON.stringify(rg)}`);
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
