'use strict';
// Scroll long-frame gate (D-23) and motion frame capture. Local verification only.
//   node scripts/glass-scroll.cjs --base http://127.0.0.1:PORT [--routes /,/remove]
//   node scripts/glass-scroll.cjs --frames DIR     screenshots every 240px for the motion reviewer, no gate
//   node scripts/glass-scroll.cjs --self-check
// Limit (assumption A3): headless software compositing cannot prove the GPU cost of backdrop blur on a real
// phone. This catches main-thread regressions; the rAF numbers are informational and an on-device scroll
// check belongs to the owner stop.
const fs = require('fs');
const path = require('path');
const B = require('./lib/browser.cjs');

const VIEWPORT = { width: 390, height: 844 };
const LIMIT_MS = 50;

// Installed before page scripts (and again by scrollRun when the page predates it).
function initLoaf() {
  if (window.__loaf) return;
  window.__loaf = [];
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__loaf.push({ start: e.startTime, dur: e.duration }); }).observe({ type: 'long-animation-frame', buffered: true }); } catch (e) { window.__loafUnsupported = true; }
}

// Scroll to the bottom in 60px steps, one animation frame per step, sampling the frame gaps.
async function scrollSteps() {
  const gaps = [];
  const max = Math.max(0, document.documentElement.scrollHeight - innerHeight);
  let last = performance.now();
  for (let y = 0; y <= max; y += 60) {
    window.scrollTo({ top: y, behavior: 'instant' });
    await new Promise((r) => requestAnimationFrame(r));
    const n = performance.now();
    gaps.push(n - last);
    last = n;
  }
  return gaps;
}

const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };

// Returns stats for one already-loaded page: long animation frames after the reset point, and rAF gaps.
async function scrollRun(page) {
  await page.evaluate(initLoaf);
  const t0 = await page.evaluate(() => performance.now()); // reset point: load itself can produce a long frame
  const gaps = await page.evaluate(scrollSteps);
  await page.waitForTimeout(300); // observer delivery is asynchronous
  const loaf = await page.evaluate(() => ({ list: window.__loaf, unsupported: !!window.__loafUnsupported }));
  const mine = loaf.list.filter((e) => e.start >= t0);
  const long = mine.filter((e) => e.dur > LIMIT_MS);
  return { steps: gaps.length, p50: pct(gaps, 0.5), p95: pct(gaps, 0.95), max: Math.max(0, ...gaps), gapsOver: gaps.filter((g) => g > LIMIT_MS).length, long: long.length, longMax: Math.max(0, ...long.map((e) => e.dur)), unsupported: loaf.unsupported };
}

async function selfCheck() {
  const browser = await B.launch();
  const tall = (script) => `<!doctype html><meta charset="utf-8"><body style="margin:0"><div style="height:6000px;background:linear-gradient(#ccc,#333)"></div><script>${script}</script>`;
  const busy = tall('let once = false; addEventListener("scroll", () => { if (once) return; once = true; const t = performance.now(); while (performance.now() - t < 120); });');
  const results = {};
  for (const [name, html] of [['busy', busy], ['clean', tall('')]]) {
    const ctx = await B.context(browser, { viewport: VIEWPORT });
    await ctx.addInitScript(initLoaf);
    const page = await ctx.newPage();
    await page.setContent(html);
    results[name] = await scrollRun(page);
    await ctx.close();
  }
  await browser.close();
  console.log(`  busy page: ${results.busy.long} long animation frame(s) over ${LIMIT_MS} ms, max ${results.busy.longMax.toFixed(0)} ms`);
  console.log(`  clean page: ${results.clean.long} long animation frame(s) over ${LIMIT_MS} ms`);
  const bad = [];
  if (results.busy.unsupported) bad.push('long-animation-frame is not supported by this chromium');
  if (results.busy.long < 1) bad.push('the planted 120 ms scroll handler was not reported');
  if (results.clean.long !== 0) bad.push('the clean page reported a long animation frame');
  if (bad.length) { for (const m of bad) console.log(`MISMATCH: ${m}`); process.exitCode = 1; return; }
  console.log('SELF-CHECK OK');
}

async function load(browser, a, route, { throttle }) {
  const ctx = await B.context(browser, { viewport: VIEWPORT });
  await ctx.addInitScript(initLoaf);
  const page = await ctx.newPage();
  if (throttle) await (await ctx.newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const resp = await page.goto(a.base + route, { waitUntil: 'load' });
  if (!resp || resp.status() >= 400) throw new Error(`${route} answered ${resp && resp.status()}`);
  await B.rest(page, 5500);
  return { ctx, page };
}

async function run(a) {
  const routes = a.routes || ['/'];
  const browser = await B.launch();
  const r = B.reporter('SCROLL');
  if (a.frames) {
    fs.mkdirSync(a.frames, { recursive: true });
    let n = 0;
    for (const route of routes) {
      const { ctx, page } = await load(browser, a, route, { throttle: false });
      const max = await page.evaluate(() => Math.max(0, document.documentElement.scrollHeight - innerHeight));
      const slug = route === '/' ? 'home' : route.replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '');
      for (let y = 0; y <= max; y += 240) {
        await page.evaluate((t) => window.scrollTo({ top: t, behavior: 'instant' }), y);
        await page.waitForTimeout(120);
        await page.screenshot({ path: path.join(a.frames, `${slug}-${String(y).padStart(5, '0')}.png`) });
        n++;
      }
      await ctx.close();
    }
    await browser.close();
    console.log(`FRAMES WRITTEN ${n}`);
    return;
  }
  for (const route of routes) {
    try {
      const { ctx, page } = await load(browser, a, route, { throttle: true });
      const s = await scrollRun(page);
      await ctx.close();
      console.log(`${route} 390x844 4x CPU: ${s.steps} steps, rAF gap p50 ${s.p50.toFixed(1)} ms, p95 ${s.p95.toFixed(1)} ms, max ${s.max.toFixed(1)} ms, ${s.gapsOver} gap(s) over ${LIMIT_MS} ms (informational)`);
      if (s.unsupported) r.fail(`${route}: long-animation-frame is not supported, the gate cannot judge`);
      else r.check(s.long === 0, `${route}: ${s.long} long animation frame(s) over ${LIMIT_MS} ms${s.long ? `, worst ${s.longMax.toFixed(0)} ms` : ''}`);
    } catch (e) { r.fail(`${route}: ${e.message}`); }
  }
  await browser.close();
  r.summary();
}

(async () => {
  const a = B.args(process.argv.slice(2));
  if (a.selfCheck) await selfCheck(); else await run(a);
})().catch((e) => { console.error(`FAIL: ${e.message}`); process.exit(1); });
