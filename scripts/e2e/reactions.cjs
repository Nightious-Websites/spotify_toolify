'use strict';
// Reactions UI (02.1-15; FIND-04, B-07, R-29 to R-31, R-53, QUAL-01). Viewer B (a live post) reacts to A's card; a viewer with no post never gets a card. Script off: the form posts natively and the 303 lands on #card-<id> with the new state rendered. Countries EE and LV are used by no
// other flow, so the other flows' feeds are untouched.
const { seedPosts, execSql } = require('../lib/e2e-seed.cjs');
const { context, decodePng, greenCount } = require('../lib/browser.cjs');

const HANDLE_A = 'Linden Cello 417';
const HANDLE_C = 'Maple Oboe 905';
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
    { email: 'react-c@example.com', handle: HANDLE_C, own: { cc: 'EE', city: 'Tartu' }, twin: { cc: 'LV', city: 'Riga' } },
  ]);
  const A = seeded['react-a@example.com'];
  const B = seeded['react-b@example.com'];

  // Script off: press heart, land back on the card with heart pressed and count 1.
  const page = await noScriptPage(t, B.cookie);
  await page.goto(`${t.base}/finder`);
  let card = cardOf(page);
  t.check((await card.count()) === 1, `${HANDLE_A}'s card is in B's feed`);
  t.check((await card.locator('[data-reactions] button.reaction').count()) === 5, 'the group holds five chips');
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

  await scriptOn(t, B);
  await ownAndInbox(t, A, B);
  await backstop(t, B, seeded['react-c@example.com']);
};

const MSG = { reactLimit: "You've reacted a lot today. Try again tomorrow.", reactNoPost: "Post your own clues to react to other people's posts.", reactFailed: "That reaction didn't save. Reload the page and try again." };

// Script on: the fetch path updates the chips in place (no navigation), the group is aria-busy with its chips aria-disabled and the card's size is
// unchanged while it saves, focus stays on the chip, and a failure leaves the state alone and writes the fixed message into the status region.
async function scriptOn(t, B) {
  const page = await t.page({ cookie: B.cookie, viewport: PHONE });
  await page.goto(`${t.base}/finder`);
  await page.evaluate(() => (window.__same = true)); // survives only while the page is not navigated
  const card = cardOf(page);
  const status = () => page.locator('[data-finder-status]').textContent().then((x) => x.trim());
  const group = card.locator('[data-reactions]');
  const press = async (kind) => {
    const done = page.waitForResponse((r) => r.url().includes('/api/finder/react') && r.request().method() === 'POST');
    await chip(card, kind).click();
    await done;
    await page.waitForFunction(() => !document.querySelector('[data-reactions][aria-busy="true"]'));
  };
  const same = () => page.evaluate(() => window.__same === true);
  const states = async () => Object.fromEntries(await Promise.all(KINDS.map(async (k) => [k, await state(card, k)])));

  // React: heart pressed with count 1, in place.
  await press('heart');
  let st = await states();
  t.check(st.heart.pressed === 'true' && st.heart.count === '1' && st.heart.label === 'Love this, 1' && st.heart.title === st.heart.label, `heart is pressed with count 1, got ${JSON.stringify(st.heart)}`);
  t.check(KINDS.filter((k) => k !== 'heart').every((k) => st[k].pressed === 'false' && st[k].count === ''), 'the other four are unpressed with no count');
  t.check(await same(), 'the fetch path does not navigate');
  t.check((await chip(card, 'heart').evaluate((b) => b.value)) === '' && (await chip(card, 'fire').evaluate((b) => b.value)) === 'fire', 'the pressed chip posts an empty kind, the others their own');
  t.check((await page.evaluate(() => document.activeElement?.dataset.kind)) === 'heart', 'focus stays on the chip that was pressed');
  t.check((await status()) === '', 'success announces nothing');

  // Switch: fire takes over from heart.
  await press('fire');
  st = await states();
  t.check(st.fire.pressed === 'true' && st.fire.count === '1' && st.heart.pressed === 'false' && st.heart.count === '', `switching moves the pressed chip, got fire ${JSON.stringify(st.fire)} heart ${JSON.stringify(st.heart)}`);
  t.check(JSON.stringify(await card.locator('button.reaction').evaluateAll((bs) => bs.map((b) => b.dataset.kind))) === JSON.stringify(KINDS), 'the five chips never change order');

  // Keyboard: Enter on a focused chip presses it; pressing the pressed chip removes the reaction.
  await chip(card, 'fire').focus();
  const gone = page.waitForResponse((r) => r.url().includes('/api/finder/react'));
  await page.keyboard.press('Enter');
  await gone;
  await page.waitForFunction(() => !document.querySelector('[data-reactions][aria-busy="true"]'));
  st = await states();
  t.check(KINDS.every((k) => st[k].pressed === 'false' && st[k].count === ''), 'Enter on the pressed chip removes the reaction');
  t.check((await page.evaluate(() => document.activeElement?.dataset.kind)) === 'fire', 'focus is still on the chip after the keyboard press');

  // Busy: aria-busy on the group, chips aria-disabled, no skeleton and no change in the card's size, then back.
  const before = await card.boundingBox();
  await page.route('**/api/finder/react', async (route) => {
    await new Promise((r) => setTimeout(r, 600));
    await route.continue();
  });
  await chip(card, 'sparkles').click();
  await page.waitForFunction(() => document.querySelector('[data-reactions]')?.getAttribute('aria-busy') === 'true', null, { timeout: 2000 });
  t.check((await card.locator('button.reaction[aria-disabled="true"]').count()) === 5, 'while saving all five chips are aria-disabled');
  const during = await card.boundingBox();
  t.check(before.height === during.height && before.width === during.width, `no layout change while busy (${before.height} to ${during.height})`);
  await page.waitForFunction(() => !document.querySelector('[data-reactions][aria-busy="true"]'));
  t.check((await card.locator('button.reaction[aria-disabled="true"]').count()) === 0 && (await state(card, 'sparkles')).pressed === 'true', 'after the reply the chips are enabled and sparkles is pressed');
  await page.unroute('**/api/finder/react');

  // Failure: state untouched, fixed message in the status region, focus not moved to it.
  for (const [code, httpStatus, key] of [['react_limit', 429, 'reactLimit'], ['react_no_post', 403, 'reactNoPost'], ['server_error', 500, 'reactFailed']]) {
    await page.route('**/api/finder/react', (route) => route.fulfill({ status: httpStatus, contentType: 'application/json', body: JSON.stringify({ ok: false, code }) }));
    const was = await states();
    await chip(card, 'cheer').click();
    await page.waitForFunction((m) => document.querySelector('[data-finder-status]')?.textContent.trim() === m, MSG[key]);
    t.check(JSON.stringify(await states()) === JSON.stringify(was), `${code}: the previous state is restored`);
    t.check((await group.getAttribute('aria-busy')) === null && (await card.locator('button.reaction[aria-disabled="true"]').count()) === 0, `${code}: busy is cleared`);
    t.check((await page.evaluate(() => document.activeElement?.dataset.kind)) === 'cheer', `${code}: focus stays on the chip`);
    t.check((await card.locator('[data-react-error]').textContent()).trim() === MSG[key], `${code}: the failure is also written under the chips, on the card`);
    await page.unroute('**/api/finder/react');
  }
  await press('cheer'); // the real server again: it saves, and success clears the stale message
  t.check((await status()) === '', 'a later success clears the failure message');
  t.check((await card.locator('[data-react-error]').textContent()).trim() === '', 'and the line under the chips');
  t.check(await same(), 'no navigation through any of it');
  await page.context().close();
}

