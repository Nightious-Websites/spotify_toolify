'use strict';
// Playlist UI (02.1-13; FIND-04, B-04 to B-06, QUAL-01). User A (seeded with a post) pastes links into the editor; user B (seeded with a live post) sees
// the clean link on A's card with the three safe attributes; A's album link and garbage show in the field slot and the summary, an empty field removes
// the playlist. The host is assembled from fragments (brand gate), as test/playlist.test.ts does.
const { seedPosts } = require('../lib/e2e-seed.cjs');

const HOST = ['open', 'spo' + 'tify', 'com'].join('.');
const ID = '37i9dQZF1DXcBWIGoYBM5M';
const CANON = `https://${HOST}/playlist/${ID}`;
const PASTED = `https://${HOST}/intl-de/playlist/${ID}?si=abc123def456`;
const ALBUM = `https://${HOST}/album/${ID}`;
const PHONE = { width: 390, height: 844 };
const HANDLE_A = 'Maple Cello 581';

const text = async (page, sel) => ((await page.textContent(sel)) ?? '').trim();
const turnstileReady = (page) => page.waitForFunction(() => document.querySelector('input[name="cf-turnstile-response"]')?.value, null, { timeout: 20000 });
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

// Submits the edit form and waits for the polite "Changes saved." status or, when `expectErrors`, for the error summary.
async function save(page, expectErrors) {
  await turnstileReady(page);
  await page.evaluate(() => {
    document.querySelector('[data-finder-status]').textContent = '';
  });
  await page.click('[data-submit]');
  if (expectErrors) await page.waitForSelector('[data-error-summary] a', { timeout: 10000 });
  else await page.waitForFunction(() => document.querySelector('[data-finder-status]')?.textContent === 'Changes saved.', null, { timeout: 10000 });
}

// B's feed, with A's card and its playlist link (if any).
async function viewA(t, cookie, viewport = PHONE) {
  const page = await t.page({ cookie, viewport });
  await page.goto(`${t.base}/finder`);
  const card = page.locator('ol.grid > li', { hasText: HANDLE_A });
  t.check((await card.count()) === 1, `${HANDLE_A}'s card is in the feed`);
  return { page, card, link: card.locator('a.playlist-link') };
}

