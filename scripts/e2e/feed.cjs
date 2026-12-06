'use strict';
// /finder as the signed-in feed in a real browser (02-10). Tracer: ranked, redacted cards from the server, the conflicting value nowhere in the
// HTML or any attribute, no totals, axe clean with the details open. Seeds through scripts/lib/e2e-seed.cjs (real sign-in plus local D1 inserts).
const { seedPosts, execSql } = require('../lib/e2e-seed.cjs');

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

// Paging and filters: viewer B (Stockholm SE, twin Oslo NO) and 25 candidates the other viewers never see (their countries differ):
// 5 mutual, 5 one way, 15 country only, so the filters give 5, 10 and 15 cards.
const PAGING = [
  { email: 'feed-b@example.com', signIn: true, handle: 'Plum Zither 900', own: { cc: 'SE', city: 'Stockholm' }, twin: { cc: 'NO', city: 'Oslo' } },
  ...Array.from({ length: 25 }, (_, i) => {
    const own = i < 10 ? { cc: 'NO', city: 'Oslo' } : { cc: 'NO', city: 'Bergen' };
    const twin = i < 5 ? { cc: 'SE', city: 'Stockholm' } : i < 10 ? { cc: 'SE', city: 'Gothenburg' } : { cc: 'SE', city: 'Malmo' };
    return { email: `feed-b${i}@example.com`, handle: `Test Card ${String(i).padStart(2, '0')}`, own, twin };
  }),
];

const apply = async (page) => {
  await Promise.all([page.waitForURL((u) => u.searchParams.has('loc') || u.searchParams.has('mutual') || u.pathname === '/finder'), page.click('text=Apply filters')]);
  await page.waitForLoadState('load');
};

async function paging(t, cookie) {
  const page = await t.page({ cookie, viewport: { width: 1280, height: 900 } });
  await page.goto(`${t.base}/finder`);
  const first = await handles(page);
  t.check(first.length === 20, `page 1 has 20 cards, got ${first.length}`);
  const next = page.locator('a[rel="next"]');
  t.check((await next.textContent()).trim() === 'Show the next 20' && (await page.locator('text=That\'s everyone for now.').count()) === 0, 'page 1 ends with Show the next 20');
  const href = await next.getAttribute('href');
  t.check(/^\/finder\?cursor=[^&]+$/.test(href), `the link carries one opaque cursor, got ${href}`);

  await Promise.all([page.waitForURL((u) => u.searchParams.has('cursor')), next.click()]);
  await page.waitForFunction(() => document.activeElement?.id === 'matches-h1', null, { timeout: 5000 }).catch(() => {});
  t.check(await page.evaluate(() => document.activeElement?.id === 'matches-h1'), 'after paging the h1 takes focus');
  const second = await handles(page);
  t.check(second.length === 5 && !second.some((h) => first.includes(h)), `page 2 has the other 5 cards, got ${second.length}`);
  t.check((await page.locator('a[rel="next"]').count()) === 0 && (await text(page, '.paging')).includes("That's everyone for now.") && (await text(page, '.paging')).includes('New posts appear here as people join.'), 'the last page shows the end line');
  t.check((await page.locator('.paging a', { hasText: 'Back to the top' }).getAttribute('href')) === '#matches-h1', 'Back to the top points at the h1');
  await t.axe(page, 'feed end state');

  // A tampered cursor is page 1 again, not an error.
  const bad = href.slice(0, -2) + (href.endsWith('AA') ? 'BB' : 'AA');
  await page.goto(t.base + bad);
  t.check(JSON.stringify(await handles(page)) === JSON.stringify(first), 'a tampered cursor returns page 1');

  // Filters: nothing is sent until Apply.
  await page.goto(`${t.base}/finder`);
  await page.check('input[name="loc"][value="country"]');
  await page.waitForTimeout(400);
  t.check(new URL(page.url()).search === '', 'changing a filter does not submit');
  await apply(page);
  let hs = await handles(page);
  t.check(hs.length === 15 && (await page.$$eval('ol.grid .where .status', (e) => e.every((x) => x.textContent.trim() === 'Country only'))), `Country only gives the 15 country-only cards, got ${hs.length}`);
  t.check((await page.locator('a', { hasText: 'Clear filters' }).count()) === 1 && (await page.locator('a[rel="next"]').count()) === 0, 'Clear filters shows while a filter is active; 15 cards is one page');
  await t.axe(page, 'feed filtered state');

  await page.goto(`${t.base}/finder`);
  await page.check('input[name="mutual"]');
  await apply(page);
  t.check((await page.$$eval('ol.grid .direction', (e) => e.map((x) => x.textContent.trim()))).join() === 'Mutual,Mutual,Mutual,Mutual,Mutual', 'Mutual matches only gives the 5 mutual cards');

  await page.goto(`${t.base}/finder?loc=country&mutual=1`);
  t.check((await page.locator('h2', { hasText: 'Nothing matches these filters.' }).count()) === 1 && (await page.locator('ol.grid').count()) === 0, 'filters that match nothing show the filtered-empty state');
  await t.axe(page, 'feed filtered-empty state');
  await page.goto(`${t.base}/finder?loc=bogus&mutual=yes`);
  t.check((await page.locator('ol.grid > li').count()) === 20 && (await page.locator('a', { hasText: 'Clear filters' }).count()) === 0, 'unknown filter values are ignored');
  await page.context().close();

  const narrow = await t.page({ cookie, viewport: { width: 320, height: 568 } });
  await narrow.goto(`${t.base}/finder`);
  t.check(await noSideways(narrow), 'no sideways scroll at 320px');
  await narrow.$$eval('details', (ds) => ds.forEach((d) => (d.open = true)));
  t.check(await noSideways(narrow), 'no sideways scroll at 320px with the details open');
  await narrow.context().close();
}

