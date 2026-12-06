'use strict';
// Scroll-stepped motion capture: real wheel scroll in 9 steps through a region's entry, one frame per step. Local verification only.
//   node scripts/motion-capture.cjs <url> <region-selector> <anim-selector> <out-dir> <reduced:0|1> [W H]
// The impeccable motion-capture verb never reports rest on the home page, so this replaces it.
const fs = require('fs'), path = require('path');
const B = require('./lib/browser.cjs');
(async () => {
  const [url, region, animSel, out, reduced, Ws, Hs] = process.argv.slice(2);
  if (!url || !region || !animSel || !out || !['0', '1'].includes(reduced)) {
    console.error('usage: node scripts/motion-capture.cjs <url> <region-selector> <anim-selector> <out-dir> <reduced:0|1> [W H]');
    process.exit(2);
  }
  const W = +Ws || 1440, H = +Hs || 900, red = reduced === '1';
  const outAbs = path.resolve(out); // only ever wipe a capture dir, never an arbitrary path
  if (!/[\\/](\.impeccable[\\/]review|tmp)[\\/]/.test(outAbs + '/')) throw new Error(`refusing to clear ${outAbs}: out-dir must be under .impeccable/review/ or /tmp/`);
  fs.rmSync(out, { recursive: true, force: true }); fs.mkdirSync(out, { recursive: true });
  const browser = await B.launch();
  const ctx = await B.context(browser, { viewport: { width: W, height: H }, reducedMotion: red ? 'reduce' : 'no-preference', bypassCSP: true });
  const page = await ctx.newPage();
  await page.goto(url, { waitUntil: 'load' });
  await page.evaluate(() => { document.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; }); });
  await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight; y += 400) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 80)); } scrollTo(0, 0); });
  await page.evaluate(() => Promise.all([...document.images].map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; })))));
  await page.waitForTimeout(4200); // load-time one-shots (ripple 3.6s + delays) finished: the scroll is judged on its own
  const g = await page.evaluate((sel) => { const e = document.querySelector(sel); const r = e.getBoundingClientRect(); return { top: r.top + scrollY, h: r.height, x: r.left, w: r.width, max: document.documentElement.scrollHeight - innerHeight }; }, region);
  const y0 = Math.max(0, Math.round(g.top - H)), y1 = Math.min(g.max, Math.round(g.top - Math.max(0, (H - g.h) / 2)));
  const N = 9, ys = Array.from({ length: N }, (_, i) => Math.round(y0 + ((y1 - y0) * i) / (N - 1)));
  const frames = [];
  let prev = -1;
  for (const [i, y] of ys.entries()) {
    if (prev < 0) { await page.evaluate((v) => scrollTo({ top: v, behavior: 'instant' }), y); } else { await page.mouse.move(W / 2, H / 2); await page.mouse.wheel(0, y - prev); }
    prev = y;
    await page.waitForTimeout(260);
    const info = await page.evaluate(({ sel, asel }) => {
      const r = document.querySelector(sel).getBoundingClientRect();
      const anims = [];
      for (const a of document.getAnimations()) {
        const t = a.effect && a.effect.target;
        if (!t || !t.matches) continue;
        if (!t.matches(asel) && !t.closest(asel)) continue;
        const p = a.effect.getComputedTiming().progress;
        const cn = t.className && t.className.baseVal !== undefined ? t.className.baseVal : t.className;
        anims.push({ name: a.animationName || a.constructor.name, target: `${t.tagName}.${String(cn).trim().replace(/\s+/g, '.')}`.slice(0, 60), progress: p === null ? null : +p.toFixed(3), timeline: a.timeline && a.timeline.constructor.name });
      }
      return { scrollY: Math.round(scrollY), regionTop: Math.round(r.top), regionVisiblePx: Math.max(0, Math.round(Math.min(innerHeight, r.bottom) - Math.max(0, r.top))), anims };
    }, { sel: region, asel: animSel });
    const phase = i === 0 ? 'before' : i === 1 ? 'first' : i === N - 1 ? 'settled' : i === N - 2 ? 'last' : 'middle';
    const file = `${String(i).padStart(2, '0')}-${phase}-y${info.scrollY}.png`;
    await page.screenshot({ path: path.join(out, file) });
    frames.push({ file: path.join(out, file), phase, ...info });
  }
  await page.waitForTimeout(400);
  const lastRun = await page.evaluate(() => document.getAnimations().filter((a) => a.timeline === document.timeline && a.playState === 'running').length);
  const report = { url, reducedMotion: red, method: 'Real wheel scroll in 9 steps through the region entry (the region rises from below the fold to centred), 260 ms settle per step, full-viewport frame; per-element animation progress read from the Web Animations / ViewTimeline API at each step', region, viewport: `${W}x${H}`, regionBox: { top: Math.round(g.top), height: Math.round(g.h) }, setup: ['load', 'force images eager and decode', 'wait 4.2 s for the load one-shots', `scroll to y=${ys[0]}`], frames, timeBasedAnimationsRunningAtSettled: lastRun, findings: [], limitations: ['Scroll-linked motion is positioned by scroll offset, not time: the frames show progress at fixed offsets, not a recorded video.', 'Wheel steps are 260 ms apart, so inertial scrolling and compositor frame pacing are not measured here (glass-scroll.cjs measures long animation frames separately).', 'The impeccable motion-capture verb was tried first and reports "Page did not reach rest before the interaction" on this page in normal and reduced mode; this script replaces it.'] };
  fs.writeFileSync(path.join(out, 'report.json'), JSON.stringify(report, null, 1));
  fs.writeFileSync(path.join(out, 'index.html'), `<!doctype html><meta charset=utf-8><title>${path.basename(out)}</title><body style="background:#111;color:#eee;font:14px sans-serif">${frames.map((f) => `<figure style="margin:8px;display:inline-block"><img src="${path.basename(f.file)}" width=480><figcaption>${f.phase} y=${f.scrollY} regionTop=${f.regionTop}</figcaption></figure>`).join('')}</body>`);
  await browser.close();
  console.log(out, frames.length, 'frames, time-based animations running at settled:', lastRun);
})();
