'use strict';
// Rendered-pixel contrast gate for glass surfaces (D-16, D-24). Local verification only.
//   node scripts/glass-contrast.cjs --base http://127.0.0.1:PORT --wave A|B [--routes /,/remove]
//   node scripts/glass-contrast.cjs --self-check
// Text and icons are measured against the brightest and darkest rendered pixel under them, with the text
// hidden, so the number is what a reader sees, not what the CSS predicts (RESEARCH Pitfall 3).
const fs = require('fs');
const path = require('path');
const B = require('./lib/browser.cjs');

const VIEWPORTS = [{ width: 320, height: 844 }, { width: 390, height: 844 }, { width: 1440, height: 900 }];
const GREEN_MAX = 0.015; // D-07
const TARGET = { body: 4.5, large: 3, icon: 3, ring: 3 };

// Hide every glyph so the screenshot holds only what sits behind it; SVG icons are hidden by visibility
// (their paint is the icon), text by a transparent colour (a pill keeps its own background).
const hideCss = (sel) => {
  const all = sel.split(',').map((s) => s.trim());
  // Pseudo-elements too: an echo or outline drawn by ::before is a glyph, not a background.
  const t = [...all, ...all.map((s) => `${s} *`), ...all.map((s) => `${s}::before, ${s}::after, ${s} *::before, ${s} *::after`)].join(', ');
  return `${t} { color: transparent !important; transition: none !important; text-shadow: none !important; -webkit-text-stroke: 0 !important; caret-color: transparent !important; }
${all.map((s) => `${s} svg`).join(', ')} { visibility: hidden !important; }`;
};
// The art behind a panel: the surface's own glass layers removed. Green share is judged here, because the
// glass dims whatever is behind it below the V > 0.35 line and would hide a green crop.
const bareCss = (sel) => `${sel} { backdrop-filter: none !important; -webkit-backdrop-filter: none !important; background: none !important; box-shadow: none !important; border-color: transparent !important; }`;

/* ---- in-page functions (serialised by playwright, must be self-contained) ---- */

function collect({ sel, forced }) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = 1;
  const g = cv.getContext('2d', { willReadFrequently: true });
  const norm = (c) => {
    g.fillStyle = '#010203';
    g.fillStyle = c;
    if (g.fillStyle === '#010203') return null;
    g.clearRect(0, 0, 1, 1);
    g.fillRect(0, 0, 1, 1);
    const d = g.getImageData(0, 0, 1, 1).data;
    return [d[0], d[1], d[2], d[3] / 255];
  };
  const bgOf = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const c = norm(getComputedStyle(e).backgroundColor);
      if (c && c[3] > 0) return c;
    }
    return [255, 255, 255, 1];
  };
  const textNodes = (s) => {
    const w = document.createTreeWalker(s, NodeFilter.SHOW_TEXT);
    const out = [];
    let n;
    while ((n = w.nextNode())) if (n.nodeValue.trim() && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName)) out.push(n);
    return out;
  };
  // A rotated or skewed ancestor makes the client rect a loose bounding box that can hold neighbours' pixels.
  const tilted = (el) => {
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.rotate !== 'none') return true;
      if (cs.transform !== 'none') { const m = new DOMMatrixReadOnly(cs.transform); if (Math.abs(m.b) > 1e-3 || Math.abs(m.c) > 1e-3) return true; }
    }
    return false;
  };
  const res = { surfaces: [], items: [] };
  [...document.querySelectorAll(sel)].forEach((s, i) => {
    const r = s.getBoundingClientRect();
    const cls = [...s.classList].slice(0, 3).join('.');
    res.surfaces.push({ i, label: `${s.tagName.toLowerCase()}.${cls}#${s.id || i}`, w: r.width, h: r.height, backdrop: getComputedStyle(s).backdropFilter });
    if (r.width < 1 || r.height < 1) return;
    textNodes(s).forEach((n, ord) => {
      const p = n.parentElement;
      const cs = getComputedStyle(p);
      if (cs.visibility !== 'visible' || cs.display === 'none') return;
      // A closed <details> keeps real boxes for its content (content-visibility: hidden) but paints none, so those boxes overlap whatever sits below.
      if (!p.checkVisibility()) return;
      // Visually hidden text (.sr-only: a 1px clipped box) paints no glyph, so there is no pixel to judge.
      const pb = p.getBoundingClientRect();
      if (p.closest('.sr-only') || pb.width < 2 || pb.height < 2) return;
      const rg = document.createRange();
      rg.selectNodeContents(n);
      if (![...rg.getClientRects()].some((q) => q.width >= 2 && q.height >= 2)) return;
      const color = norm(cs.color);
      if (!color || color[3] === 0) return;
      const size = parseFloat(cs.fontSize), weight = Number(cs.fontWeight) || 400;
      const large = size >= 24 || (size >= 18.66 && weight >= 700);
      res.items.push({ s: i, ord, kind: 'text', color, css: cs.color, precise: tilted(p), bg: forced ? bgOf(p) : null, role: `${large ? 'large' : 'body'} ${Math.round(size)}px/${weight} ${p.tagName.toLowerCase()}`, large, text: n.nodeValue.trim().slice(0, 24) });
    });
    [...s.querySelectorAll('svg.icon')].forEach((svg, ord) => {
      const q = svg.getBoundingClientRect();
      if (q.width < 2 || q.height < 2 || getComputedStyle(svg).visibility !== 'visible' || !svg.checkVisibility()) return;
      const d = svg.querySelector('path,circle,rect,line,polyline,polygon') || svg;
      const cs = getComputedStyle(d);
      // Forced colours repaint currentColor with the forced `color`, while getComputedStyle(fill) keeps the authored value.
      const color = (forced && norm(getComputedStyle(svg).color)) || (cs.fill !== 'none' && norm(cs.fill)) || (cs.stroke !== 'none' && norm(cs.stroke)) || norm(getComputedStyle(svg).color);
      if (!color || color[3] === 0) return;
      res.items.push({ s: i, ord, kind: 'icon', color, css: '', precise: tilted(svg), bg: forced ? bgOf(svg.parentElement) : null, role: 'icon', large: false, text: 'svg.icon' });
    });
  });
  return res;
}

