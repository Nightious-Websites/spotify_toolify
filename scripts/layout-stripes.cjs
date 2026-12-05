'use strict';
// Anti-stripe gate (Phase 01.2): at most one page-level art field, no section painting its own full-bleed
// raster, and at least N art families on the page. Local verification only.
//   node scripts/layout-stripes.cjs --base http://127.0.0.1:PORT [--routes /,/remove] [--families 3]
//   node scripts/layout-stripes.cjs --self-check
// "Art" = an <img> or a CSS background-image url() on an element or its ::before/::after (SVG data-URI grain excluded).
// "Full-bleed" = at least 90% of the viewport width. "Page-level" = position or attachment fixed, or at least 80% of the document height.
// Family = the nearest [data-art-family] value, else the image file stem (crop name without width/extension).
const B = require('./lib/browser.cjs');

const WIDTHS = [390, 1440];

function scan() {
  const vw = innerWidth, dh = document.documentElement.scrollHeight;
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.classList.length ? `.${[...e.classList].slice(0, 2).join('.')}` : ''}`;
  const urlOf = (bg) => { const m = /url\(["']?([^"')]+)/.exec(bg); return m && !/^data:image\/svg/.test(m[1]) ? m[1] : null; };
  const stem = (u) => u.split(/[?#]/)[0].split('/').pop().replace(/(-\d+)?\.[a-z0-9]+$/i, '');
  const out = [];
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
    }
    for (const [u, cs] of srcs) {
      const host = e.closest('[data-art-family]');
      const fixed = cs.position === 'fixed' || cs.backgroundAttachment === 'fixed' || getComputedStyle(e).position === 'fixed';
      const sec = e.closest('section, header, footer, aside, article');
      out.push({
        el: name(e), section: sec ? name(sec) : '(page)', family: host ? host.dataset.artFamily : stem(u),
        full: r.width >= 0.9 * vw, page: fixed || r.height >= 0.8 * dh,
      });
    }
  }
  return out;
}

function judge(items, minFamilies) {
  const res = [];
  const fields = [...new Set(items.filter((i) => i.full && i.page).map((i) => i.el))];
  res.push([fields.length <= 1, `page-level art fields ${fields.length} (at most 1${fields.length ? `: ${fields.join(', ')}` : ''})`]);
  const stripes = items.filter((i) => i.full && !i.page);
  for (const s of stripes) res.push([false, `full-bleed section art: ${s.el} in ${s.section} (${s.family})`]);
  if (!stripes.length) res.push([true, 'no section paints its own full-bleed art']);
  const fam = [...new Set(items.map((i) => i.family))];
  res.push([fam.length >= minFamilies, `art families ${fam.length} (at least ${minFamilies}: ${fam.join(', ') || 'none'})`]);
  return res;
}

const SELF_BAD = `<!doctype html><style>body{margin:0}section{height:600px;background:url(/a/bd-one-800.webp) center/cover}
#t{background-image:url(/a/bd-two-800.webp)}</style><section></section><section id="t"></section>`;
const SELF_GOOD = `<!doctype html><style>body{margin:0;height:3000px}#f{position:fixed;inset:0;background:url(/a/am-field-1600.webp) center/cover}
.tile{width:200px;height:120px;display:inline-block}</style><div id="f" data-art-family="swirl"></div>
<section><img class="tile" data-art-family="pink" src="data:image/gif;base64,R0lGODlhAQABAAAAACw="><div class="tile" data-art-family="beanie" style="background:url(/a/x.webp)"></div></section>`;

async function selfCheck() {
  const browser = await B.launch();
  const ctx = await B.context(browser, { viewport: { width: 800, height: 600 } });
  const page = await ctx.newPage();
  const bad = []; let ok = true;
  await page.setContent(SELF_BAD);
  const rb = judge(await page.evaluate(scan), 3);
  if (rb.filter(([o]) => !o).length !== 3) { ok = false; bad.push(`bad page: want 3 fails (2 stripes, families), got ${JSON.stringify(rb)}`); }
  await page.setContent(SELF_GOOD);
  const rg = judge(await page.evaluate(scan), 3);
  if (rg.some(([o]) => !o)) { ok = false; bad.push(`good page: want all pass, got ${JSON.stringify(rg)}`); }
  await browser.close();
  for (const m of bad) console.log(`MISMATCH: ${m}`);
  if (!ok) { process.exitCode = 1; return; }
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
    await page.waitForLoadState('networkidle');
    for (const [ok, msg] of judge(await page.evaluate(scan), minFamilies)) r.check(ok, `${route} ${w}: ${msg}`);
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
