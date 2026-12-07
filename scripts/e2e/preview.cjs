'use strict';
// Signed-out /finder (the Persuade preview) in a real browser (02-22). Three seeded posts carry sentinel city, clue and contact values: the page,
// every attribute and the visible text must hold none of them, each concealed card only a handle, a posting hour and fixed labels, the page
// must be indexable (canonical, no noindex) and axe clean, and zero posts must give the empty tile. Seeds through scripts/lib/e2e-seed.cjs.
const { spawnSync } = require('node:child_process');
const path = require('node:path');
const { seedPosts, execSql } = require('../lib/e2e-seed.cjs');

// Sentinels sit in every field the preview could be tempted to read. Upper-case letters and digits only: the probe is case-insensitive.
const SENTINELS = ['ZQCITYAAA1', 'ZQGENREBBB2', 'ZQSONGCCC3', 'ZQINSTADDD4', 'ZQARTISTEEE5'];
const HANDLES = ['Preview Heron 611', 'Preview Piano 612', 'Preview Harp 613'];
const POSTED = /^Posted (less than an hour|1 hour|\d+ hours) ago$/;
const ROWS = 'Close to Age as shown Star sign Usually listens';
const LOCKED = 'City and clues hidden until you post.';

const squash = (s) => (s ?? '').replace(/\s+/g, ' ').trim();
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

// Every post that is live now is moved a century into the future (so it is not yet published), and `restore` moves it back.
const park = (t, where = '1=1') => execSql(t, `UPDATE posts SET published_at = strftime('%Y-%m-%dT%H:%M:%fZ', published_at, '+100 years') WHERE published_at < '2100' AND ${where}`);
const restore = (t) => execSql(t, `UPDATE posts SET published_at = strftime('%Y-%m-%dT%H:%M:%fZ', published_at, '-100 years') WHERE published_at > '2100'`);

// The sentinels may not appear in the markup, in any attribute, or in the visible text.
async function noSentinel(t, page, where) {
  const html = (await page.content()).toUpperCase();
  for (const s of SENTINELS) t.check(!html.includes(s), `${where}: ${s} is not in the HTML`);
  const attrs = await page.evaluate((list) => [...document.querySelectorAll('*')].flatMap((e) => [...e.attributes].map((a) => `${a.name}=${a.value}`)).filter((a) => list.some((s) => a.toUpperCase().includes(s))), SENTINELS);
  t.check(attrs.length === 0, `${where}: no sentinel in any attribute (${attrs})`);
}

async function cardsOf(page) {
  return page.$$eval('article.concealed', (els) => els.map((e) => ({ handle: e.querySelector('h3').textContent.trim(), text: [...e.querySelectorAll('h3, .posted, dt, dd, .locked')].map((x) => x.textContent.trim()).filter(Boolean).join(' '), posted: e.querySelector('.posted').textContent.trim() })));
}

async function checkCards(t, page, where, n) {
  const cards = await cardsOf(page);
  t.check(cards.length === n, `${where}: ${n} concealed card(s), got ${cards.length}`);
  for (const c of cards) {
    t.check(HANDLES.includes(c.handle), `${where}: ${c.handle} is a seeded handle`);
    t.check(POSTED.test(c.posted), `${where}: posted line, got "${c.posted}"`);
    t.check(c.text === `${c.handle} ${c.posted} ${ROWS} ${LOCKED}`, `${where}: a card holds only its handle, posted line, fixed labels and the lock line, got "${c.text}"`);
  }
  t.check(new Set(cards.map((c) => c.handle)).size === n, `${where}: no card repeats`);
}

