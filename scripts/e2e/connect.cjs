'use strict';
// Connections in a real browser (02-13). Two seeded users with mutually matching posts: A asks B to connect from a feed card.
// Seeds through scripts/lib/e2e-seed.cjs (real sign-in plus local D1 inserts).
const { seedPosts, execSql } = require('../lib/e2e-seed.cjs');

const text = async (scope, sel) => ((await scope.locator(sel).first().textContent()) ?? '').trim();
const card = (page, handle) => page.locator('ol.grid > li', { has: page.locator('h2', { hasText: handle }) });
const focusedId = (page) => page.evaluate(() => document.activeElement?.id ?? '');
const statusFocused = (page) => page.evaluate(() => document.activeElement?.hasAttribute('data-finder-status') ?? false);

// A: Dublin IE (twin Amsterdam NL), shares email and Instagram. B and C: Amsterdam (twin Dublin), so each is a mutual card for A and A for them.
// Countries no other flow uses (feed.cjs ranks ES, PT, SE, NO, FI and DK pools in the same database).
const SEED = [
  { email: 'conn-a@example.com', signIn: true, handle: 'Reed Wren 733', own: { cc: 'IE', city: 'Dublin' }, twin: { cc: 'NL', city: 'Amsterdam' }, shareEmail: true, instagram: 'a_insta' },
  { email: 'conn-b@example.com', signIn: true, handle: 'Cedar Finch 611', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' }, instagram: null, discord: 'b#1234', other: 'b on signal' },
  { email: 'conn-c@example.com', signIn: true, handle: 'Moss Lark 512', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' } },
];
const NOTE = 'Hello from Dublin, this is A.';

// The request dialog from a card, by keyboard: focus lands in the note field, the h2 carries the handle, Send request posts and the card says so.
async function tracer(t, a) {
  const page = await t.page({ cookie: a.cookie, viewport: { width: 1280, height: 900 } });
  await page.goto(`${t.base}/finder`);
  const b = card(page, 'Cedar Finch 611');
  t.check((await b.locator('[data-opens="dlg-request"]').count()) === 1 && (await text(b, '[data-opens="dlg-request"]')) === 'Send request', 'a feed card has Send request');
  t.check((await b.locator('footer').textContent()).includes('Report Cedar Finch 611') && (await b.locator('footer').textContent()).includes('Block Cedar Finch 611'), 'Report and Block carry the handle for screen readers');

  // Esc closes without sending.
  await card(page, 'Moss Lark 512').locator('[data-opens="dlg-request"]').focus();
  await page.keyboard.press('Enter');
  t.check(await page.locator('#dlg-request').evaluate((d) => d.open), 'Enter on Send request opens the dialog');
  await page.keyboard.press('Escape');
  t.check(!(await page.locator('#dlg-request').evaluate((d) => d.open)) && (await card(page, 'Moss Lark 512').locator('[data-opens="dlg-request"]').isVisible()), 'Esc closes the dialog and sends nothing');

  await b.locator('[data-opens="dlg-request"]').focus();
  await page.keyboard.press('Enter');
  t.check((await focusedId(page)) === 'dlg-request-note', 'initial focus is the note field');
  t.check((await text(page, '#dlg-request-title')) === 'Ask Cedar Finch 611 to connect', 'the h2 carries the handle');
  const shares = await page.locator('#dlg-request dl').innerText();
  t.check(shares.includes('conn-a@example.com') && shares.includes('a_insta') && !shares.includes('Discord'), 'What they will see lists only A\'s chosen contacts');
  t.check((await page.locator('#dlg-request a', { hasText: 'Change what you share' }).getAttribute('href')) === '/finder/post', 'Change what you share links to the editor');
  t.check((await page.locator('#dlg-request-note').getAttribute('maxlength')) === '280', 'the note is capped at 280');
  await page.keyboard.type(NOTE);
  await shot(page, 'request-dialog');
  await t.axe(page, 'request dialog open');

  await page.locator('#dlg-request button[value="send"]').click();
  await page.waitForFunction(() => !document.getElementById('dlg-request').open);
  t.check((await text(b, '.state:not([hidden])')) === 'Request sent' && (await b.locator('[data-opens="dlg-request"]').isHidden()), 'the card shows Request sent in place of the button');
  t.check((await text(page, '[data-finder-status]')) === 'Request sent to Cedar Finch 611.' && (await statusFocused(page)), 'the status region announces it and holds focus');
  t.check((await page.locator('#dlg-request-note').inputValue()) === '', 'the note field is empty for the next card');

  await page.reload();
  t.check((await text(card(page, 'Cedar Finch 611'), '.state')) === 'Request sent' && (await card(page, 'Cedar Finch 611').locator('[data-opens="dlg-request"]').count()) === 0, 'after a reload the card still says Request sent');
  await page.context().close();
}

// E2E_SHOTS=<dir> keeps a screenshot of the main states for a human look; unset, nothing is written.
const shot = (page, name) => process.env.E2E_SHOTS && page.screenshot({ path: `${process.env.E2E_SHOTS}/${name}.png` });
const dts = (scope) => scope.locator('dt').allTextContents();
const cookiePair = (cookie) => [cookie.slice(0, cookie.indexOf('=')), cookie.slice(cookie.indexOf('=') + 1)];

// B answers A's request in the inbox: the badge, the note, nothing of A's contacts until accept, then the contact block on both sides.
async function inbox(t, a, b) {
  const page = await t.page({ cookie: b.cookie, viewport: { width: 1280, height: 900 } });
  for (const path of ['/finder', '/finder/settings']) {
    await page.goto(t.base + path);
    t.check((await text(page, '.finder-nav .badge')) === '1' && (await text(page, '.finder-nav .sr-only')) === '(1 pending)', `the Requests badge reads 1 on ${path}`);
  }
  await page.goto(`${t.base}/finder/requests`);
  t.check((await page.locator('h1').count()) === 1 && (await text(page, 'h1')) === 'Requests', 'one h1, Requests');
  t.check((await text(page, 'nav[aria-label="Request status"] [aria-current="page"]')) === 'Pending' && (await page.locator('nav[aria-label="Request status"] a').count()) === 3, 'three segment links, Pending is current by default');
  const row = page.locator('ol.rows > li').first();
  t.check((await text(row, 'h2')) === 'Reed Wren 733' && (await row.locator('article.is-inbox .direction').textContent()).trim() === 'Mutual', 'the row is an inbox-variant evidence card for the sender');
  const body = await row.textContent();
  t.check(body.includes('They asked you') && body.includes('Asked ') && body.includes('Their note') && body.includes(NOTE), 'the row shows who asked, when, and the note');
  t.check(body.includes("If you accept, you'll see their contact details and they'll see yours. Declining is final: they can't ask again."), 'the helper line is there');
  t.check((await row.locator('blockquote').textContent()).trim() === NOTE, 'the note is plain text in a blockquote');
  t.check(!/a_insta|conn-a@example\.com|Their details/.test(await page.content()), 'no contact of the sender is in the page before accept');
  t.check((await row.locator('form[action="/api/finder/decide"]').count()) === 2 && (await text(row, 'button[value="accept"]')) === 'Accept request' && (await text(row, 'button[value="decline"]')) === 'Decline request', 'Accept request and Decline request are plain post forms');
  t.check((await row.locator('button[value="accept"]').boundingBox()).height >= 48 && (await row.locator('button[value="decline"]').boundingBox()).height >= 48, 'both are 48px targets');
  await shot(page, 'inbox-pending');
  await t.axe(page, 'requests pending');

  // Accept with the keyboard: a plain form post, 303 to the inbox, which opens on the Accepted tab with the status.
  await row.locator('button[value="accept"]').focus();
  await Promise.all([page.waitForURL((u) => u.pathname === '/finder/requests' && u.search === '?status=accepted'), page.keyboard.press('Enter')]);
  t.check((await text(page, '[data-finder-status]')) === 'Request accepted.' && (await statusFocused(page)), 'the accept lands on the inbox with the status, which holds focus');
  t.check((await text(page, 'nav[aria-label="Request status"] [aria-current="page"]')) === 'Accepted', 'the Accepted tab is current');
  const done = page.locator('ol.rows > li').first();
  t.check((await text(done, '.state')) === 'Connected' && (await text(done, 'h3')) === 'Their details', 'the accepted row says Connected and has the contact block');
  t.check(JSON.stringify(await dts(done.locator('dl').last())) === JSON.stringify(['Email', 'Instagram']), 'only the fields A chose are listed');
  t.check((await done.locator('a[href="mailto:conn-a@example.com"]').count()) === 1 && (await done.locator('dd', { hasText: 'a_insta' }).locator('a').count()) === 0, 'the email is a mailto link, the rest is plain text');
  const doneText = await done.textContent();
  t.check(/Shared with you on \w{3} \d{1,2}, \d{4}\./.test(doneText) && doneText.includes('A match is a lead, not proof of who someone is. Take the usual care when you first talk.'), 'the caption has the date and the lead-not-proof line');
  t.check(!doneText.includes('Discord') && !doneText.includes('Waiting'), 'nothing A did not choose is shown');
  await shot(page, 'inbox-accepted');
  await t.axe(page, 'requests accepted');
  await page.context().close();

  // A sees B's chosen fields (a discord and a free-text line, no email), and B's card in the feed says Connected.
  const pa = await t.page({ cookie: a.cookie, viewport: { width: 1280, height: 900 } });
  await pa.goto(`${t.base}/finder/requests?state=accepted`);
  const ra = pa.locator('ol.rows > li').first();
  t.check((await text(ra, 'h2')) === 'Cedar Finch 611' && JSON.stringify(await dts(ra.locator('dl').last())) === JSON.stringify(['Discord', 'Something else']), "A sees B's chosen fields only");
  t.check((await ra.locator('a[href^="mailto:"]').count()) === 0 && (await ra.textContent()).includes('b#1234') && (await ra.textContent()).includes('b on signal'), 'there is no email link when B did not share one');
  await pa.goto(`${t.base}/finder/requests`);
  t.check((await text(pa, 'h2')) === 'No pending requests.', 'the pending tab is empty for A now');
  await pa.goto(`${t.base}/finder/requests?state=declined`);
  t.check((await text(pa, 'h2')) === 'Nothing declined.', 'the declined tab has its own empty state');
  await pa.goto(`${t.base}/finder`);
  const bc = card(pa, 'Cedar Finch 611');
  t.check((await text(bc, '.state')) === 'Connected' && (await bc.locator('[data-opens="dlg-request"]').count()) === 0, "B's card in the feed says Connected");
  await pa.context().close();
}

// A second request answered with JavaScript off: the form posts natively and the 303 lands on the inbox with the accepted status.
async function noScript(t, a, c, cPostId) {
  const pa = await t.page({ cookie: a.cookie });
  await pa.goto(`${t.base}/finder`);
  const sent = await pa.evaluate(async (postId) => (await fetch('/api/finder/request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ postId, note: 'second request' }) })).status, cPostId);
  t.check(sent === 201, `A asks C (${sent})`);
  await pa.context().close();

  const ctx = await t.browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const [name, value] = cookiePair(c.cookie);
  await ctx.addCookies([{ name, value, url: t.base }]);
  const page = await ctx.newPage();
  await page.goto(`${t.base}/finder/requests`);
  t.check((await page.locator('.finder-nav .badge').textContent()).trim() === '1' && (await page.locator('blockquote').textContent()).trim() === 'second request', 'without script the inbox still shows the badge and the note');
  await Promise.all([page.waitForURL((u) => u.search === '?status=accepted'), page.click('button[value="accept"]')]);
  const main = await page.locator('main').textContent();
  t.check(main.includes('Request accepted.') && main.includes('Connected') && main.includes('a_insta') && (await page.locator('a[href="mailto:conn-a@example.com"]').count()) === 1, 'the no-script accept lands on the inbox with the status and the contact block');
  await ctx.close();
}

module.exports = async (t) => {
  const ids = await seedPosts(t, SEED);
  const a = ids['conn-a@example.com'];
  await tracer(t, a);
  await inbox(t, a, ids['conn-b@example.com']);
  await noScript(t, a, ids['conn-c@example.com'], ids['conn-c@example.com'].postId);
};
