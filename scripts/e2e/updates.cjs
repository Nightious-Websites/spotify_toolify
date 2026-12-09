'use strict';
// The notification centre in a real browser (02.1-16; B-11, UI-SPEC section 2). Real requests between two seeded users, then rows seeded by SQL.
// Seeds through scripts/lib/e2e-seed.cjs (real sign-in plus local D1 inserts).
const { seedPosts, execSql, updatesScenario } = require('../lib/e2e-seed.cjs');

const SEG = 'nav[aria-label="Request status"]';
const text = async (scope, sel) => ((await scope.locator(sel).first().textContent()) ?? '').trim();
// The current segment's own label (a badge and its spoken form sit after it inside the link).
const current = (page) => page.locator(`${SEG} [aria-current="page"]`).evaluate((a) => a.firstChild.textContent.trim());
const statusFocused = (page) => page.evaluate(() => document.activeElement?.hasAttribute('data-finder-status') ?? false);
const cookiePair = (cookie) => [cookie.slice(0, cookie.indexOf('=')), cookie.slice(cookie.indexOf('=') + 1)];

// A script-off page: every state-changing control in the centre is a plain form (R-36).
async function noScriptPage(t, cookie, viewport = { width: 1280, height: 900 }) {
  const ctx = await t.browser.newContext({ javaScriptEnabled: false, viewport });
  const [name, value] = cookiePair(cookie);
  await ctx.addCookies([{ name, value, url: t.base }]);
  return ctx.newPage();
}