// What a reaction looks like where it cannot be pressed: the owner's editor tile and the inbox card (B holds a pending request from A).
async function ownAndInbox(t, A, B) {
  const [lo, hi] = A.id < B.id ? [A.id, B.id] : [B.id, A.id];
  const at = new Date().toISOString();
  execSql(t, `INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, note, created_at, decided_at) VALUES ('react-conn-1', '${lo}', '${hi}', '${A.id}', '${B.id}', 'pending', NULL, '${at}', NULL)`);

  const inbox = await t.page({ cookie: B.cookie, viewport: PHONE });
  await inbox.goto(`${t.base}/finder/requests`);
  const row = inbox.locator('article.evidence', { hasText: HANDLE_A });
  t.check((await row.count()) === 1 && (await row.locator('button.reaction').count()) === 0, "the inbox card has no reaction buttons");
  const pills = row.locator('ul.reactions > li.reaction');
  t.check((await pills.count()) === 1 && (await pills.first().textContent()).replace(/\s+/g, ' ').trim().endsWith('Cheering you on, 1'), 'the inbox card lists only the counted emoji, named for assistive tech');
  t.check((await row.locator('.reactions-ro > .label').textContent()).trim() === 'Reactions', 'a read-only row shows the Reactions legend');
  t.check((await pills.first().getAttribute('title')) === 'Cheering you on, 1', 'the pill title equals its accessible name');
  t.check((await pills.first().boundingBox()).height >= 24, 'a pill is at least 24px tall');
  await inbox.context().close();

  // The owner's editor: heading plus pills, or "No reactions yet." Nobody is named.
  const own = await t.page({ cookie: A.cookie, viewport: PHONE });
  await own.goto(`${t.base}/finder/post`);
  const tile = own.locator('.own-reactions');
  t.check((await tile.locator('.label').textContent()).trim() === 'Reactions on your post' && (await tile.locator('ul.reactions > li').count()) === 1 && (await tile.locator('button').count()) === 0, "the owner's tile shows the heading and one pill");
  t.check(!/react-b|Heron Viola|@/.test(await tile.textContent()), 'the tile names nobody');
  await own.context().close();
  const none = await t.page({ cookie: B.cookie, viewport: PHONE });
  await none.goto(`${t.base}/finder/post`);
  t.check((await none.locator('.own-reactions .caption').textContent()).trim() === 'No reactions yet.' && (await none.locator('.own-reactions ul').count()) === 0, 'a post nobody reacted to says No reactions yet.');
  await none.context().close();
}

