'use strict';
// The notification centre in a real browser (02.1-16; B-11, UI-SPEC section 2). Real requests between two seeded users, then rows seeded by SQL.
// Seeds through scripts/lib/e2e-seed.cjs (real sign-in plus local D1 inserts).
const { seedPosts, execSql } = require('../lib/e2e-seed.cjs');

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
  t.check((await text(row, '.new')) === 'New' && (await row.evaluate((e) => e.classList.contains('unread'))), 'the unread row carries the word New and the unread rule');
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

module.exports = async (t) => {
  await tracer(t);
};
