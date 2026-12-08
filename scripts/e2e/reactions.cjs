'use strict';
// Reactions UI (02.1-15; FIND-04, B-07, R-29 to R-31, R-53, QUAL-01). Viewer B (a live post) reacts to A's card; a viewer with no post never gets a card. Script off: the form posts natively and the 303 lands on #card-<id> with the new state rendered. Countries EE and LV are used by no
// other flow, so the other flows' feeds are untouched.
const { seedPosts } = require('../lib/e2e-seed.cjs');

const HANDLE_A = 'Linden Cello 417';
const PHONE = { width: 390, height: 844 };
const KINDS = ['headphones', 'heart', 'fire', 'sparkles', 'cheer'];

const cookiePair = (c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)];

// A page with script off (the context option t.page does not offer), signed in as `cookie`.
async function noScriptPage(t, cookie, viewport = PHONE) {
  const ctx = await t.browser.newContext({ javaScriptEnabled: false, viewport });
  const [name, value] = cookiePair(cookie);
  await ctx.addCookies([{ name, value, url: t.base }]);
  return ctx.newPage();
}

const cardOf = (page, handle = HANDLE_A) => page.locator('ol.grid > li', { hasText: handle });
const chip = (card, kind) => card.locator(`button.reaction[data-kind="${kind}"]`);
// One chip's state: pressed, the count text ('' when none), and its accessible name.
const state = (card, kind) => chip(card, kind).evaluate((b) => ({ pressed: b.getAttribute('aria-pressed'), count: b.querySelector('.count')?.textContent ?? '', label: b.getAttribute('aria-label'), title: b.title }));

module.exports = async (t) => {
  const seeded = await seedPosts(t, [
    { email: 'react-a@example.com', signIn: true, handle: HANDLE_A, own: { cc: 'EE', city: 'Tallinn' }, twin: { cc: 'LV', city: 'Riga' } },
    { email: 'react-b@example.com', signIn: true, handle: 'Heron Viola 288', own: { cc: 'LV', city: 'Riga' }, twin: { cc: 'EE', city: 'Tallinn' } },
  ]);
  const A = seeded['react-a@example.com'];
  const B = seeded['react-b@example.com'];

  // Script off: press heart, land back on the card with heart pressed and count 1.
  const page = await noScriptPage(t, B.cookie);
  await page.goto(`${t.base}/finder`);
  let card = cardOf(page);
  t.check((await card.count()) === 1, `${HANDLE_A}'s card is in B's feed`);
  t.check((await card.locator('[role="group"][aria-label="Reactions"] button.reaction').count()) === 5, 'the group holds five chips');
  t.check(JSON.stringify(await card.locator('button.reaction').evaluateAll((bs) => bs.map((b) => b.dataset.kind))) === JSON.stringify(KINDS), 'the chips come in the fixed order');
  const empty = await state(card, 'heart');
  t.check(empty.pressed === 'false' && empty.count === '' && empty.label === 'Love this' && empty.title === 'Love this', `an unreacted chip is unpressed with no count and title equal to aria-label, got ${JSON.stringify(empty)}`);
  t.check((await card.locator('.reactions .count').count()) === 0, 'with no reactions no chip shows a count');
  const id = await card.locator('xpath=ancestor-or-self::li/article').getAttribute('id');
  t.check(id === `card-${A.postId}`, `the card has id card-<postId>, got ${id}`);

  await Promise.all([page.waitForURL((u) => u.hash === `#card-${A.postId}`), chip(card, 'heart').click()]);
  card = cardOf(page);
  const pressed = await state(card, 'heart');
  t.check(pressed.pressed === 'true' && pressed.count === '1' && pressed.label === 'Love this, 1', `heart is pressed with count 1, got ${JSON.stringify(pressed)}`);
  t.check((await state(card, 'fire')).pressed === 'false' && (await state(card, 'fire')).count === '', 'the other chips are untouched');
  t.check(new URL(page.url()).search === '' && (await page.locator('[data-finder-status]').textContent()).trim() === '', 'a saved reaction leaves no status text and no query');

  // Pressing the pressed chip again removes the reaction.
  await Promise.all([page.waitForURL((u) => u.hash === `#card-${A.postId}`), chip(card, 'heart').click()]);
  card = cardOf(page);
  const cleared = await state(card, 'heart');
  t.check(cleared.pressed === 'false' && cleared.count === '', `pressing it again removes it, got ${JSON.stringify(cleared)}`);

  await page.context().close();

  // A signed-in viewer with no live post gets the gate (concealed cards), so there is no reaction control at all.
  const none = await noScriptPage(t, await t.signIn('react-none@example.com'));
  await none.goto(`${t.base}/finder`);
  t.check((await none.locator('button.reaction, .reactions').count()) === 0, 'a viewer without a live post sees no reaction control');
  await none.context().close();
};
