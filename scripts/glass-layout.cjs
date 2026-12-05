'use strict';
// Layout, structure, blur-budget, fold, dense-fallback, font-swap and depth gate for glass surfaces (D-02, D-07, D-11,
// D-14, D-17, D-22, D-23). Local verification only.
//   node scripts/glass-layout.cjs --base http://127.0.0.1:PORT [--routes /,/remove]
//   node scripts/glass-layout.cjs --self-check
// The CSP check is meaningful only against the built site served by wrangler dev (public/_headers applied);
// astro dev sends no CSP, so it passes there without proving anything (RESEARCH Pitfall 7).
const B = require('./lib/browser.cjs');

const SEL = '.glass-1, .glass-2, .glass-3, .panel';
const WIDTHS = [320, 390, 768, 1024, 1280, 1440, 1920, 2560];
const DEEP = [390, 1440]; // widths that also get the structure, budget, LCP and reduced-motion checks
const heightFor = (w) => (w <= 390 ? 844 : 900);
const FOLD = 720; // D-14: the ev-cover plate's top edge at 1440x900
function blurCap(w) { const cap = w <= 390 ? 3 : 4; return cap; } // UI-SPEC blur budget: phone 3, desktop 4
const foldOk = (top) => top !== null && top <= FOLD;
// D-05 font swap: fonts withheld 3 s then released. Calibrated 2026-12-05 (flagged for the owner stop): with `font-display: swap`
// and hinted, whole-pixel glyph advances, a centred line whose width differs by one pixel between the metric fallback and the real
// face counts as a shift, so exactly 0 is not reachable for the 12px label and the 22px deck. Best tuned values measured on the
// built home: 0.0004 at 1440, 0.0002 at 390 (League Gothic h1 and every wrap exactly 0). 0.001 is 100x under the "good" 0.1.
const SWAP_CLS_MAX = 0.001;
const swapOk = (cls) => typeof cls === 'number' && cls <= SWAP_CLS_MAX;

/* ---- in-page functions (serialised by playwright, must be self-contained) ---- */

// Layout-shift sum, last LCP element and CSP violations, installed before any page script runs.
function initProbes() {
  window.__cls = 0; window.__lcp = null; window.__csp = 0;
  new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((l) => { const e = l.getEntries().pop(); if (e) window.__lcp = { tag: e.element ? e.element.tagName : '', cls: e.element ? String(e.element.className || '') : '', url: e.url || '' }; }).observe({ type: 'largest-contentful-paint', buffered: true });
  document.addEventListener('securitypolicyviolation', () => { window.__csp++; });
}

// D-22: nesting, backdrop-breaking ancestors, and keyframes that fade, clip or mask a surface.
function structure({ sel, only }) {
  const out = [];
  const name = (e) => `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.classList.length ? `.${[...e.classList].slice(0, 3).join('.')}` : ''}`;
  const all = [...document.querySelectorAll(sel)];
  const list = only === undefined || only === null ? all : [all[only]];
  for (const s of list) {
    const outer = s.parentElement && s.parentElement.closest(sel);
    if (outer) out.push({ kind: 'nesting', el: name(s), detail: `inside ${name(outer)}` });
    for (let e = s.parentElement; e; e = e.parentElement) {
      if (e.matches(sel)) continue; // nesting is already reported above
      const cs = getComputedStyle(e), bad = [];
      if (cs.opacity !== '1') bad.push(`opacity ${cs.opacity}`);
      if (cs.filter !== 'none') bad.push(`filter ${cs.filter}`);
      if ((cs.maskImage || 'none') !== 'none' || (cs.webkitMaskImage || 'none') !== 'none') bad.push('mask-image');
      if (cs.clipPath !== 'none') bad.push('clip-path');
      if (cs.mixBlendMode !== 'normal') bad.push(`mix-blend-mode ${cs.mixBlendMode}`);
      if (cs.backdropFilter !== 'none') bad.push('backdrop-filter');
      if (cs.willChange !== 'auto') bad.push(`will-change ${cs.willChange}`);
      if (bad.length) out.push({ kind: 'ancestor', el: name(s), detail: `${name(e)}: ${bad.join(', ')}` });
    }
    for (const a of s.getAnimations()) {
      const keys = new Set();
      for (const k of a.effect && a.effect.getKeyframes ? a.effect.getKeyframes() : []) for (const p of Object.keys(k)) keys.add(p);
      const bad = [...keys].filter((p) => /^(opacity|clipPath|filter|backdropFilter|mask.*|webkitMask.*)$/.test(p));
      if (bad.length) out.push({ kind: 'animation', el: name(s), detail: `animates ${bad.join(', ')}` });
    }
  }
  return out;
}