async function signedOut(t, name, viewport) {
  const page = await t.page({ viewport });
  const res = await page.goto(`${t.base}/finder`);
  t.check(res.status() === 200 && (res.headers()['cache-control'] ?? '').includes('no-store'), `${name}: 200 and no-store`);
  t.check(!/noindex/i.test(res.headers()['x-robots-tag'] ?? ''), `${name}: no noindex header`);
  t.check((await page.locator('h1').count()) === 1 && squash(await page.textContent('h1')) === 'Others are looking for their Audio Twin too.', `${name}: one h1`);
  t.check((await page.locator('meta[name="robots"][content*="noindex"]').count()) === 0, `${name}: no noindex meta`);
  t.check((await page.locator('link[rel="canonical"]').count()) === 1 && (await page.getAttribute('link[rel="canonical"]', 'href')).endsWith('/finder'), `${name}: a canonical link to /finder`);
  t.check((await page.title()) === 'Find your Audio Twin | Toolify', `${name}: document title`);
  t.check((await page.locator('section.ch').count()) === 4, `${name}: four chapters`);

  await checkCards(t, page, name, 3);
  await noSentinel(t, page, name);

  // Art: one picture per planned crop, each family once, and the one high-priority image is the header plate.
  const art = await page.$$eval('picture.field', (ps) => ps.map((p) => ({ family: p.dataset.artFamily, src: p.querySelector('img').getAttribute('src').replace(/-\d+\.webp$/, '') })));
  t.check(art.length === 6 && new Set(art.map((a) => a.src)).size === 6 && new Set(art.map((a) => a.family)).size === 6, `${name}: six crops, each once, six families (${art.map((a) => a.src)})`);
  t.check((await page.locator('img[fetchpriority="high"]').count()) === 1 && (await page.getAttribute('img[fetchpriority="high"]', 'src')).includes('/art/ev-cover-'), `${name}: the header plate is the one high-priority image`);

  const body = await page.innerText('body');
  t.check(!/\b\d+\s+(posts|matches|people|members)\b/i.test(body), `${name}: no count on the page`);
  t.check((await page.locator('a.btn-primary[href="/finder/sign-in"]').count()) >= 2, `${name}: the sign-in CTA is in the opener and the gate chapter`);
  t.check(await noSideways(page), `${name}: no sideways scroll`);
  await t.axe(page, `preview ${name}`);
  await page.context().close();
}

