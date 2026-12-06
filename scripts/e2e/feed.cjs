'use strict';
// /finder as the signed-in feed in a real browser (02-10). Tracer: ranked, redacted cards from the server, the conflicting value nowhere in the
// HTML or any attribute, no totals, axe clean with the details open. Seeds through scripts/lib/e2e-seed.cjs (real sign-in plus local D1 inserts).
const { seedPosts } = require('../lib/e2e-seed.cjs');

const SENTINEL = 'ZQSENTINEL7781';
// `scope` is a page or a locator.
const text = async (scope, sel) => ((await scope.locator(sel).first().textContent()) ?? '').trim();

// Viewer: Barcelona ES, twin Lisbon PT, twin genre pop. Candidates, in the order the feed must rank them:
// mutual (genre agrees both ways), the sentinel (also mutual, but its genre conflicts both ways, so it ranks below), one way, country only.
const TRACER = [
  { email: 'feed-viewer@example.com', signIn: true, handle: 'Quiet Heron 482', own: { cc: 'ES', city: 'Barcelona', genre: 'jazz' }, twin: { cc: 'PT', city: 'Lisbon', genre: 'pop' } },
  { email: 'feed-mutual@example.com', handle: 'Amber Piano 101', own: { cc: 'PT', city: 'Lisbon', genre: 'pop' }, twin: { cc: 'ES', city: 'Barcelona', genre: 'jazz' } },
  { email: 'feed-sentinel@example.com', handle: 'Dusk Harp 404', own: { cc: 'PT', city: 'Lisbon', genre: SENTINEL }, twin: { cc: 'ES', city: 'Barcelona', genre: SENTINEL } },
  { email: 'feed-oneway@example.com', handle: 'Blue Lute 202', own: { cc: 'PT', city: 'Lisbon' }, twin: { cc: 'ES', city: 'Madrid' } },
  { email: 'feed-country@example.com', handle: 'Coral Oboe 303', own: { cc: 'PT', city: 'Porto' }, twin: { cc: 'ES', city: 'Madrid' } },
];
const ORDER = ['Amber Piano 101', 'Dusk Harp 404', 'Blue Lute 202', 'Coral Oboe 303'];

const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const handles = (page) => page.$$eval('ol.grid > li h2', (hs) => hs.map((h) => h.textContent.trim()));

// The sentinel may not appear in the markup, in any attribute, or in the visible text.
async function noSentinel(t, page, where) {
  t.check(!(await page.content()).toUpperCase().includes(SENTINEL), `${where}: the conflicting value is not in the HTML`);
  const attrs = await page.evaluate((s) => [...document.querySelectorAll('*')].flatMap((e) => [...e.attributes].map((a) => `${a.name}=${a.value}`)).filter((a) => a.toUpperCase().includes(s)), SENTINEL);
  t.check(attrs.length === 0, `${where}: the conflicting value is in no attribute (${attrs})`);
}

async function tracer(t, cookie) {
  for (const [name, viewport] of [['desktop', { width: 1280, height: 900 }], ['phone', { width: 390, height: 844 }]]) {
    const page = await t.page({ cookie, viewport });
    const res = await page.goto(`${t.base}/finder`);
    t.check(res.status() === 200 && (res.headers()['cache-control'] ?? '').includes('no-store'), `${name}: 200 and no-store`);
    t.check((await page.locator('h1').count()) === 1 && (await text(page, 'h1')) === 'Matches', `${name}: one h1, Matches`);
    t.check((await page.locator('meta[name="robots"][content*="noindex"]').count()) === 1, `${name}: noindex`);

    t.check(JSON.stringify(await handles(page)) === JSON.stringify(ORDER), `${name}: ranked order, got ${await handles(page)}`);
    t.check((await text(page, 'ol.grid > li:first-child .direction')) === 'Mutual', `${name}: the first card carries the Mutual badge`);
    t.check((await page.locator('ol.grid > li:first-child .is-mutual').count()) === 1, `${name}: a mutual card is tinted`);
    const oneWay = page.locator('ol.grid > li', { hasText: 'Blue Lute 202' });
    t.check((await text(oneWay, '.direction')) === 'One way' && (await text(oneWay, '.line')) === 'They are close to where your twin was.', `${name}: the one-way card says so`);
    t.check((await text(page.locator('ol.grid > li', { hasText: 'Coral Oboe 303' }), '.where .status')) === 'Country only', `${name}: a country-only location says Country only`);

    const sent = page.locator('ol.grid > li', { hasText: 'Dusk Harp 404' });
    t.check((await sent.locator('.redact').count()) === 1 && (await sent.locator('details').textContent()).includes('Differs (value hidden)'), `${name}: the conflicting row is a redaction bar`);
    t.check((await sent.locator('summary').boundingBox()).height >= 48, `${name}: the summary is a 48px target`);
    await noSentinel(t, page, name);

    const body = await page.innerText('body');
    t.check(!/\d+\s*(matches|results|posts|people)\b/i.test(body) && !/\bpage \d|\bof \d+ pages/i.test(body), `${name}: no total on the page`);
    t.check(await noSideways(page), `${name}: no sideways scroll`);

    await page.$$eval('details', (ds) => ds.forEach((d) => (d.open = true)));
    await t.axe(page, `feed ${name}, details open`);
    await page.context().close();
  }
}

module.exports = async (t) => {
  const seeded = await seedPosts(t, TRACER);
  await tracer(t, seeded['feed-viewer@example.com'].cookie);
};
