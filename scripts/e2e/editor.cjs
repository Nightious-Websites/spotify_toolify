'use strict';
// /finder/post in a real browser (390x844): signed-out redirect, axe, the error summary, the city typeahead (no request before a country,
// one request per pause, a stale answer never lands, free text and failed suggestions), then publish with Turnstile and the success panel.
const VIEWPORT = { width: 390, height: 844 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const text = async (page, sel) => ((await page.textContent(sel)) ?? '').trim();
const focused = (page, sel) => page.evaluate((s) => document.activeElement?.matches(s) ?? false, sel);
const options = (page, list) => page.$$eval(`${list} option`, (os) => os.map((o) => o.value));
// The Turnstile test widget writes its token into a hidden input once it has run.
const turnstileReady = (page) =>
  page.waitForFunction(() => document.querySelector('input[name="cf-turnstile-response"]')?.value, null, { timeout: 20000 });

async function summary(t, page) {
  await page.click('[data-submit]');
  t.check(await focused(page, '[data-error-summary] h2'), 'a failed submit moves focus to the error summary heading');
  const links = await page.$$eval('[data-error-summary] a', (as) => as.map((a) => a.getAttribute('href')));
  for (const id of ['#post-own-cc', '#post-own-city', '#post-twin-cc', '#post-twin-city', '#post-contact'])
    t.check(links.includes(id), `the summary links to ${id}`);
  t.check(links.length === 5, `exactly the five required fields are listed, got ${links.length}`);
  t.check((await page.getAttribute('#post-own-cc', 'aria-invalid')) === 'true', 'an invalid field is aria-invalid');
  await page.click('[data-error-summary] a[href="#post-own-cc"]');
}

const DRAFT_KEY = 'toolify:finder:draft:v1';
const draftValue = (page) => page.evaluate((k) => localStorage.getItem(k), DRAFT_KEY);
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);
const RESTORED = 'We restored your draft from this device.';

// Draft (R-09): location and clue fields are kept across a reload; contacts never reach storage. Navigates with goto, not reload, so the
// browser's own form restoration cannot stand in for the draft.
async function draft(t, page, url) {
  const notice = '[data-draft-restored]';
  t.check((await text(page, '.finder-head > .caption:last-child')) === 'We keep a draft of this form on this device until you publish.', 'the static draft caption sits in the form head');
  t.check(await page.isHidden(notice), 'no restored notice without a draft');

  await page.selectOption('#post-own-cc', 'ES');
  await page.fill('#post-own-city', 'Mataro');
  await page.press('#post-own-city', 'Tab'); // blur first: its status line would shift the layout under the click
  await page.click('details[data-clues="own"] summary');
  await page.fill('#post-own-genre', 'Dream pop');
  await page.fill('#post-instagram', 'secret.handle');
  await page.check('#post-share-email');
  await page.press('#post-instagram', 'Tab'); // change fires on blur
  const saved = JSON.parse(await draftValue(page));
  t.check(saved.own_cc === 'ES' && saved.own_city === 'Mataro' && saved.own_genre === 'Dream pop', 'a change saves the location and clue fields');
  t.check(!Object.keys(saved).some((k) => /instagram|discord|other$|email|turnstile/.test(k)), `no contact key in the draft, got ${Object.keys(saved)}`);
  t.check(!(await draftValue(page)).includes('secret.handle'), 'the contact value is nowhere in the stored draft');

  await page.goto(url);
  t.check((await page.inputValue('#post-own-cc')) === 'ES' && (await page.inputValue('#post-own-city')) === 'Mataro', 'a reload restores country and city');
  t.check((await page.inputValue('#post-own-genre')) === 'Dream pop', 'a reload restores a clue');
  t.check(await page.$eval('details[data-clues="own"]', (d) => d.open), 'the clue details open when a clue is restored');
  t.check((await text(page, '[data-clues-count="own"]')) === '1 added', 'the clue count follows the restored draft');
  t.check((await text(page, '#post-own-city-helper')) !== 'Choose a country first to see matches.', 'the city helper follows the restored country');
  t.check((await page.inputValue('#post-instagram')) === '' && !(await page.isChecked('#post-share-email')), 'contacts are never restored');
  t.check(await page.isVisible(notice), 'the restored notice is shown');
  t.check((await text(page, `${notice} .caption`)) === RESTORED, 'the notice reads as the deck says');

  // Clear draft empties the form, drops the key and puts focus on the first field.
  await page.click(`${notice} button`);
  t.check((await draftValue(page)) === null, 'Clear draft removes the key');
  t.check((await page.inputValue('#post-own-cc')) === '' && (await page.inputValue('#post-own-city')) === '' && (await page.inputValue('#post-own-genre')) === '', 'Clear draft empties the fields');
  t.check(await page.isHidden(notice), 'Clear draft hides the notice');
  t.check(await focused(page, '#post-own-cc'), 'focus moves to the first field after Clear draft');

  // A malformed value is removed silently and the form loads empty.
  for (const bad of ['{nope', '[1,2]', '"text"']) {
    await page.evaluate(([k, v]) => localStorage.setItem(k, v), [DRAFT_KEY, bad]);
    await page.goto(url);
    t.check((await draftValue(page)) === null, `a malformed draft ${bad} is removed`);
    t.check((await page.inputValue('#post-own-cc')) === '' && (await page.isHidden(notice)), `a malformed draft ${bad} loads an empty form with no notice`);
  }
}

