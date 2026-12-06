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

  await summary(t, page);
  await typeahead(t, page, copy);

  await page.check('#post-share-email');
  await turnstileReady(page);
  await page.click('[data-submit]');
  await page.waitForSelector('[data-created]:not([hidden])', { timeout: 15000 });
  t.check(await focused(page, '[data-created] h2'), 'focus moves to the success heading');
  t.check((await text(page, '[data-created] h2')) === 'Your post is on its way.', 'the success heading is shown');
  t.check(await page.isHidden('form[data-finder-form="post"]'), 'the form body is replaced by the success panel');

  await page.goto(`${t.base}/finder/post`);
  t.check((await text(page, 'h1')) === 'Edit your post', 'after publishing, /finder/post is the edit form');
  await page.context().close();
};