// D-23: step the scroll by 100px and take the worst count and area of blurred surfaces in view.
async function budget(sel) {
  const surfaces = [...document.querySelectorAll(sel)];
  const W = innerWidth, H = innerHeight, max = Math.max(0, document.documentElement.scrollHeight - H);
  const blurred = () => surfaces.filter((s) => getComputedStyle(s).backdropFilter !== 'none');
  let maxCount = 0, maxArea = 0;
  for (let y = 0; ; y += 100) {
    window.scrollTo({ top: Math.min(y, max), behavior: 'instant' });
    await new Promise((r) => requestAnimationFrame(r));
    let count = 0, area = 0;
    for (const s of blurred()) {
      const r = s.getBoundingClientRect();
      const a = Math.max(0, Math.min(W, r.right) - Math.max(0, r.left)) * Math.max(0, Math.min(H, r.bottom) - Math.max(0, r.top));
      if (a > 0) { count++; area += a; }
    }
    maxCount = Math.max(maxCount, count);
    maxArea = Math.max(maxArea, area / (W * H));
    if (y >= max) break;
  }
  let maxBlur = 0, maxTall = 0;
  for (const s of blurred()) {
    const m = /blur\(([\d.]+)px\)/.exec(getComputedStyle(s).backdropFilter);
    if (m) maxBlur = Math.max(maxBlur, parseFloat(m[1]));
    maxTall = Math.max(maxTall, s.getBoundingClientRect().height / H);
  }
  window.scrollTo({ top: 0, behavior: 'instant' });
  return { maxCount, maxArea, maxBlur, maxTall, blurred: blurred().length };
}

// D-14: the ev-cover plate (the centre plate of the masthead) must start above the fold.
const foldTop = () => { const p = document.querySelector('.ch-hero .plate-a'); return p ? p.getBoundingClientRect().top : null; };

// D-07: under a dense-fallback media feature every glass surface drops its blur and takes the solid fill
// (#15161b, the rail solid --ink). Returns one entry per offending surface.
function denseProbe(sel) {
  const out = [];
  for (const s of document.querySelectorAll(sel)) {
    const cs = getComputedStyle(s), bad = [];
    const want = s.classList.contains('glass-1') ? 'rgb(8, 8, 11)' : 'rgb(21, 22, 27)';
    if (cs.backdropFilter !== 'none') bad.push(`backdrop-filter ${cs.backdropFilter}`);
    if (cs.webkitBackdropFilter && cs.webkitBackdropFilter !== 'none') bad.push(`-webkit-backdrop-filter ${cs.webkitBackdropFilter}`);
    if (cs.backgroundColor !== want) bad.push(`background ${cs.backgroundColor}, want ${want}`);
    if (cs.backgroundImage !== 'none') bad.push('background-image kept');
    if (bad.length) out.push(`${s.tagName.toLowerCase()}.${[...s.classList].slice(0, 3).join('.')}: ${bad.join(', ')}`);
  }
  return out;
}

const overflow = () => ({ doc: document.documentElement.scrollWidth, body: document.body.scrollWidth, w: innerWidth });

/* ---- node side ---- */

async function open(browser, a, route, w, { reduced, csp, fonts }) {
  const ctx = await B.context(browser, { viewport: { width: w, height: heightFor(w) }, reducedMotion: reduced ? 'reduce' : 'no-preference' });
  await ctx.addInitScript(initProbes);
  // D-05: withhold every font file for `fonts` ms, then release it, so the swap happens late and is measured.
  if (fonts) await ctx.route('**/*.woff2', async (r) => { await new Promise((x) => setTimeout(x, fonts)); await r.continue().catch(() => {}); });
  const page = await ctx.newPage();
  const consoleCsp = [];
  page.on('console', (m) => { if (m.type() === 'error' && /content security policy/i.test(m.text())) consoleCsp.push(m.text().slice(0, 120)); });
  const resp = await page.goto(a.base + route, { waitUntil: 'load' });
  const status = resp ? resp.status() : 0;
  if (status >= 400 && !(status === 404 && route === '/no-such-page')) throw new Error(`${route} answered ${status}`);
  await B.rest(page, fonts ? fonts + 1500 : csp ? 5500 : 1500);
  return { ctx, page, consoleCsp };
}