// D-24: under reduced motion nothing runs after load; with motion on, only the listed elements animate and nothing loops.
async function motion(t) {
  const still = await t.page({ viewport: { width: 1280, height: 900 }, reducedMotion: 'reduce' });
  await still.goto(`${t.base}/finder`);
  await still.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await still.waitForTimeout(500);
  t.check((await still.evaluate(() => document.getAnimations().length)) === 0, 'reduced motion: no animation is running after load');
  await still.context().close();

  const page = await t.page({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
  await page.goto(`${t.base}/finder`);
  const r = await page.evaluate(() => {
    const own = (sel) => [...document.querySelectorAll(sel)].flatMap((e) => e.getAnimations({ subtree: false }));
    // The h1, the header plate and its image, the glass panel and every ancestor of them never animate.
    const still = ['h1', '.pv-plate', '.pv-plate img', '.gate-panel', '.glass-2', '.pv-open', '.pv-gate', '.pv', '.wrap'].filter((sel) => own(sel).length);
    const looping = document.getAnimations().filter((a) => a.effect.getComputedTiming().iterations === Infinity).length;
    return { total: document.getAnimations().length, still, looping, supported: CSS.supports('(animation-timeline: view()) and (animation-range: entry)') };
  });
  t.check(r.still.length === 0, `motion: these must stay still: ${r.still}`);
  t.check(r.looping === 0, 'motion: nothing loops');
  t.check(!r.supported || r.total > 0, 'motion: with animation-timeline support the preview animates its listed elements');
  await page.context().close();
}

// Signed in without a live post: the gate, the post CTA, the same concealed cards, never the feed (D-09).
async function gate(t) {
  const fresh = await t.signIn('preview-gate@example.com');
  const old = await seedPosts(t, [{
    email: 'preview-expired@example.com',
    signIn: true,
    handle: 'Preview Lute 614',
    own: { cc: 'PT', city: SENTINELS[0], genre: SENTINELS[1], song: SENTINELS[2] },
    twin: { cc: 'ES', city: SENTINELS[0], genre: SENTINELS[1] },
    instagram: SENTINELS[3],
    post: { published_at: new Date(Date.now() - 40 * 86_400_000).toISOString(), expires_at: new Date(Date.now() - 86_400_000).toISOString() },
  }]);
  const variants = [
    ['no post', fresh, 'Post your clues to see matches', 'Write your post'],
    ['expired', old['preview-expired@example.com'].cookie, 'Your post has expired', 'Post again'],
  ];
  for (const [name, cookie, h1, cta] of variants) {
    for (const [vp, viewport] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
      const where = `gate ${name} ${vp}`;
      const page = await t.page({ cookie, viewport });
      const res = await page.goto(`${t.base}/finder`);
      t.check(res.status() === 200 && (res.headers()['cache-control'] ?? '').includes('no-store'), `${where}: 200 and no-store`);
      t.check((await page.locator('h1').count()) === 1 && squash(await page.textContent('h1')) === h1, `${where}: the ${h1} h1`);
      t.check((await page.locator('meta[name="robots"][content*="noindex"]').count()) === 1, `${where}: noindex`);
      t.check((await page.locator('.finder-head a.btn-primary[href="/finder/post"]').count()) === 1 && squash(await page.textContent('.finder-head a.btn-primary')) === cta, `${where}: one post CTA, ${cta}`);
      t.check((await page.locator('.finder-nav a').count()) === 4, `${where}: all four sub-nav links`);
      t.check((await page.locator('ol').count()) === 0 && (await page.locator('.evidence').count()) === 0, `${where}: no feed is rendered`);
      await checkCards(t, page, where, 3);
      await noSentinel(t, page, where);
      t.check(await noSideways(page), `${where}: no sideways scroll`);
      await t.axe(page, where);
      await page.context().close();
    }
  }
}

// The home page keeps its words (the shared sprite and the moved keyframes change no text).
function homeCopy(t) {
  const root = path.join(__dirname, '..', '..');
  const r = spawnSync('python3', ['-I', 'scripts/copy-freeze.py', '--check', '--routes', '/', '--baseline', '.planning/phases/02-free-audio-twin-finder/02-copy-baseline.json'], { cwd: root, encoding: 'utf8' });
  t.check(r.status === 0, `home copy-freeze: ${r.stdout}${r.stderr}`);
}

module.exports = async function preview(t) {
  // The runner's D1 may hold posts from earlier flows: park them so the preview is exactly the three seeded here.
  park(t);
  try {
    await seedPosts(t, HANDLES.map((handle, i) => ({
      email: `preview-${i}@example.com`,
      handle,
      own: { cc: 'PT', city: SENTINELS[0], genre: SENTINELS[1], song: SENTINELS[2], artists: JSON.stringify([SENTINELS[4].toLowerCase()]), artists_display: SENTINELS[4] },
      twin: { cc: 'ES', city: SENTINELS[0], genre: SENTINELS[1] },
      instagram: SENTINELS[3],
    })));

    await signedOut(t, 'desktop', { width: 1280, height: 900 });
    await signedOut(t, 'phone', { width: 390, height: 844 });
    await signedOut(t, 'narrow', { width: 320, height: 640 });
    await motion(t);
    await gate(t);

    // Fewer posts render only those cards, never invented ones; none gives the empty tile with the sign-in CTA; a viewer sees no count either way.
    for (const [n, hide] of [[2, HANDLES[0]], [1, HANDLES[1]], [0, HANDLES[2]]]) {
      park(t, `handle = '${hide}'`);
      const page = await t.page({ viewport: { width: 390, height: 844 } });
      await page.goto(`${t.base}/finder`);
      if (n > 0) await checkCards(t, page, `${n} post(s)`, n);
      else {
        t.check((await page.locator('article.concealed').count()) === 0, 'no posts: no concealed card');
        t.check((await page.locator('h3', { hasText: 'Nobody has posted yet.' }).count()) === 1, 'no posts: the empty tile');
        t.check((await page.locator('.note-tile a.btn-primary[href="/finder/sign-in"]').count()) === 1, 'no posts: the tile carries the sign-in CTA');
        t.check(await noSideways(page), 'no posts: no sideways scroll');
        await t.axe(page, 'preview empty');
      }
      await noSentinel(t, page, `${n} post(s)`);
      await page.context().close();
    }
  } finally {
    restore(t);
  }
  homeCopy(t);
};