function geom({ sel, s, wanted }) {
  const el = document.querySelectorAll(sel)[s];
  const rect = (q) => ({ x: q.left, y: q.top, w: q.width, h: q.height });
  const textNodes = (root) => {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const out = [];
    let n;
    while ((n = w.nextNode())) if (n.nodeValue.trim() && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName)) out.push(n);
    return out;
  };
  const tn = textNodes(el), icons = [...el.querySelectorAll('svg.icon')];
  const items = wanted.map((w) => {
    if (w.kind === 'icon') return [rect(icons[w.ord].getBoundingClientRect())];
    const rg = document.createRange();
    rg.selectNodeContents(tn[w.ord]);
    return [...rg.getClientRects()].filter((q) => q.width >= 2 && q.height >= 2).map(rect);
  });
  // A sticky or fixed rail paints over whatever scrolls under it; pixels there are the rail's, not the surface's.
  const rail = [...document.querySelectorAll('.glass-1')].find((e) => /^(sticky|fixed)$/.test(getComputedStyle(e).position));
  const lid = rail && !rail.contains(el) && !el.contains(rail) ? rail.getBoundingClientRect().bottom : 0;
  return { sy: scrollY, W: innerWidth, H: innerHeight, lid, surface: rect(el.getBoundingClientRect()), items };
}

// Show one item's glyphs (inline !important beats the hide sheet) so a visible/hidden pair isolates them.
function showItem({ sel, s, ord, kind, css, on }) {
  const el = document.querySelectorAll(sel)[s];
  let t, prop, val;
  if (kind === 'icon') { t = el.querySelectorAll('svg.icon')[ord]; prop = 'visibility'; val = 'visible'; }
  else {
    const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    const out = [];
    let n;
    while ((n = w.nextNode())) if (n.nodeValue.trim() && !/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentElement.tagName)) out.push(n);
    t = out[ord].parentElement; prop = 'color'; val = css;
  }
  if (on) t.style.setProperty(prop, val, 'important'); else t.style.removeProperty(prop);
}

const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
// Colour transitions are kept under reduced motion; wait them out so a glyph colour is read at rest, not mid-fade.
const quiet = async () => {
  const frame = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  await frame();
  await Promise.all(document.getAnimations().filter((a) => a instanceof CSSTransition).map((a) => a.finished.catch(() => {})));
  await frame();
};

