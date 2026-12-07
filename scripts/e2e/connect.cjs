'use strict';
// Connections in a real browser (02-13). Two seeded users with mutually matching posts: A asks B to connect from a feed card.
// Seeds through scripts/lib/e2e-seed.cjs (real sign-in plus local D1 inserts).
const { seedPosts } = require('../lib/e2e-seed.cjs');

const text = async (scope, sel) => ((await scope.locator(sel).first().textContent()) ?? '').trim();
const card = (page, handle) => page.locator('ol.grid > li', { has: page.locator('h2', { hasText: handle }) });
const focusedId = (page) => page.evaluate(() => document.activeElement?.id ?? '');
const statusFocused = (page) => page.evaluate(() => document.activeElement?.hasAttribute('data-finder-status') ?? false);

// A: Dublin IE (twin Amsterdam NL), shares email and Instagram. B and C: Amsterdam (twin Dublin), so each is a mutual card for A and A for them.
// Countries no other flow uses (feed.cjs ranks ES, PT, SE, NO, FI and DK pools in the same database).
const SEED = [
  { email: 'conn-a@example.com', signIn: true, handle: 'Reed Wren 733', own: { cc: 'IE', city: 'Dublin' }, twin: { cc: 'NL', city: 'Amsterdam' }, shareEmail: true, instagram: 'a_insta' },
  { email: 'conn-b@example.com', signIn: true, handle: 'Cedar Finch 611', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' }, instagram: null, discord: 'b#1234', other: 'b on signal' },
  { email: 'conn-c@example.com', handle: 'Moss Lark 512', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' } },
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

module.exports = async (t) => {
  const ids = await seedPosts(t, SEED);
  await tracer(t, ids['conn-a@example.com']);
};
