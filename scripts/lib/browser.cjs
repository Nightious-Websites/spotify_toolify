'use strict';
// Shared helpers for the glass verification scripts (glass-contrast, glass-layout, glass-scroll).
// Local verification only: drives a headless chromium against localhost or a synthetic page, no network
// beyond that, and writes nothing outside an output directory the caller names.
const fs = require('fs');
const os = require('os');
const path = require('path');

// playwright-core: PLAYWRIGHT_CORE (a package dir), then the repo, then the newest copy in the npx cache.
// No dependency is added to package.json; the same cache the earlier probe scripts used.
function resolvePlaywright() {
  const tried = [];
  if (process.env.PLAYWRIGHT_CORE) {
    try { return require(process.env.PLAYWRIGHT_CORE); } catch (e) { tried.push(`PLAYWRIGHT_CORE=${process.env.PLAYWRIGHT_CORE}`); }
  }
  try { return require('playwright-core'); } catch (e) { tried.push('require("playwright-core")'); }
  const npx = path.join(os.homedir(), '.npm', '_npx');
  let best = null;
  try {
    for (const d of fs.readdirSync(npx)) {
      const p = path.join(npx, d, 'node_modules', 'playwright-core');
      if (!fs.existsSync(p)) continue;
      const t = fs.statSync(p).mtimeMs;
      if (!best || t > best.t) best = { p, t };
    }
  } catch (e) { /* no npx cache */ }
  if (best) return require(best.p);
  throw new Error(`playwright-core not found (tried ${tried.join(', ') || 'nothing'}, then ~/.npm/_npx). Set PLAYWRIGHT_CORE to the package dir and CHROMIUM_EXE to a chromium binary.`);
}

// chromium: CHROMIUM_EXE, else the highest-revision cached headless shell. playwright-core expects its own
// revision, which is usually not the cached one, so executablePath is always passed (see launch).
function chromiumPath() {
  if (process.env.CHROMIUM_EXE) return process.env.CHROMIUM_EXE;
  const root = path.join(os.homedir(), '.cache', 'ms-playwright');
  let revs = [];
  try { revs = fs.readdirSync(root).map((d) => /^chromium_headless_shell-(\d+)$/.exec(d)).filter(Boolean); } catch (e) { /* none */ }
  revs.sort((a, b) => Number(b[1]) - Number(a[1]));
  for (const m of revs) {
    const exe = path.join(root, m[0], 'chrome-headless-shell-linux64', 'chrome-headless-shell');
    if (fs.existsSync(exe)) return exe;
  }
  throw new Error('No chromium found. Set CHROMIUM_EXE, or cache a headless shell under ~/.cache/ms-playwright.');
}

function args(argv) {
  const a = { base: 'http://localhost:4321', routes: null, wave: 'A', selfCheck: false, frames: null, checks: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    const v = () => { if (i + 1 >= argv.length) throw new Error(`${k} needs a value`); return argv[++i]; };
    if (k === '--base') a.base = v().replace(/\/$/, '');
    else if (k === '--routes') a.routes = v().split(',').filter(Boolean);
    else if (k === '--wave') { a.wave = v().toUpperCase(); if (a.wave !== 'A' && a.wave !== 'B') throw new Error('--wave must be A or B'); }
    else if (k === '--self-check') a.selfCheck = true;
    else if (k === '--frames') a.frames = v();
    else if (k === '--checks') a.checks = v().split(',').filter(Boolean);
    else throw new Error(`unknown argument ${k}`);
  }
  return a;
}

async function launch() {
  const { chromium } = resolvePlaywright();
  return chromium.launch({ executablePath: chromiumPath() });
}

// `cookie` (`name=value`, or FINDER_COOKIE in the environment) is added for `base` (or FINDER_BASE) so a render script can load a signed-in
// finder page; the glass suite sets both only for its signed-in pass. Nothing else changes for callers that pass neither.
// `locale` (a BCP 47 tag, e.g. en-XA) becomes the context's Accept-Language, so the finder resolves that locale for a signed-out request.
async function context(browser, { viewport, reducedMotion, bypassCSP, forcedColors, cookie, base, locale } = {}) {
  const o = { viewport: viewport || { width: 1280, height: 900 } };
  if (locale) o.locale = locale;
  if (reducedMotion) o.reducedMotion = reducedMotion;
  if (bypassCSP) o.bypassCSP = true;
  if (forcedColors) o.forcedColors = forcedColors;
  const ctx = await browser.newContext(o);
  const pair = cookie || process.env.FINDER_COOKIE;
  if (pair) {
    const url = base || process.env.FINDER_BASE;
    if (!url) throw new Error('a finder cookie needs a base URL (the base option or FINDER_BASE)');
    const i = pair.indexOf('=');
    await ctx.addCookies([{ name: pair.slice(0, i), value: pair.slice(i + 1), url }]);
  }
  return ctx;
}