// One route at one width, no-preference. Returns [ok, message] pairs.
async function widthRun(browser, a, route, w) {
  const res = [];
  const at = `${route} ${w}x${heightFor(w)}`;
  const t = (ok, msg) => res.push([ok, `${at}: ${msg}`]);
  const { ctx, page, consoleCsp } = await open(browser, a, route, w, { reduced: false, csp: true });
  const deep = DEEP.includes(w);

  const running = await page.evaluate(() => document.getAnimations().filter((x) => x.timeline === document.timeline && x.playState === 'running').map((x) => x.animationName || x.constructor.name));
  t(running.length === 0, `no running time-based animation at rest (${running.length}${running.length ? `: ${running.slice(0, 4).join(', ')}` : ''})`);

  if (route === '/' && w === 320) {
    const m = await page.evaluate(() => { const c = document.querySelector('.hero-cta'), h = document.querySelector('h1'); return { cta: c ? c.getBoundingClientRect().bottom : null, hs: h ? h.scrollWidth : null, hc: h ? h.clientWidth : null }; });
    t(m.cta !== null && m.cta <= 720, `hero CTA bottom ${m.cta === null ? 'missing' : Math.round(m.cta)}px, at most 720 (D-11)`);
    t(m.hs !== null && m.hs <= m.hc, `h1 does not clip (scrollWidth ${m.hs}, clientWidth ${m.hc})`);
  }
  if (route === '/' && deep) {
    const l = await page.evaluate(() => window.__lcp);
    t(!!l && (l.tag === 'H1' || (l.tag === 'IMG' && /ev-cover/.test(l.url))), `LCP element is the ev-cover img or the masthead h1 (got ${l ? `${l.tag}${l.url ? ` ${l.url.split('/').pop()}` : ''}` : 'none'})`);
  }

  if (route === '/' && w === 1440) {
    const top = await page.evaluate(foldTop);
    t(foldOk(top), `fold: ev-cover plate top ${top === null ? 'missing' : `${Math.round(top)}px`}, at most ${FOLD} (D-14)`);
  }

  if (deep) {
    const sc = await page.evaluate((s) => document.querySelectorAll(s).length, SEL);
    t(sc > 0, `${sc} glass surface(s) found`);
    const seen = new Set();
    const report = (v, when) => { const k = `${v.kind}|${v.el}|${v.detail}`; if (seen.has(k)) return; seen.add(k); t(false, `structure (${when}) ${v.kind}: ${v.el} ${v.detail}`); };
    (await page.evaluate(structure, { sel: SEL })).forEach((v) => report(v, 'at rest'));
    for (let i = 0; i < sc; i++) {
      await page.evaluate(([s, n]) => document.querySelectorAll(s)[n].scrollIntoView({ block: 'center', behavior: 'instant' }), [SEL, i]);
      (await page.evaluate(structure, { sel: SEL, only: i })).forEach((v) => report(v, 'scrolled in'));
    }
    if (!seen.size) t(true, `structure: no nesting, no backdrop-breaking ancestor, no fading keyframes on ${sc} surface(s)`);
    const b = await page.evaluate(budget, SEL);
    const cap = blurCap(w);
    t(b.maxCount <= cap, `blurred surfaces in view at most ${b.maxCount} of ${cap}`);
    t(b.maxArea <= 1.5, `blurred area ${b.maxArea.toFixed(2)} of viewport, at most 1.5`);
    t(b.maxBlur <= 32, `blur radius ${b.maxBlur}px, at most 32`);
    t(b.maxTall <= 1.5, `tallest blurred surface ${b.maxTall.toFixed(2)} viewports, at most 1.5`);
  }

  const o = await page.evaluate(overflow);
  t(o.doc <= o.w && o.body <= o.w, `no horizontal scroll (document ${o.doc}, body ${o.body}, window ${o.w})`);
  const p = await page.evaluate(() => ({ cls: window.__cls, csp: window.__csp }));
  t(p.cls === 0, `layout shift ${p.cls}`);
  t(p.csp === 0 && consoleCsp.length === 0, `no CSP violation (${p.csp} events, ${consoleCsp.length} console errors)`);
  await ctx.close();
  return res;
}

// Reduced motion: no animation object may exist at any start state.
async function reducedRun(browser, a, route, w) {
  const at = `${route} ${w}x${heightFor(w)} reduced motion`;
  const { ctx, page } = await open(browser, a, route, w, { reduced: true, csp: false });
  const first = await page.evaluate(() => document.getAnimations().map((x) => x.animationName || x.constructor.name));
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' }));
  await page.waitForTimeout(300);
  const later = await page.evaluate(() => document.getAnimations().map((x) => x.animationName || x.constructor.name));
  await ctx.close();
  const n = first.length + later.length;
  return [[n === 0, `${at}: getAnimations() empty (${n}${n ? `: ${[...first, ...later].slice(0, 4).join(', ')}` : ''})`]];
}