/* ---- node side ---- */

const hex = (c) => `#${c.slice(0, 3).map((v) => v.toString(16).padStart(2, '0')).join('')}${c[3] < 1 ? `@${c[3].toFixed(2)}` : ''}`;
const over = (c, p) => [0, 1, 2].map((k) => c[3] * c[k] + (1 - c[3]) * p[k]);
const inter = (r, W, H, lid = 0) => {
  const x0 = Math.max(0, r.x), y0 = Math.max(lid, r.y), x1 = Math.min(W, r.x + r.w), y1 = Math.min(H, r.y + r.h);
  return Math.max(0, x1 - x0) * Math.max(0, y1 - y0);
};

// Tilted items: the client rect is a loose box, so isolate the item's own glyph pixels instead. Screenshot the
// area with the item hidden and with only it shown; where the two differ is the glyph, and the hidden shot
// there is the background the glyph sits on.
async function glyphExtremes(page, decoder, { sel, s, it, rects, g }) {
  const x0 = Math.max(0, Math.floor(Math.min(...rects.map((r) => r.x))) - 3), y0 = Math.max(0, Math.floor(Math.min(...rects.map((r) => r.y))) - 3);
  const x1 = Math.min(g.W, Math.ceil(Math.max(...rects.map((r) => r.x + r.w))) + 3), y1 = Math.min(g.H, Math.ceil(Math.max(...rects.map((r) => r.y + r.h))) + 3);
  if (x1 <= x0 || y1 <= y0) return {};
  const clip = { x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  const hid = await B.decodePng(decoder, await page.screenshot({ clip }));
  const args = { sel, s, ord: it.ord, kind: it.kind, css: it.css };
  await page.evaluate(showItem, { ...args, on: true });
  await page.evaluate(settle);
  const vis = await B.decodePng(decoder, await page.screenshot({ clip }));
  await page.evaluate(showItem, { ...args, on: false });
  let lo = null, hi = null;
  for (let i = 0; i < hid.data.length; i += 4) {
    if (Math.max(Math.abs(hid.data[i] - vis.data[i]), Math.abs(hid.data[i + 1] - vis.data[i + 1]), Math.abs(hid.data[i + 2] - vis.data[i + 2])) < 48) continue;
    const rgb = [hid.data[i], hid.data[i + 1], hid.data[i + 2]], l = B.lum(rgb);
    if (!lo || l < lo.l) lo = { rgb, l };
    if (!hi || l > hi.l) hi = { rgb, l };
  }
  return { lo, hi };
}

// Measure every surface matched by `sel` on the current page. Returns table rows.
async function measure(page, decoder, { sel, forced, green, tag }) {
  const rows = [];
  const add = (r) => rows.push({ ...tag, ...r });
  await page.evaluate(quiet);
  const meta = await page.evaluate(collect, { sel, forced });
  if (meta.surfaces.length === 0) {
    add({ surface: '(none)', role: 'surfaces present', colour: '-', worst: '-', ratio: '0', target: '>=1', ok: false });
    return rows;
  }
  const label = (s) => meta.surfaces[s].label;

  if (forced) {
    // Forced colours replace author colours with system colours, so the glyphs cannot be hidden and the
    // browser's own colour pair is the thing to judge: computed text colour against the computed background.
    for (const it of meta.items) {
      const ratio = B.contrast(over(it.color, it.bg), it.bg.slice(0, 3));
      const target = it.kind === 'icon' ? TARGET.icon : it.large ? TARGET.large : TARGET.body;
      add({ surface: label(it.s), role: it.role, colour: hex(it.color), worst: hex(it.bg), ratio: ratio.toFixed(2), target: String(target), ok: ratio >= target });
    }
    return rows;
  }

  await page.addStyleTag({ content: hideCss(sel) });
  const bare = await page.addStyleTag({ content: bareCss(sel) });
  await bare.evaluate((e) => { e.disabled = true; });
  const setBare = async (on) => { await bare.evaluate((e, v) => { e.disabled = !v; }, on); await page.evaluate(settle); };
  const shot = async () => B.decodePng(decoder, await page.screenshot());

  for (const sf of meta.surfaces) {
    const items = meta.items.filter((it) => it.s === sf.i);
    if (sf.w < 1 || sf.h < 1) { add({ surface: sf.label, role: 'rendered', colour: '-', worst: '-', ratio: '0x0', target: 'visible', ok: false }); continue; }
    const done = new Set();
    let covered = -Infinity, greenN = 0, greenT = 0;
    const H = await page.evaluate(() => innerHeight);
    const g0 = await page.evaluate(geom, { sel, s: sf.i, wanted: [] });
    const topPage = g0.surface.y + g0.sy;
    const lid0 = g0.lid;
    const stepPx = Math.max(100, H - 100 - lid0);
    const steps = Math.ceil(Math.max(0, sf.h + 48 + lid0 - H) / stepPx) + 1;
    for (let k = 0; k < steps; k++) {
      await page.evaluate(([y]) => window.scrollTo({ top: y, behavior: 'instant' }), [Math.max(0, topPage - 24 - lid0) + k * stepPx]);
      await page.evaluate(settle);
      const todo = items.map((it, n) => ({ it, n })).filter(({ n }) => !done.has(n));
      const g = await page.evaluate(geom, { sel, s: sf.i, wanted: todo.map(({ it }) => ({ kind: it.kind, ord: it.ord })) });
      const img = await shot();
      for (const [j, { it, n }] of todo.entries()) {
        const rects = g.items[j];
        const area = rects.reduce((a, r) => a + r.w * r.h, 0), seen = rects.reduce((a, r) => a + inter(r, g.W, g.H, g.lid), 0);
        if (!rects.length || seen < 0.6 * area) continue; // off screen at this step; a later step may see it
        done.add(n);
        let lo = null, hi = null;
        if (it.precise) ({ lo, hi } = await glyphExtremes(page, decoder, { sel, s: sf.i, it, rects, g }));
        if (!lo) {
          for (const r of rects) {
            const cut = Math.max(0, g.lid - r.y); // the part under the rail is the rail's pixels
            const e = B.extremes(img, { ...r, y: r.y + cut, h: r.h - cut });
            if (!e) continue;
            if (!lo || e.min.l < lo.l) lo = e.min;
            if (!hi || e.max.l > hi.l) hi = e.max;
          }
        }
        if (!lo) continue;
        const worst = (p) => B.contrast(over(it.color, p.rgb), p.rgb);
        const a = worst(lo), b = worst(hi);
        const ratio = Math.min(a, b), px = a <= b ? lo.rgb : hi.rgb;
        const target = it.kind === 'icon' ? TARGET.icon : it.large ? TARGET.large : TARGET.body;
        add({ surface: sf.label, role: `${it.role}${it.precise ? ' (glyph pixels)' : ''} "${it.text}"`, colour: hex(it.color), worst: hex([...px, 1]), ratio: ratio.toFixed(2), target: String(target), ok: ratio >= target });
      }
      if (green) {
        await setBare(true);
        const bimg = await shot();
        await setBare(false);
        const gs = g.surface;
        const top = Math.max(0, gs.y, covered - g.sy), bot = Math.min(g.H, gs.y + gs.h);
        if (bot > top) {
          const c = B.greenCount(bimg, { x: gs.x, y: top, w: gs.w, h: bot - top });
          greenN += c.n; greenT += c.total;
          covered = Math.max(covered, bot + g.sy);
        }
      }
    }
    const unseen = items.length - done.size;
    if (unseen) add({ surface: sf.label, role: `${unseen} item(s) never fully on screen`, colour: '-', worst: '-', ratio: '-', target: '-', ok: true });
    if (green) {
      const share = greenT ? greenN / greenT : 0;
      add({ surface: sf.label, role: 'green share (art behind)', colour: '-', worst: '-', ratio: `${(share * 100).toFixed(2)}%`, target: `<=${GREEN_MAX * 100}%`, ok: share <= GREEN_MAX, share });
    }
  }
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  return rows;
}

// Tab through the page; for each stop inside a surface compare the rendered ring with the glass just
// outside the 6px ink halo (outline 3px at offset 2px, halo 6px, global.css).
async function focusPass(page, decoder, sel, tag) {
  const rows = [];
  await page.evaluate(() => { window.__seen = new WeakSet(); document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
  for (let n = 0; n < 200; n++) {
    await page.keyboard.press('Tab');
    await page.evaluate(quiet);
    const f = await page.evaluate((s) => {
      const el = document.activeElement;
      if (!el || el === document.body) return { stop: true };
      if (window.__seen.has(el)) return { stop: true };
      window.__seen.add(el);
      const inside = el.closest(s);
      if (!inside) return { skip: true };
      // A link that wraps is outlined per line fragment: judge the first fragment, not the box that spans both.
      const q = el.getClientRects()[0] || el.getBoundingClientRect(), cs = getComputedStyle(el);
      return { label: `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} in ${inside.tagName.toLowerCase()}.${[...inside.classList].slice(0, 3).join('.')}`, x: q.left, y: q.top, w: q.width, h: q.height, ow: parseFloat(cs.outlineWidth) || 0, oo: parseFloat(cs.outlineOffset) || 0, os: cs.outlineStyle, W: innerWidth, H: innerHeight };
    }, sel);
    if (f.stop) break;
    if (f.skip) continue;
    if (f.os === 'none' || f.ow === 0) { rows.push({ ...tag, surface: f.label, role: 'focus ring', colour: '-', worst: '-', ratio: 'no outline', target: String(TARGET.ring), ok: false }); continue; }
    const img = await B.decodePng(decoder, await page.screenshot());
    // The glass just outside the halo is judged with the text hidden, as in the other passes: a neighbouring glyph
    // (an inline link inside a sentence) is a text role, measured there, and paints over the halo only past it.
    const hide = await page.addStyleTag({ content: hideCss(sel) });
    await page.evaluate(settle);
    const bg = await B.decodePng(decoder, await page.screenshot());
    await hide.evaluate((e) => e.remove());
    await page.evaluate(quiet);
    const ringD = f.oo + f.ow / 2, outD = Math.max(f.oo + f.ow, 6) + 2;
    const cx = f.x + f.w / 2, cy = f.y + f.h / 2;
    const pts = [
      [cx, f.y - ringD, cx, f.y - outD], [cx, f.y + f.h + ringD, cx, f.y + f.h + outD],
      [f.x - ringD, cy, f.x - outD, cy], [f.x + f.w + ringD, cy, f.x + f.w + outD, cy],
    ].filter(([, y1, x2, y2]) => y1 >= 0 && y1 < f.H && y2 >= 0 && y2 < f.H && x2 >= 0 && x2 < f.W);
    let best = null;
    for (const [rx, ry, ox, oy] of pts) {
      const r = B.pixelAt(img, rx, ry), o = B.pixelAt(bg, ox, oy), c = B.contrast(r, o);
      if (!best || c < best.c) best = { c, r, o };
    }
    if (!best) { rows.push({ ...tag, surface: f.label, role: 'focus ring', colour: '-', worst: '-', ratio: 'off screen', target: String(TARGET.ring), ok: true }); continue; }
    rows.push({ ...tag, surface: f.label, role: 'focus ring', colour: hex([...best.r, 1]), worst: hex([...best.o, 1]), ratio: best.c.toFixed(2), target: String(TARGET.ring), ok: best.c >= TARGET.ring });
  }
  return rows;
}

function printRows(rows) {
  // stdout: every failing row and the lowest-ratio row per surface and pass; the .md file has everything.
  const worst = new Map();
  for (const r of rows) {
    const v = parseFloat(r.ratio);
    if (!Number.isFinite(v) || r.role.startsWith('green')) continue;
    const k = `${r.route}|${r.viewport}|${r.pass}|${r.surface}`;
    if (!worst.has(k) || v < parseFloat(worst.get(k).ratio)) worst.set(k, r);
  }
  const show = new Set([...worst.values(), ...rows.filter((r) => !r.ok || r.role.startsWith('green'))]);
  console.log('| route | viewport | pass | surface | role | colour | worst pixel | ratio | target | result |');
  for (const r of rows) if (show.has(r)) console.log(`| ${[r.route, r.viewport, r.pass, r.surface, r.role, r.colour, r.worst, r.ratio, r.target, r.ok ? 'PASS' : 'FAIL'].join(' | ')} |`);
}

function writeReport(rows, wave) {
  const dir = path.join(__dirname, '..', '.impeccable', 'review', 'glass');
  fs.mkdirSync(dir, { recursive: true });
  const head = '| route | viewport | pass | surface | role | colour | worst pixel | ratio | target | result |\n|---|---|---|---|---|---|---|---|---|---|\n';
  const body = rows.map((r) => `| ${[r.route, r.viewport, r.pass, r.surface, r.role, r.colour, r.worst, r.ratio, r.target, r.ok ? 'PASS' : 'FAIL'].join(' | ')} |`).join('\n');
  const f = path.join(dir, `contrast-${wave.toLowerCase()}${process.env.FINDER_COOKIE ? '-signed-in' : ''}.md`); // the signed-in finder pass keeps its own report
  fs.writeFileSync(f, `# Glass contrast, wave ${wave}\n\n${head}${body}\n`);
  return f;
}

/* ---- self-check: synthetic glass-on-bright page, the RESEARCH Pitfall 3 numbers ---- */

const CARD = 'backdrop-filter: blur(24px) saturate(1.35) brightness(0.5); border-radius: 28px;';
const SELF_HTML = `<!doctype html><meta charset="utf-8"><style>
html, body { margin: 0; background: #e6fbff; }
.card { position: absolute; left: 20px; width: 360px; height: 130px; ${CARD} }
.card p { position: absolute; left: 60px; margin: 0; font: 16px/18px sans-serif; }
#a { top: 20px; background: rgb(6 6 6 / 0.55); }
#b { top: 180px; background: linear-gradient(rgb(255 255 255 / 0.10), transparent 42%), rgb(6 6 6 / 0.55); }
#c { top: 340px; background: rgb(6 6 6 / 0.55); }
#block { position: absolute; left: 20px; top: 340px; width: 360px; height: 130px; background: rgb(40 200 80); }
</style>
<div id="block"></div>
<div id="a" class="card glass-2"><p style="top:20px;color:#fff">white text</p><p style="top:60px;color:#b3b3b3">second text</p><p style="top:95px;color:#b4b4f5">link text</p></div>
<div id="b" class="card glass-2"><p style="top:0;color:#b3b3b3">second text</p></div>
<div id="c" class="card glass-2"><p style="top:50px;color:#fff">white text</p></div>`;

async function selfCheck() {
  const browser = await B.launch();
  const ctx = await B.context(browser, { viewport: { width: 420, height: 500 }, reducedMotion: 'reduce', bypassCSP: true });
  const page = await ctx.newPage();
  const decoder = await (await B.context(browser, {})).newPage();
  await page.setContent(SELF_HTML);
  await page.evaluate(settle);
  const rows = await measure(page, decoder, { sel: '.card', forced: false, green: true, tag: { route: 'synthetic', viewport: '420x500', pass: 'normal' } });
  await browser.close();
  const pick = (id, col) => rows.find((r) => r.surface.endsWith(`#${id}`) && r.colour === col);
  const green = (id) => rows.find((r) => r.surface.endsWith(`#${id}`) && r.role.startsWith('green'));
  const bad = [];
  const near = (name, r, want, tol, wantOk) => {
    const v = r ? parseFloat(r.ratio) : NaN;
    console.log(`  ${name}: measured ${r ? r.ratio : 'missing'} (want ${want} +/- ${tol}, ${wantOk ? 'pass' : 'fail'}) worst pixel ${r ? r.worst : '-'}`);
    if (!(Math.abs(v - want) <= tol)) bad.push(`${name} ${r ? r.ratio : 'missing'} not within ${want} +/- ${tol}`);
    else if (r.ok !== wantOk) bad.push(`${name} should ${wantOk ? 'pass' : 'be reported as a failure'}`);
  };
  near('card A white   ', pick('a', '#ffffff'), 11.3, 0.5, true);
  near('card A #b3b3b3 ', pick('a', '#b3b3b3'), 5.4, 0.4, true);
  near('card A #b4b4f5 ', pick('a', '#b4b4f5'), 5.8, 0.4, true);
  near('card B #b3b3b3 (sheen .10)', pick('b', '#b3b3b3'), 4.0, 0.4, false);
  const gc = green('c'), ga = green('a');
  console.log(`  card C green share: ${gc ? gc.ratio : 'missing'} (want failure above 1.5%); card A ${ga ? ga.ratio : 'missing'} (want pass)`);
  if (!gc || gc.ok) bad.push('card C green share was not reported as a failure');
  if (!ga || !ga.ok) bad.push('card A green share should pass');
  if (bad.length) { for (const m of bad) console.log(`MISMATCH: ${m}`); process.exitCode = 1; return; }
  console.log('SELF-CHECK OK');
}

/* ---- real run ---- */

async function run(a) {
  const routes = a.routes || (a.wave === 'B' ? ['/', '/remove', '/privacy', '/terms', '/no-such-page'] : ['/']);
  const V3 = '.glass-1, .glass-2, .glass-3, .tile, .r-quote, .plate-caption, .ch, .site-footer';
  const sel = a.wave === 'B' ? `${V3}, .panel, .page-head` : V3; // .page-head: the h1 and caption sit on the page glow (plan 14)
  const browser = await B.launch();
  const decoder = await (await B.context(browser, {})).newPage();
  const all = [];
  const go = async (page, route) => {
    const resp = await page.goto(a.base + route, { waitUntil: 'load' });
    if (!resp || (resp.status() >= 400 && !(resp.status() === 404 && route === '/no-such-page'))) throw new Error(`${route} answered ${resp && resp.status()}`);
    await B.rest(page, 2000); // reduced motion: nothing animates, so a short rest is enough
  };
  for (const route of routes) {
    for (const vp of VIEWPORTS) {
      const base = { route, viewport: `${vp.width}x${vp.height}` };
      // (a) normal, plus (d) focus first because focus needs the glyphs visible
      {
        const ctx = await B.context(browser, { viewport: vp, reducedMotion: 'reduce', bypassCSP: true });
        const page = await ctx.newPage();
        await go(page, route);
        all.push(...await focusPass(page, decoder, sel, { ...base, pass: 'focus' }));
        all.push(...await measure(page, decoder, { sel, forced: false, green: true, tag: { ...base, pass: 'normal' } }));
        await ctx.close();
      }
      // (b) dense fallback
      {
        const ctx = await B.context(browser, { viewport: vp, reducedMotion: 'reduce', bypassCSP: true });
        const page = await ctx.newPage();
        const cdp = await ctx.newCDPSession(page);
        await cdp.send('Emulation.setEmulatedMedia', { media: '', features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }, { name: 'prefers-contrast', value: 'more' }] });
        await go(page, route);
        const flat = await page.evaluate((s) => [...document.querySelectorAll(s)].filter((e) => getComputedStyle(e).backdropFilter !== 'none').length, sel);
        all.push({ ...base, pass: 'dense', surface: '(all)', role: 'backdrop-filter none', colour: '-', worst: '-', ratio: `${flat} blurred`, target: '0', ok: flat === 0 });
        all.push(...await measure(page, decoder, { sel, forced: false, green: false, tag: { ...base, pass: 'dense' } }));
        await ctx.close();
      }
      // (c) forced colors
      {
        const ctx = await B.context(browser, { viewport: vp, reducedMotion: 'reduce', bypassCSP: true, forcedColors: 'active' });
        const page = await ctx.newPage();
        await go(page, route);
        const shown = await page.evaluate(() => [...document.querySelectorAll('picture.field')].filter((e) => getComputedStyle(e).display !== 'none').length);
        all.push({ ...base, pass: 'forced', surface: '(all)', role: 'picture.field display none', colour: '-', worst: '-', ratio: `${shown} shown`, target: '0', ok: shown === 0 });
        all.push(...await measure(page, decoder, { sel, forced: true, green: false, tag: { ...base, pass: 'forced' } }));
        await ctx.close();
      }
    }
  }
  await browser.close();
  printRows(all);
  const f = writeReport(all, a.wave);
  const fails = all.filter((r) => !r.ok).length;
  console.log(`report: ${path.relative(process.cwd(), f)} (${all.length} rows)`);
  if (fails) { console.log(`CONTRAST FAIL (${fails})`); process.exitCode = 1; } else console.log('CONTRAST OK');
}

(async () => {
  const a = B.args(process.argv.slice(2));
  if (a.selfCheck) await selfCheck(); else await run(a);
})().catch((e) => { console.error(`FAIL: ${e.message}`); process.exit(1); });