// Quota states: 300 card views today leave nothing to admit; the hourly counter is set through its own table.
const QUOTA = [
  { email: 'feed-c@example.com', signIn: true, handle: 'Sage Gong 700', own: { cc: 'FI', city: 'Helsinki' }, twin: { cc: 'DK', city: 'Copenhagen' } },
  ...[1, 2, 3].map((i) => ({ email: `feed-c${i}@example.com`, handle: `Quota Card ${i}`, own: { cc: 'DK', city: 'Copenhagen' }, twin: { cc: 'FI', city: 'Helsinki' } })),
];

async function quota(t, ids) {
  const { id, cookie } = ids['feed-c@example.com'];
  const day = new Date().toISOString().slice(0, 10);
  const hour = new Date().toISOString().slice(0, 13) + ':00:00Z';
  // 300 filler posts (somewhere the viewer's pool never reaches), all viewed today: the day's cap is full before the viewer opens a card.
  const at = new Date().toISOString();
  const rows = 'WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 300)';
  execSql(
    t,
    `${rows} INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) SELECT 'qu-' || i, '', 'qu' || i || '@example.com', 1, '${at}', '${at}', '${at}' FROM n;
     ${rows} INSERT INTO posts (id, user_id, season, clue_schema_version, handle, created_at, published_at, expires_at, own_cc, own_city_text, own_city_norm, twin_cc, twin_city_text, twin_city_norm) SELECT 'qp-' || i, 'qu-' || i, '2026', 1, 'Filler ' || i, '${at}', '${at}', '2099-01-01T00:00:00.000Z', 'SE', 'x', 'x', 'SE', 'x', 'x' FROM n;
     ${rows} INSERT INTO card_view (viewer_id, day, post_id) SELECT '${id}', '${day}', 'qp-' || i FROM n;`,
  );
  const page = await t.page({ cookie, viewport: { width: 390, height: 844 } });
  await page.goto(`${t.base}/finder`);
  t.check((await text(page, 'h2')) === "That's all for today." && (await page.locator('ol.grid').count()) === 0, 'the daily quota replaces the grid with the quota tile');
  t.check((await text(page, '.note')).includes('Your inbox and requests still work.') && (await text(page, 'h1')) === 'Matches' && (await page.locator('.finder-nav').count()) === 1, 'the quota tile keeps the h1 and the sub-nav');
  t.check(!/sorry|hurry|last chance|too many|abuse|scrap/i.test(await page.innerText('main')), 'the quota wording is neutral');
  await t.axe(page, 'feed quota state');

  execSql(t, `INSERT INTO rate_counter (key, window, n) VALUES ('filter:${id}', '${hour}', 52);`);
  await page.goto(`${t.base}/finder?mutual=1`);
  t.check((await page.locator('.filters .caption', { hasText: '7 filter changes left this hour.' }).count()) === 1, 'the filter caption shows at 10 or fewer left');
  execSql(t, `UPDATE rate_counter SET n = 60 WHERE key = 'filter:${id}';`);
  await page.goto(`${t.base}/finder?mutual=1`);
  t.check((await text(page, '.filters [role="alert"]')) === "You've changed filters a lot this hour. Try again in a little while." && (await page.locator('ol.grid').count()) === 0, 'the hourly cap shows the inline alert');
  await t.axe(page, 'feed filter cap state');
  await page.context().close();
}

// UI-SPEC section 2: signed in on the sign-in page, the default landing is the editor without a live post, else the feed; a safe `next` wins.
async function landing(t, withPost, noPost) {
  const land = async (cookie, query) => {
    const page = await t.page({ cookie });
    await page.goto(`${t.base}/finder/sign-in${query}`);
    const path = new URL(page.url()).pathname;
    await page.context().close();
    return path;
  };
  t.check((await land(noPost, '')) === '/finder/post', 'a viewer without a post lands on the editor');
  t.check((await land(noPost, '?next=%2Ffinder%2Fsettings')) === '/finder/settings', 'a safe next wins');
  t.check((await land(noPost, '?next=https%3A%2F%2Fevil.example')) === '/finder/post', 'an unsafe next falls back to the default');
  t.check((await land(withPost, '')) === '/finder', 'a viewer with a live post lands on the feed');
}

module.exports = async (t) => {
  const seeded = await seedPosts(t, TRACER);
  await tracer(t, seeded['feed-viewer@example.com'].cookie);
  await landing(t, seeded['feed-viewer@example.com'].cookie, await t.signIn('feed-nopost@example.com'));
  await paging(t, (await seedPosts(t, PAGING))['feed-b@example.com'].cookie);
  await quota(t, await seedPosts(t, QUOTA));
};