// QUAL-01 on the create form: no sideways scroll at 320x568 and at 400% zoom (a 1280x1024 window zoomed to 400% is a 320x256 CSS
// viewport), an 80-character city stays inside its panel, and axe is clean with forced colours and reduced motion.
async function harden(t, cookie) {
  for (const [width, height, label] of [[320, 568, '320x568'], [320, 256, '400% zoom']]) {
    const page = await t.page({ cookie, viewport: { width, height } });
    await page.goto(`${t.base}/finder/post`);
    t.check(await noSideways(page), `create form: no horizontal scroll at ${label}`);
    const panel = () => page.$eval('#post-own-city', (el) => el.closest('.panel').getBoundingClientRect().width);
    const before = await panel();
    await page.fill('#post-own-city', 'Wm'.repeat(40)); // 80 characters, no break opportunity
    await page.press('#post-own-city', 'Tab');
    await page.click('details[data-clues="own"] summary');
    await page.fill('#post-own-genre', 'Gm'.repeat(40));
    t.check((await panel()) === before, `an 80-character city does not widen the panel at ${label}`);
    t.check(await noSideways(page), `80-character values: no horizontal scroll at ${label}`);
    await page.fill('#post-own-city', '');
    await page.click('[data-submit]');
    await page.waitForSelector('[data-error-summary] a');
    t.check(await noSideways(page), `error summary: no horizontal scroll at ${label}`);
    await page.context().close();
  }
  const page = await t.page({ cookie, viewport: VIEWPORT, forcedColors: 'active', reducedMotion: 'reduce' });
  await page.goto(`${t.base}/finder/post`);
  t.check(await page.evaluate(() => matchMedia('(forced-colors: active)').matches && matchMedia('(prefers-reduced-motion: reduce)').matches), 'forced colours and reduced motion are on');
  await t.axe(page, 'editor create, forced colours', { forcedColors: 'active' });
  await page.click('details[data-clues="own"] summary');
  await page.click('[data-submit]');
  await page.waitForSelector('[data-error-summary] a');
  await t.axe(page, 'editor create errors, forced colours', { forcedColors: 'active' });
  await page.context().close();
}