// D-07: with prefers-reduced-transparency, then prefers-contrast, every glass surface is dense and unblurred.
async function denseRun(browser, a, route, w) {
  const res = [];
  const { ctx, page } = await open(browser, a, route, w, { reduced: false, csp: false });
  for (const [name, value, query] of [['prefers-reduced-transparency', 'reduce', '(prefers-reduced-transparency: reduce)'], ['prefers-contrast', 'more', '(prefers-contrast: more)']]) {
    const at = `${route} ${w}x${heightFor(w)} ${name}: ${value}`;
    await B.emulateMedia(page, []); // features reset between passes
    await B.emulateMedia(page, [{ name, value }]);
    const on = await page.evaluate((q) => matchMedia(q).matches, query);
    const n = await page.evaluate((s) => document.querySelectorAll(s).length, SEL);
    const bad = await page.evaluate(denseProbe, SEL);
    res.push([on, `${at}: emulation took effect`]);
    res.push([n > 0 && bad.length === 0, `${at}: dense fallback on ${n} glass surface(s)${bad.length ? `: ${bad.join('; ')}` : ''}`]);
  }
  await ctx.close();
  return res;
}

// D-05: fonts withheld 3 s and then released must not shift the layout at all.
async function fontSwapRun(browser, a, route, w) {
  const { ctx, page } = await open(browser, a, route, w, { reduced: false, csp: false, fonts: 3000 });
  const cls = await page.evaluate(() => window.__cls);
  await ctx.close();
  return [[swapOk(cls), `${route} ${w}x${heightFor(w)}: font swap: layout shift ${cls} with fonts withheld 3 s (at most ${SWAP_CLS_MAX})`]];
}

/* ---- self-check ---- */

const SELF_HTML = `<!doctype html><meta charset="utf-8"><style>
body { margin: 0; font: 14px sans-serif; }
.glass-1, .glass-2, .glass-3 { backdrop-filter: blur(24px); min-height: 30px; margin: 6px; }
</style>
<div style="opacity: .99"><div id="sa" class="glass-2">a: opacity ancestor</div></div>
<div id="sb" class="glass-2">b outer<div id="sb-in" class="glass-1">b inner</div></div>
<div id="sc" style="width: 120vw; height: 10px; background: #ccc"></div>
<div style="position: relative; height: 60px"><div style="position: absolute; inset: 0; background: #c33"></div></div>
<div id="sd" class="glass-2">d clean</div>`;

const SELF_BLUR = `<!doctype html><meta charset="utf-8"><style>
body { margin: 0; } .glass-2 { backdrop-filter: blur(24px); height: 40px; margin: 6px; }
</style><div class="glass-2"></div><div class="glass-2"></div><div class="glass-2"></div><div class="glass-2"></div>`;

const SELF_FOLD = (y) => `<!doctype html><meta charset="utf-8"><style>body { margin: 0; }</style>
<div class="ch-hero"><div style="height: ${y}px"></div><figure class="plate plate-a" style="margin: 0; height: 300px"></figure></div>`;

// #g-ignore keeps its blur and tint under the media feature; #g-obey drops to none over #15161b; #g-rail is .glass-1 on ink.
const SELF_DENSE = `<!doctype html><meta charset="utf-8"><style>
.glass-1, .glass-2 { backdrop-filter: blur(24px); background: rgb(10 11 14 / .84); min-height: 30px; margin: 6px; }
@media (prefers-reduced-transparency: reduce), (prefers-contrast: more) {
  #g-obey { backdrop-filter: none; background: #15161b; }
  #g-rail { backdrop-filter: none; background: #08080b; }
}
</style><div id="g-ignore" class="glass-2">ignores the feature</div><div id="g-obey" class="glass-2">obeys</div><div id="g-rail" class="glass-1">rail</div>`;