// The tightest case (UI-SPEC "Text expansion", the plan's backstop truth): 600 other people react to C's post, 120 per kind, so every chip carries a
// three-digit count (shown as 99+, named with the exact number). At 320px the five chips wrap to two rows, none is clipped or under 48px, and the page does
// not scroll sideways. Then the row is rendered with this host's emoji font (Noto Color Emoji) and the pixels in the playlist host's green band are counted
// (RESEARCH Open Question 12: hue 125 to 160, S above 0.45, V above 0.35): there must be none. Apple and Segoe glyphs are the owner's device check.
async function backstop(t, B, C) {
  const at = new Date().toISOString();
  const users = `WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 600)`;
  execSql(t, `${users} INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) SELECT 'react-bulk-' || i, '', 'react-bulk-' || i || '@example.com', 1, '${at}', '${at}', '${at}' FROM n;`);
  execSql(t, `${users} INSERT INTO reaction (post_id, user_id, kind, created_at) SELECT '${C.postId}', 'react-bulk-' || i, CASE i % 5 WHEN 0 THEN 'headphones' WHEN 1 THEN 'heart' WHEN 2 THEN 'fire' WHEN 3 THEN 'sparkles' ELSE 'cheer' END, '${at}' FROM n;`);

  const page = await t.page({ cookie: B.cookie, viewport: { width: 320, height: 800 } });
  await page.goto(`${t.base}/finder`);
  const card = cardOf(page, HANDLE_C);
  t.check((await card.count()) === 1, `${HANDLE_C}'s card is in B's feed`);
  const counts = await card.locator('button.reaction').evaluateAll((bs) => bs.map((b) => [b.querySelector('.count')?.textContent, b.getAttribute('aria-label'), b.getAttribute('aria-pressed')]));
  t.check(counts.every(([c, l, p]) => c === '99+' && l.endsWith(', 120') && p === 'false'), `every chip shows 99+ and is named with 120, got ${JSON.stringify(counts)}`);

  const box = await card.locator('button.reaction').evaluateAll((bs) => bs.map((b) => {
    const r = b.getBoundingClientRect();
    return { top: Math.round(r.top), left: r.left, right: r.right, w: r.width, h: r.height, clipped: b.scrollWidth > b.clientWidth };
  }));
  const rows = new Set(box.map((b) => b.top)).size;
  t.check(rows === 2, `five three-digit chips wrap to two rows at 320px, got ${rows}`);
  t.check(box.every((b) => !b.clipped), 'no chip clips its content (scrollWidth <= clientWidth)');
  t.check(box.every((b) => b.w >= 47.5 && b.h >= 47.5), `no chip is under 48px, smallest ${Math.min(...box.map((b) => Math.min(b.w, b.h))).toFixed(1)}`);
  t.check(box.every((b) => b.left >= 0 && b.right <= 320), 'every chip sits inside the 320px viewport');
  t.check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no horizontal scroll at 320');

  const ctx = await context(t.browser, { viewport: { width: 320, height: 800 } });
  const blank = await ctx.newPage();
  const png = await card.locator('[data-reactions]').screenshot();
  const img = await decodePng(blank, png);
  await ctx.close();
  const { n } = greenCount(img);
  let colourful = 0; // saturated, bright pixels: proof the glyphs drew (a missing font would show grey boxes)
  for (let i = 0; i < img.data.length; i += 4) {
    const [r, g, b] = [img.data[i], img.data[i + 1], img.data[i + 2]].map((x) => x / 255);
    const mx = Math.max(r, g, b);
    if (mx > 0.35 && (mx - Math.min(r, g, b)) / mx > 0.45) colourful++;
  }
  console.log(`EMOJI GREEN ${n} (${colourful} saturated glyph pixels of ${img.width * img.height})`);
  t.check(colourful > 200, `the emoji rendered in colour (${colourful} saturated pixels)`);
  t.check(n === 0, `EMOJI GREEN ${n}: pixels in the playlist host's green band`);
  await page.context().close();
}