async function typeahead(t, page, copy) {
  let requests = 0;
  page.on('request', (r) => r.url().includes('/api/finder/cities') && requests++);
  const city = page.locator('#post-own-city');

  // Nothing is asked until the side's country is chosen.
  await city.fill('Barc');
  await sleep(700);
  t.check(requests === 0, 'no city request before a country is chosen');
  t.check((await text(page, '#post-own-city-helper')) === copy.cityNeedCountry, 'the helper asks for a country first');
  await city.fill('');

  // A slow answer to an older query must be dropped when the user keeps typing (the request is aborted).
  await page.route('**/api/finder/cities*', async (route) => {
    if (new URL(route.request().url()).searchParams.get('q') !== 'Ba') return route.continue();
    await sleep(900);
    await route.fulfill({ json: { ok: true, cities: [{ id: 1, name: 'STALE', region: null }] } }).catch(() => {});
  });
  await page.selectOption('#post-own-cc', 'ES');
  t.check((await text(page, '#post-own-city-helper')) === copy.cityHelper, 'the helper reads normally once a country is chosen');
  await city.pressSequentially('Ba');
  await sleep(450);
  await city.pressSequentially('r');
  await sleep(1500);
  t.check(!(await options(page, '#cities-own')).includes('STALE'), 'an aborted request leaves no stale options');
  await page.unroute('**/api/finder/cities*');

  // One request per pause, however fast the typing.
  requests = 0;
  await city.pressSequentially('celona', { delay: 40 });
  await sleep(900);
  t.check(requests === 1, `one request after the pause, got ${requests}`);
  const match = (await options(page, '#cities-own')).find((v) => v.startsWith('Barcelona'));
  t.check((await page.inputValue('input[name="own_geoname_id"]')) === '', 'typed text without an exact option match leaves the id empty');
  await city.fill(match);
  t.check((await page.inputValue('input[name="own_geoname_id"]')) !== '', 'an exact option match sets the hidden geoname id');
  await city.blur();
  t.check((await text(page, '[data-side="own"] [data-city-status]')) === copy.cityMatched, 'blur announces the match');
  await city.fill('Barcelon');
  t.check((await page.inputValue('input[name="own_geoname_id"]')) === '', 'editing the match clears the id');
  await city.fill(match);

  // Twin: free text is accepted, then a failing suggestion service says so.
  const twin = page.locator('#post-twin-city');
  const twinStatus = '[data-side="twin"] [data-city-status]';
  await page.selectOption('#post-twin-cc', 'PT');
  await twin.fill('Quinta do Teste');
  await sleep(600);
  await twin.blur();
  t.check((await text(page, twinStatus)) === copy.cityFree, 'free text reads as typed in your own words');
  t.check((await page.inputValue('input[name="twin_geoname_id"]')) === '', 'free text has no geoname id');
  await page.route('**/api/finder/cities*', (route) => route.abort());
  await twin.focus();
  await twin.fill('Quinta do Teste 2');
  await sleep(700);
  await twin.blur();
  t.check((await text(page, twinStatus)) === copy.citySuggestFail, 'a failed lookup says suggestions are not loading');
  await page.unroute('**/api/finder/cities*');
  await twin.fill('Quinta do Teste');
}

module.exports = async (t) => {
  const res = await fetch(`${t.base}/finder/post`, { redirect: 'manual' });
  t.check(res.status === 302 && res.headers.get('location') === '/finder/sign-in?next=%2Ffinder%2Fpost', 'signed out: /finder/post redirects to sign-in with next');

  const cookie = await t.signIn('editor-create@example.com');
  const page = await t.page({ cookie, viewport: VIEWPORT });
  await page.goto(`${t.base}/finder/post`);
  const copy = JSON.parse(await page.textContent('[data-finder-copy]'));
  t.check((await page.locator('h1').count()) === 1 && (await text(page, 'h1')) === 'Write your post', 'create mode: one h1, "Write your post"');
  t.check((await page.locator('a[href^="https://www.geonames.org"]').count()) === 1, 'the GeoNames credit links to geonames.org, once');
  t.check((await page.locator('[data-turnstile]').count()) === 1, 'create mode has the Turnstile slot');
  await t.axe(page, 'editor create');

  await harden(t, cookie);
  await draft(t, page, `${t.base}/finder/post`);
  await summary(t, page);
  await typeahead(t, page, copy);

  await page.check('#post-share-email');
  await page.press('#post-share-email', 'Tab');
  const mid = JSON.parse(await draftValue(page));
  t.check(mid.own_cc === 'ES' && !('share_email' in mid) && !('instagram' in mid), 'the draft before publish holds location only');
  await turnstileReady(page);
  await page.click('[data-submit]');
  await page.waitForSelector('[data-created]:not([hidden])', { timeout: 15000 });
  t.check((await draftValue(page)) === null, 'publishing clears the draft');
  t.check(await focused(page, '[data-created] h2'), 'focus moves to the success heading');
  t.check((await text(page, '[data-created] h2')) === 'Your post is on its way.', 'the success heading is shown');
  t.check(await page.isHidden('form[data-finder-form="post"]'), 'the form body is replaced by the success panel');

  await page.goto(`${t.base}/finder/post`);
  t.check((await text(page, 'h1')) === 'Edit your post', 'after publishing, /finder/post is the edit form');
  await edit(t, page, cookie);
  await page.context().close();
};