async function selfCheck() {
  const browser = await B.launch();
  const ctx = await B.context(browser, { viewport: { width: 500, height: 600 } });
  const page = await ctx.newPage();
  await page.setContent(SELF_HTML);
  const v = await page.evaluate(structure, { sel: SEL });
  const o = await page.evaluate(overflow);
  const found = v.map((x) => `${x.kind} ${x.el}`);
  const planted = [];
  const want = [['backdrop-breaking ancestor', (x) => x.kind === 'ancestor' && x.el.includes('#sa')], ['nesting', (x) => x.kind === 'nesting' && x.el.includes('#sb-in')]];
  const bad = [];
  for (const [label, f] of want) { const m = v.filter(f); if (m.length === 1) planted.push(`${label} (${m[0].el})`); else bad.push(`${label}: ${m.length} reports, want 1`); }
  if (o.doc > o.w) planted.push(`horizontal overflow (document ${o.doc} > window ${o.w})`); else bad.push('horizontal overflow not reported');
  if (v.length !== 2) bad.push(`want exactly 2 structure reports (the clean surfaces #sd and #sb must pass), got ${v.length}: ${found.join('; ')}`);

  // D-07 blur cap: four blurred surfaces fail at 390 (cap 3) and pass at 1440 (cap 4).
  for (const [w, shouldPass] of [[390, false], [1440, true]]) {
    await page.setViewportSize({ width: w, height: heightFor(w) });
    await page.setContent(SELF_BLUR);
    const b = await page.evaluate(budget, SEL);
    const ok = b.maxCount <= blurCap(w);
    if (ok === shouldPass) planted.push(`blur cap ${w}: ${b.maxCount} surfaces ${ok ? 'pass' : 'fail'} cap ${blurCap(w)}`); else bad.push(`blur cap ${w}: ${b.maxCount} surfaces judged ${ok ? 'pass' : 'fail'}, want ${shouldPass ? 'pass' : 'fail'}`);
  }

  // D-14 fold: a plate at y = 760 fails, one at 600 passes (1440x900).
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const [y, shouldPass] of [[760, false], [600, true]]) {
    await page.setContent(SELF_FOLD(y));
    const top = await page.evaluate(foldTop);
    const ok = foldOk(top);
    if (ok === shouldPass) planted.push(`fold: plate at ${top}px ${ok ? 'pass' : 'fail'}`); else bad.push(`fold: plate at ${top}px judged ${ok ? 'pass' : 'fail'}, want ${shouldPass ? 'pass' : 'fail'}`);
  }

  // D-07 dense fallback: only #g-ignore may be reported, under each media feature.
  await page.setContent(SELF_DENSE);
  for (const [name, value, q] of [['prefers-reduced-transparency', 'reduce', '(prefers-reduced-transparency: reduce)'], ['prefers-contrast', 'more', '(prefers-contrast: more)']]) {
    await B.emulateMedia(page, []);
    await B.emulateMedia(page, [{ name, value }]);
    const on = await page.evaluate((x) => matchMedia(x).matches, q);
    const d = await page.evaluate(denseProbe, SEL);
    if (on && d.length === 1 && d[0].includes('glass-2') && /backdrop-filter/.test(d[0])) planted.push(`dense fallback (${name}): only the surface that ignores the feature is reported`);
    else bad.push(`dense fallback (${name}): emulation ${on}, reports ${JSON.stringify(d)}, want exactly the ignoring surface`);
  }
  // D-05 font swap: a re-wrapped heading (0.05 at 1440 before the fix) fails, a settled page passes.
  if (!swapOk(0.0511) && !swapOk(0.0025) && swapOk(0) && swapOk(0.0004)) planted.push('font swap: 0.0511 and 0.0025 fail, 0 and 0.0004 pass'); else bad.push('font swap judge');
  await browser.close();

  console.log(`  planted violations reported: ${planted.join('; ')}`);
  if (bad.length) { for (const m of bad) console.log(`MISMATCH: ${m}`); process.exitCode = 1; return; }
  console.log('SELF-CHECK OK');
}

/* ---- real run ---- */

async function run(a) {
  const routes = a.routes || ['/'];
  const r = B.reporter('LAYOUT');
  console.log('note: the CSP check is meaningful only against the built site served by wrangler dev; astro dev sends no CSP.');
  const browser = await B.launch();
  for (const route of routes) {
    const jobs = [...WIDTHS.map((w) => widthRun(browser, a, route, w)), ...DEEP.map((w) => reducedRun(browser, a, route, w)),
      ...(route === '/' ? DEEP.flatMap((w) => [denseRun(browser, a, route, w), fontSwapRun(browser, a, route, w)]) : [])];
    const out = await Promise.allSettled(jobs);
    for (const o of out) {
      if (o.status === 'rejected') { r.fail(`${route}: ${o.reason && o.reason.message}`); continue; }
      for (const [ok, msg] of o.value) r.check(ok, msg);
    }
  }
  await browser.close();
  r.summary();
}

(async () => {
  const a = B.args(process.argv.slice(2));
  if (a.selfCheck) await selfCheck(); else await run(a);
})().catch((e) => { console.error(`FAIL: ${e.message}`); process.exit(1); });