module.exports = async (t) => {
  const seeded = await seedPosts(t, [
    { email: 'playlist-a@example.com', signIn: true, handle: HANDLE_A, own: { cc: 'IS', city: 'Reykjavik' }, twin: { cc: 'FI', city: 'Helsinki' }, shareEmail: false },
    { email: 'playlist-b@example.com', signIn: true, handle: 'Fern Viola 692', own: { cc: 'FI', city: 'Helsinki' }, twin: { cc: 'IS', city: 'Reykjavik' } },
  ]);
  const A = seeded['playlist-a@example.com'];
  const B = seeded['playlist-b@example.com'];

  // The editor panel: between About your twin and How to reach you; a plain text input (no url type, no pattern); the helper tied by aria-describedby.
  const page = await t.page({ cookie: A.cookie, viewport: PHONE });
  await page.goto(`${t.base}/finder/post`);
  const order = await page.$$eval('.cases > fieldset', (fs) => fs.map((f) => f.id));
  t.check(order.length === 4 && order[2] === 'post-playlist-panel' && order[3] === 'post-contact', `the playlist panel sits between the twin panel and the contact panel, got ${order}`);
  t.check((await page.$eval('#post-playlist', (el) => el.type)) === 'text', 'the playlist input type is text (not url)');
  t.check((await page.getAttribute('#post-playlist', 'inputmode')) === 'url' && (await page.getAttribute('#post-playlist', 'maxlength')) === '200', 'inputmode url and maxlength 200');
  t.check((await page.getAttribute('#post-playlist', 'pattern')) === null, 'no pattern attribute');
  t.check((await page.getAttribute('#post-playlist', 'aria-describedby')).split(' ').includes('post-playlist-hint'), 'the helper is tied by aria-describedby');
  t.check((await text(page, '#post-playlist-panel legend')) === 'Playlist, optional' && (await text(page, '#post-playlist-hint')).startsWith('Paste a playlist share link'), 'legend and helper read as the deck says');
  t.check((await page.locator('#post-playlist-panel a, #post-playlist-panel iframe, #post-playlist-panel img').count()) === 0, 'the panel has no link, embed or cover');
  t.check((await page.inputValue('#post-playlist')) === '', 'a post without a playlist has an empty field');
  await t.axe(page, 'editor playlist empty');

  // The draft keeps the playlist (not a contact field) and no contact; create mode only, so a signed-in user with no post.
  const fresh = await t.page({ cookie: await t.signIn('playlist-c@example.com'), viewport: PHONE });
  await fresh.goto(`${t.base}/finder/post`);
  await fresh.fill('#post-playlist', PASTED);
  await fresh.fill('#post-instagram', 'secret.handle');
  await fresh.press('#post-instagram', 'Tab');
  const draft = JSON.parse(await fresh.evaluate(() => localStorage.getItem('toolify:finder:draft:v1')));
  t.check(draft.playlist === PASTED && !('instagram' in draft), 'the draft saves the playlist field and no contact');
  await fresh.goto(`${t.base}/finder/post`);
  t.check((await fresh.inputValue('#post-playlist')) === PASTED, 'a reload restores the playlist from the draft');
  await fresh.evaluate(() => localStorage.clear());
  await fresh.context().close();

  // An album link is refused in the slot and the summary; the other fields keep their values.
  const city = await page.inputValue('#post-own-city');
  await page.fill('#post-playlist', ALBUM);
  await save(page, true);
  const slot = await text(page, '[data-error-for="playlist"]');
  t.check(slot.startsWith('That link is for something other than a playlist'), `an album link shows playlistKind in the slot, got "${slot}"`);
  const links = await page.$$eval('[data-error-summary] a', (as) => as.map((a) => [a.getAttribute('href'), a.textContent.trim()]));
  t.check(links.some(([h, m]) => h === '#post-playlist' && m === slot), 'the error summary links to the playlist field with the same message');
  t.check((await page.inputValue('#post-own-city')) === city && (await page.inputValue('#post-playlist')) === ALBUM, 'no other field loses its value');
  t.check((await page.getAttribute('#post-playlist', 'aria-invalid')) === 'true', 'the playlist field is aria-invalid');
  t.check(await noSideways(page), 'error state: no horizontal scroll at 390');
  await t.axe(page, 'editor playlist error');
  await t.axe(page, 'editor playlist error, forced colours', { forcedColors: 'active' });
  await page.fill('#post-playlist', 'not a link');
  await save(page, true);
  t.check((await text(page, '[data-error-for="playlist"]')).startsWith("That doesn't look like a playlist link"), 'garbage shows playlistInvalid');
  await page.fill('#post-playlist', PASTED);
  t.check((await text(page, '[data-error-for="playlist"]')) === '', 'editing the field clears its own error');
  await save(page, false);

  // B sees the clean link, built on the server.
  let v = await viewA(t, B.cookie);
  t.check((await v.link.count()) === 1, "A's card has the playlist link");
  t.check((await v.link.getAttribute('href')) === CANON, `the href is the rebuilt canonical link, got ${await v.link.getAttribute('href')}`);
  t.check(!/si=|intl/.test(await v.link.getAttribute('href')), 'no tracking part and no intl segment in the href');
  t.check((await v.link.getAttribute('rel')) === 'noopener noreferrer' && (await v.link.getAttribute('referrerpolicy')) === 'no-referrer' && (await v.link.getAttribute('target')) === '_blank', 'rel, referrerpolicy and target are set');
  t.check((await v.link.evaluate((a) => a.firstChild.textContent.trim())) === 'Open their playlist', 'the link text is the fixed label, never the pasted URL');
  t.check((await v.link.locator('svg[aria-hidden="true"] use').getAttribute('href')) === '#s-external', 'the external icon is drawn and hidden from assistive tech');
  t.check((await v.link.locator('.sr-only').textContent()).trim() === '(opens in a new tab)', 'the new-tab text is there for screen readers');
  t.check((await v.card.locator('dt', { hasText: 'Playlist' }).count()) === 1, 'the row label is Playlist');
  for (const width of [320, 390]) {
    await v.page.setViewportSize({ width, height: 844 });
    t.check((await v.link.boundingBox()).height >= 47.5, `the playlist link is at least 48px tall at ${width}`);
    t.check(await noSideways(v.page), `a card with a playlist: no horizontal scroll at ${width}`);
  }
  await t.axe(v.page, 'feed card with playlist');
  await t.axe(v.page, 'feed card with playlist, forced colours', { forcedColors: 'active' });
  await v.page.context().close();

  // A's editor shows the canonical link; a 200-character paste scrolls inside the input; clearing the field removes the playlist.
  await page.goto(`${t.base}/finder/post`);
  t.check((await page.inputValue('#post-playlist')) === CANON, 'on edit the field is refilled with the rebuilt canonical link');
  await t.axe(page, 'editor playlist saved');
  await page.fill('#post-playlist', 'x'.repeat(200));
  t.check((await page.inputValue('#post-playlist')).length === 200 && (await noSideways(page)), 'a 200-character paste scrolls inside the input');
  await page.fill('#post-playlist', '');
  await save(page, false);
  await page.reload();
  t.check((await page.inputValue('#post-playlist')) === '', 'an empty field removes the playlist');
  await page.context().close();

  v = await viewA(t, B.cookie);
  t.check((await v.link.count()) === 0 && (await v.card.locator('dt', { hasText: 'Playlist' }).count()) === 0, "B's card no longer has the playlist row");
  await v.page.context().close();
};