// B asks A, A accepts; B opens the requests page on Updates (the accepted update is unread), sees it marked New, and clears it with script off.
async function tracer(t) {
  const person = (n, handle) => ({ email: `updates-${n}@example.com`, signIn: true, handle, own: { cc: 'CZ', city: 'Brno' }, twin: { cc: 'PL', city: 'Gdansk' } });
  const ids = await seedPosts(t, [person('a', 'Linen Quill 417'), person('b', 'Birch Tern 538')]);
  const a = ids['updates-a@example.com'];
  const b = ids['updates-b@example.com'];

  // B sends the request through the API, as the card dialog does.
  const pb = await t.page({ cookie: b.cookie });
  await pb.goto(`${t.base}/finder`);
  const sent = await pb.evaluate(async (postId) => (await fetch('/api/finder/request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ postId, note: 'updates flow' }) })).status, a.postId);
  t.check(sent === 201, `B asks A (${sent})`);
  await pb.context().close();

  // A: a request is waiting, so the default segment is Pending; A accepts with script off (plain form, 303).
  const pa = await noScriptPage(t, a.cookie);
  await pa.goto(`${t.base}/finder/requests`);
  t.check((await current(pa)) === 'Pending', 'with a request waiting the default segment is Pending');
  await Promise.all([pa.waitForURL((u) => u.search === '?status=accepted'), pa.click('button[value="accept"]')]);
  await pa.context().close();

  // B: nothing pending, one unread update, so the default segment is Updates.
  const page = await noScriptPage(t, b.cookie);
  await page.goto(`${t.base}/finder/requests`);
  t.check((await page.locator('h1').count()) === 1 && (await text(page, 'h1')) === 'Requests and updates', 'one h1, Requests and updates');
  t.check((await page.title()) === 'Requests and updates | Toolify', `the title follows the h1 (${await page.title()})`);
  t.check(JSON.stringify(await page.locator(`${SEG} a`).evaluateAll((e) => e.map((a) => a.firstChild.textContent.trim()))) === JSON.stringify(['Updates', 'Pending', 'Accepted', 'Declined']), 'four segments in the order Updates, Pending, Accepted, Declined');
  t.check((await current(page)) === 'Updates', 'the default segment is Updates when an update is unread');
  const row = page.locator('ol.updates > li').first();
  t.check((await page.locator('ol.updates > li').count()) === 1 && (await text(row, '.sentence')) === 'Linen Quill 417 accepted your request.', 'one row: the accepted sentence with the handle');
  t.check((await text(row, '.new')) === 'New' && (await row.evaluate((e) => e.classList.contains('unread'))), 'the unread row carries the New badge and the unread border');
  t.check(/^Received (less than an hour ago|1 hour ago)$/.test(await text(row, 'time')) && /^\d{4}-\d\d-\d\dT/.test(await row.locator('time').getAttribute('datetime')), 'the time element has an ISO datetime and the relative text');
  t.check((await text(row, 'a')) === 'See their details (Linen Quill 417)' && (await row.locator('a').getAttribute('href')) === '/finder/requests?state=accepted', 'the action is See their details, named with the handle for screen readers');
  t.check((await text(page, `${SEG} .badge`)) === '1' && (await text(page, `${SEG} .sr-only`)) === '(1 new)', 'the Updates segment shows 1 with the spoken form (1 new)');
  t.check((await text(page, '.finder-nav .badge')) === '1' && (await text(page, '.finder-nav .sr-only')) === '(1 new)', 'the Requests chip shows 1 with the spoken form (1 new)');
  t.check((await page.locator('form[action="/api/finder/updates-read"] button').count()) === 1 && (await text(page, 'form[action="/api/finder/updates-read"] button')) === 'Mark all as read', 'Mark all as read is a form button while one is unread');

  // Mark all as read, script off: the 303 lands back on Updates with the status line and no New marker.
  await Promise.all([page.waitForURL((u) => u.pathname === '/finder/requests' && u.searchParams.get('state') === 'updates'), page.click('form[action="/api/finder/updates-read"] button')]);
  t.check((await text(page, '[data-finder-status]')) === 'All updates marked as read.', 'the status region says All updates marked as read.');
  t.check((await current(page)) === 'Updates' && (await page.locator('ol.updates > li').count()) === 1, 'the Updates segment is still current and the row stays');
  t.check((await page.locator('.new, .unread').count()) === 0 && (await page.locator('form[action="/api/finder/updates-read"]').count()) === 0, 'no New marker and no Mark all as read once everything is read');
  t.check((await page.locator('.badge').count()) === 0, 'both badges are gone');
  await page.context().close();
  console.log('UPDATES tracer ok');
}

const q = (v) => (v == null ? 'NULL' : `'${String(v).replace(/'/g, "''")}'`);

// The Updates badge counts the unread accepted and match rows about a person who is still live (and only those carry New); the Requests chip is the pending
// requests plus that number, so a request is counted once, in Pending.
// A blocked person's update is neither listed nor counted, nor is there any hint that a row was left out (T-02.1-58).
async function badge(t) {
  const day = 86_400_000;
  const person = (n, handle, more) => ({ email: `updates-${n}@example.com`, handle, own: { cc: 'CZ', city: 'Brno' }, twin: { cc: 'PL', city: 'Gdansk' }, ...more });
  const past = { published_at: new Date(Date.now() - 40 * day).toISOString(), expires_at: new Date(Date.now() - day).toISOString() };
  const ids = await seedPosts(t, [
    person('v', 'Pale Sparrow 640', { signIn: true }),
    person('p1', 'Moss Linnet 218'),
    person('p2', 'Opal Crane 391'),
    person('p3', 'Dune Pipit 455'),
    person('p4', 'Hazel Newt 777'),
    person('p5', 'Ash Bunting 903', { post: past }),
  ]);
  const id = (n) => ids[`updates-${n}@example.com`].id;
  const now = Date.now();
  const iso = (h) => new Date(now - h * 3_600_000).toISOString();
  const [lo, hi] = id('p1') < id('v') ? [id('p1'), id('v')] : [id('v'), id('p1')];
  const note = (kind, who, h, read) => `INSERT INTO notification (id, user_id, kind, ref_id, created_at, read_at) VALUES ('n-badge-${who}', ${q(id('v'))}, '${kind}', ${q(id(who))}, ${q(iso(h))}, ${read ? q(iso(0)) : 'NULL'});`;
  execSql(t, [
    `INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, note, created_at) VALUES ('badge-conn', ${q(lo)}, ${q(hi)}, ${q(id('p1'))}, ${q(id('v'))}, 'pending', NULL, ${q(iso(2))});`,
    `INSERT INTO blocks (blocker_id, blocked_id, created_at) VALUES (${q(id('v'))}, ${q(id('p4'))}, ${q(iso(0))});`,
    note('request', 'p1', 2, true), note('accepted', 'p2', 3, false), note('match', 'p3', 4, false), note('accepted', 'p4', 5, false), note('match', 'p5', 6, false),
  ].join(' '));

  const page = await t.page({ cookie: ids['updates-v@example.com'].cookie, viewport: { width: 1280, height: 900 } });
  await page.goto(`${t.base}/finder/requests`);
  t.check((await current(page)) === 'Pending', 'one request waits, so the default segment is Pending even with unread updates');
  // One pending request + unread accepted (p2) + unread match (p3); the unread match about a gone person (p5) and the blocked person's accepted update are not counted.
  t.check((await text(page, '.finder-nav .badge')) === '3' && (await text(page, '.finder-nav .sr-only')) === '(3 new)', 'the Requests chip counts 1 pending + 2 unread live accepted and match = 3');
  t.check((await text(page, `${SEG} .badge`)) === '2', 'the Updates segment counts the 2 unread live rows, so chip = Pending (1) + Updates (2)');

  await page.goto(`${t.base}/finder/requests?state=updates`);
  const sentences = (await page.locator('ol.updates .sentence').allTextContents()).map((x) => x.trim());
  t.check(JSON.stringify(sentences) === JSON.stringify(['Moss Linnet 218 asked to connect.', 'Opal Crane 391 accepted your request.', 'Dune Pipit 455 is a strong match for your post.', 'No longer available']), `four rows, newest first, the blocked person absent (${JSON.stringify(sentences)})`);
  const html = await page.content();
  const main = await text(page, '[data-inbox]'); // the page's own content (the card dialogs below it say "blocked" for the Block action)
  t.check(!html.includes('Hazel Newt 777') && !/hidden|blocked|removed|omitted/i.test(main), `the blocked person is not in the page and nothing says a row was hidden (${/hidden|blocked|removed|omitted/i.exec(main)?.[0] ?? html.includes('Hazel Newt 777')})`);
  const rows = page.locator('ol.updates > li');
  t.check((await rows.nth(0).locator('.new').count()) === 0 && (await rows.nth(1).locator('.new').count()) === 1 && (await rows.nth(2).locator('.new').count()) === 1 && (await rows.nth(3).locator('.new').count()) === 0, 'the New marker shows only on unread rows about a live person (not the read request row, not the gone row)');
  t.check((await rows.nth(0).locator('a').getAttribute('href')) === '/finder/requests?state=pending' && (await text(rows.nth(0), 'a')) === 'Review request (Moss Linnet 218)', 'a request row links to Pending');
  t.check((await rows.nth(2).locator('a').getAttribute('href')) === '/finder' && (await text(rows.nth(2), 'a')) === 'See your matches (Dune Pipit 455)', 'a match row links to the matches');
  t.check((await rows.nth(3).locator('a').count()) === 0 && (await rows.nth(3).locator('time').count()) === 1, 'a gone row shows No longer available with its time and no action');
  t.check((await page.locator('form[action="/api/finder/updates-read"]').count()) === 1, 'Mark all as read shows while any row is unread');
  t.check((await page.locator('a[rel="next"]').count()) === 0 && (await text(page, 'main')).includes('Updates are kept for 30 days.'), 'one short page: no paging link, the retention caption');

  await Promise.all([page.waitForURL((u) => u.searchParams.get('status') === 'updatesRead'), page.click('form[action="/api/finder/updates-read"] button')]);
  t.check((await text(page, '[data-finder-status]')) === 'All updates marked as read.' && (await statusFocused(page)), 'the status region announces it and holds focus');
  t.check((await text(page, '.finder-nav .badge')) === '1' && (await text(page, '.finder-nav .sr-only')) === '(1 new)', 'the chip falls to the pending count (1)');
  t.check((await page.locator(`${SEG} .badge`).count()) === 0 && (await page.locator('.unread').count()) === 0 && (await page.locator('form[action="/api/finder/updates-read"]').count()) === 0, 'the Updates badge, the markers and the button are gone');
  await page.context().close();
  console.log('UPDATES badge ok');
}

// The backstop truth (02.1-16): with a two-digit Updates badge the four segment chips wrap to two rows of 48px chips at 320px in every locale,
// nothing overflows, and a 60-character handle wraps at 320px and at 400% text size (the root font size at 400%).
async function backstop(t) {
  const u = await updatesScenario(t, 'upd');
  for (const locale of ['en', 'es', 'pt-BR', 'en-XA']) {
    const page = await t.page({ cookie: u.paged, viewport: { width: 320, height: 800 }, locale });
    await page.goto(`${t.base}/finder/requests?state=updates`);
    t.check((await text(page, 'ul.segments .badge')) === '12', `${locale}: the Updates badge is two digits (12)`);
    const chips = await page.locator('ul.segments .chip').evaluateAll((e) => e.map((c) => c.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), h: r.height })));
    // en-XA pads every label by 40% and brackets it (about 150-190px a chip against a 288px row), so it can only fit one chip per row: it must still wrap, stay 48px and not overflow.
    const rows = new Set(chips.map((c) => c.top)).size;
    t.check(chips.length === 4 && (locale === 'en-XA' ? rows >= 2 : rows === 2) && chips.every((c) => c.h >= 48 && c.h < 49), `${locale}: four segment chips wrap (${locale === 'en-XA' ? 'one per row at most' : 'to two rows'}) and stay 48px tall at 320px (${JSON.stringify(chips)})`);
    t.check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${locale}: no sideways scroll at 320px`);
    await page.context().close();
  }

  const page = await t.page({ cookie: u.long, viewport: { width: 320, height: 800 } });
  await page.goto(`${t.base}/finder/requests?state=updates`);
  const fits = () =>
    page.evaluate(() => {
      const r = document.querySelector('ol.updates .sentence').getBoundingClientRect();
      return { sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth, right: r.right, lines: Math.round(r.height / parseFloat(getComputedStyle(document.querySelector('ol.updates .sentence')).lineHeight)), vw: innerWidth };
    });
  const normal = await fits();
  t.check(!normal.sideways && normal.right <= normal.vw && normal.lines >= 2, `a 60-character handle wraps at 320px (${JSON.stringify(normal)})`);
  await page.evaluate(() => (document.documentElement.style.fontSize = '400%'));
  const zoomed = await fits();
  // The row itself must stay inside the viewport and wrap further; the page chrome around it (wordmark, rail, one-word chips) cannot wrap at a 64px root size, so `sideways` is not asserted here.
  t.check(zoomed.right <= zoomed.vw && zoomed.lines > normal.lines, `and at 400% text size (${JSON.stringify(zoomed)})`);
  await page.context().close();
  console.log('UPDATES backstop ok');
}

module.exports = async (t) => {
  await tracer(t);
  await badge(t);
  await backstop(t);
};