// Playwright's context cannot emulate prefers-reduced-transparency or prefers-contrast; CDP can. Replaces the page's
// whole emulated-feature list, so pass [] to reset. features: [{ name, value }].
async function emulateMedia(page, features) {
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setEmulatedMedia', { features });
}

// Rest wait: the page's entry animations and the hero's one-shot motion are over after about 5 s.
const rest = (page, ms = 5500) => page.waitForTimeout(ms);

// WCAG 2.x relative luminance and contrast, sRGB.
const lin = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lum = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

// Decode a PNG buffer inside a page (createImageBitmap + OffscreenCanvas), so there is no image dependency.
// Returns { width, height, data } with data an RGBA Buffer. Use a page whose CSP allows script evaluation
// (page.evaluate always runs; the decode touches no network).
async function decodePng(page, buffer) {
  const r = await page.evaluate(async (b64) => {
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const bmp = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const c = new OffscreenCanvas(bmp.width, bmp.height);
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(bmp, 0, 0);
    const d = x.getImageData(0, 0, bmp.width, bmp.height).data;
    let s = '';
    for (let i = 0; i < d.length; i += 0x8000) s += String.fromCharCode.apply(null, d.subarray(i, i + 0x8000));
    return { width: bmp.width, height: bmp.height, b64: btoa(s) };
  }, buffer.toString('base64'));
  return { width: r.width, height: r.height, data: Buffer.from(r.b64, 'base64') };
}

// Platform-green pixels: hue 125-160 degrees, S > 0.45, V > 0.35 (D-07). rect = { x, y, w, h } in image px.
function greenCount(img, rect) {
  const x0 = Math.max(0, Math.floor(rect ? rect.x : 0));
  const y0 = Math.max(0, Math.floor(rect ? rect.y : 0));
  const x1 = Math.min(img.width, Math.ceil(rect ? rect.x + rect.w : img.width));
  const y1 = Math.min(img.height, Math.ceil(rect ? rect.y + rect.h : img.height));
  let n = 0, total = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * img.width + x) * 4;
      const r = img.data[i] / 255, g = img.data[i + 1] / 255, b = img.data[i + 2] / 255;
      const mx = Math.max(r, g, b), mn = Math.min(r, g, b), d = mx - mn;
      total++;
      if (d === 0 || mx <= 0.35 || d / mx <= 0.45) continue;
      let h;
      if (mx === r) h = ((g - b) / d) % 6; else if (mx === g) h = (b - r) / d + 2; else h = (r - g) / d + 4;
      h = ((h * 60) + 360) % 360;
      if (h >= 125 && h <= 160) n++;
    }
  }
  return { n, total };
}
const greenShare = (img, rect) => { const { n, total } = greenCount(img, rect); return total ? n / total : 0; };

// Min and max luminance pixel inside rect, as { min: {rgb, l}, max: {rgb, l} }.
function extremes(img, rect) {
  const x0 = Math.max(0, Math.floor(rect.x)), y0 = Math.max(0, Math.floor(rect.y));
  const x1 = Math.min(img.width, Math.ceil(rect.x + rect.w)), y1 = Math.min(img.height, Math.ceil(rect.y + rect.h));
  let lo = null, hi = null;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * img.width + x) * 4;
      const rgb = [img.data[i], img.data[i + 1], img.data[i + 2]];
      const l = lum(rgb);
      if (!lo || l < lo.l) lo = { rgb, l };
      if (!hi || l > hi.l) hi = { rgb, l };
    }
  }
  return lo ? { min: lo, max: hi } : null;
}
const pixelAt = (img, x, y) => {
  x = Math.min(img.width - 1, Math.max(0, Math.round(x))); y = Math.min(img.height - 1, Math.max(0, Math.round(y)));
  const i = (y * img.width + x) * 4;
  return [img.data[i], img.data[i + 1], img.data[i + 2]];
};

// Pass/fail bookkeeping: any fail sets exitCode 1; summary prints the OK line only when nothing failed.
function reporter(name) {
  let fails = 0;
  return {
    pass(msg) { console.log(`PASS: ${msg}`); },
    fail(msg) { fails++; process.exitCode = 1; console.log(`FAIL: ${msg}`); },
    check(ok, msg) { if (ok) this.pass(msg); else this.fail(msg); return ok; },
    get fails() { return fails; },
    summary() {
      if (fails === 0) { console.log(`${name} OK`); return true; }
      console.log(`${name} FAIL (${fails})`);
      process.exitCode = 1;
      return false;
    },
  };
}

module.exports = {
  resolvePlaywright, chromiumPath, args, launch, context, emulateMedia, rest,
  lin, lum, contrast, decodePng, greenCount, greenShare, extremes, pixelAt, reporter,
};