// Edit mode: server-rendered values, optional clues, Save, and the delete dialog by keyboard only.
async function edit(t, page, cookie) {
  const caption = await text(page, '.finder-head .caption');
  t.check(/^Expires .+ Editing doesn't extend it\.$/.test(caption), `the expiry caption is shown, got "${caption}"`);
  t.check((await page.inputValue('#post-own-cc')) === 'ES' && (await page.inputValue('#post-twin-city')) === 'Quinta do Teste', 'edit values are rendered by the server');
  t.check(await page.isChecked('#post-share-email'), 'the share-email choice is rendered');
  t.check((await page.locator('[data-turnstile]').count()) === 1, 'edit mode has the Turnstile slot (WR-04)');
  t.check(!(await page.$eval('details[data-clues="own"]', (d) => d.open)), 'clues stay closed while empty');
  await t.axe(page, 'editor edit');
  const forced = await t.page({ cookie, viewport: VIEWPORT, forcedColors: 'active', reducedMotion: 'reduce' });
  await forced.goto(`${t.base}/finder/post`);
  await t.axe(forced, 'editor edit, forced colours', { forcedColors: 'active' });
  await forced.context().close();

  await page.click('details[data-clues="own"] summary');
  await page.fill('#post-own-genre', 'Dream pop');
  t.check((await text(page, '[data-clues-count="own"]')) === '1 added', 'the "{n} added" caption follows the clues');
  await turnstileReady(page);
  await page.click('[data-submit]');
  await page.waitForFunction(() => document.querySelector('[data-finder-status]')?.textContent === 'Changes saved.', null, { timeout: 10000 });
  t.check(await focused(page, '[data-submit]'), 'focus stays on Save after a save');
  await page.reload();
  t.check(await page.$eval('details[data-clues="own"]', (d) => d.open), 'clues open on edit when a value exists');
  t.check((await page.inputValue('#post-own-genre')) === 'Dream pop', 'the saved clue is rendered');
  t.check((await text(page, '[data-clues-count="own"]')) === '1 added', 'the caption is rendered with the count');

  const dialog = '#dlg-delete-post';
  const open = () => page.$eval(dialog, (d) => d.open);
  await page.focus('[data-opens="dlg-delete-post"]');
  await page.keyboard.press('Enter');
  t.check(await open(), 'Enter on Delete my post opens the dialog');
  t.check(await page.evaluate(() => document.activeElement?.textContent?.trim() === 'Keep my post'), 'initial focus is the safe action, Keep my post');
  await page.keyboard.press('Escape');
  await page.waitForFunction((sel) => !document.querySelector(sel).open, dialog);
  t.check(await focused(page, '[data-opens="dlg-delete-post"]'), 'Esc closes the dialog and focus returns to the trigger');
  t.check((await page.locator('h1').textContent()) === 'Edit your post', 'dismissing deletes nothing');

  await dialogOverflow(t, page, dialog);

  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  t.check(await page.evaluate(() => document.activeElement?.value === 'confirm'), 'Tab reaches the confirm button');
  await page.keyboard.press('Enter');
  await page.waitForURL(/\/finder\?status=postDeleted$/, { timeout: 10000 });
  await page.goto(`${t.base}/finder/post`);
  t.check((await text(page, 'h1')) === 'Write your post', 'after deleting, /finder/post is the create form again');
}

// The delete dialog at 320x568 and at 400% zoom: it fits the viewport, scrolls inside itself, and the page behind stays where it was.
async function dialogOverflow(t, page, dialog) {
  for (const [height, label] of [[568, '320x568'], [256, '400% zoom']]) {
    await page.setViewportSize({ width: 320, height });
    t.check(await noSideways(page), `edit form: no horizontal scroll at ${label}`);
    await page.focus('[data-opens="dlg-delete-post"]');
    await page.keyboard.press('Enter');
    await sleep(500); // smooth scrolling from the focus and the open transition settle first
    const scrollBefore = await page.evaluate(() => scrollY);
    const d = await page.$eval(dialog, (el) => ({ fits: el.getBoundingClientRect().height <= innerHeight, wide: el.getBoundingClientRect().width <= innerWidth, scrolls: el.scrollHeight > el.clientHeight, overflowY: getComputedStyle(el).overflowY }));
    t.check(d.fits && d.wide, `the delete dialog fits the viewport at ${label}`);
    if (height === 256) t.check(d.scrolls && d.overflowY === 'auto', `the delete dialog scrolls inside itself at ${label}`);
    const box = await page.locator(dialog).boundingBox();
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.wheel(0, 2000);
    await sleep(300);
    // Only a dialog that overflows is a scroll container with something to scroll, so only then does overscroll-behavior hold the page.
    // A dialog that fits lets the wheel chain to the page (Chromium); that is recorded for 02-15, which owns the shared dialog.
    if (d.scrolls) {
      t.check((await page.evaluate(() => scrollY)) === scrollBefore, `the page behind the dialog does not scroll at ${label}`);
      t.check((await page.$eval(dialog, (el) => el.scrollTop)) > 0, `the wheel scrolled the dialog itself at ${label}`);
    }
    await page.keyboard.press('Escape');
    await page.waitForFunction((sel) => !document.querySelector(sel).open, dialog);
  }
  await page.setViewportSize(VIEWPORT);
}
