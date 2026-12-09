'use strict';
// /finder/settings in a real browser (390x844, 02-11): axe, the plain-form data request, sign out, then deleting an account by keyboard.
// Two addresses, because the 60 s OTP resend cooldown is per address.
const VIEWPORT = { width: 390, height: 844 };
const status = async (page) => ((await page.textContent('[data-finder-status]')) ?? '').trim();
const active = (page) => page.evaluate(() => document.activeElement?.textContent?.trim());

module.exports = async (t) => {
  const { base } = t;

  // Match updates, script off (a plain form post each way): Off with the English consent line directly above the button, then On with today's date, then Off again.
  const cookieM = await t.signIn('settings-e2e-m@example.com');
  const bare = await t.browser.newContext({ viewport: VIEWPORT, javaScriptEnabled: false });
  const i = cookieM.indexOf('=');
  await bare.addCookies([{ name: cookieM.slice(0, i), value: cookieM.slice(i + 1), url: base }]);
  const plain = await bare.newPage();
  await plain.goto(`${base}/finder/settings`);
  const panel = plain.locator('.finder-case', { has: plain.getByRole('heading', { name: 'Match updates' }) });
  const consent = 'When this is on, we email you at most once a day, only when you have new strong matches. The email gives a number and a link, never a name. You can turn this off here at any time, or with the link in every email.';
  t.check(((await panel.locator('.state').textContent()) ?? '').includes('Off'), 'match: off at first');
  t.check((await panel.locator('p.consent').textContent()).trim() === consent, 'match: the consent line is the exact English text');
  t.check(await panel.locator('p.consent + form button.btn-primary').count() === 1, 'match: the consent line sits directly above the primary Turn on button');
  await Promise.all([plain.waitForURL(`${base}/finder/settings?status=matchOnDone`), plain.getByRole('button', { name: 'Turn on match updates' }).click()]);
  t.check((await status(plain)) === 'Match updates are on.', 'match: the on status shows');
  const today = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' }).format(new Date());
  t.check(((await panel.locator('.state').textContent()) ?? '').includes(`Turned on ${today}.`), `match: On with today's date (${today})`);
  t.check((await panel.locator('p.consent').count()) === 0, 'match: no consent line while on');
  t.check((await panel.locator('button.btn-outline:not(.btn-outline-danger)', { hasText: 'Turn off match updates' }).count()) === 1, 'match: Turn off is outlined, never danger');
  await Promise.all([plain.waitForURL(`${base}/finder/settings?status=matchOffDone`), plain.getByRole('button', { name: 'Turn off match updates' }).click()]);
  t.check((await status(plain)) === 'Match updates are off.', 'match: the off status shows');
  t.check((await panel.locator('p.consent').count()) === 1, 'match: the consent line is back while off');
  await bare.close();

  // Language: the panel order, a choice that does not submit on change, then Save language lands on the Spanish page (stored, so no Accept-Language needed).
  const cookieL = await t.signIn('settings-e2e-l@example.com');
  const lp = await t.page({ cookie: cookieL, viewport: VIEWPORT });
  await lp.goto(`${base}/finder/settings`);
  const heads = (await lp.locator('.finder-case > h2').allTextContents()).map((h) => h.trim());
  t.check(heads.join('|') === 'Account|Language|Match updates|Your data|Delete your account', `panel order, got ${heads.join('|')}`);
  t.check((await lp.locator('select[name="locale"] option').allTextContents()).join('|') === 'English|Español|Português (Brasil)', 'the language options are named in their own language');
  t.check((await lp.locator('select[name="locale"] option[lang="es"]').count()) === 1, 'each option carries its lang');
  await lp.selectOption('select[name="locale"]', 'es');
  await lp.waitForTimeout(300);
  t.check(new URL(lp.url()).pathname === '/finder/settings' && !lp.url().includes('status='), 'choosing a language does not submit');
  await Promise.all([lp.waitForURL(`${base}/finder/settings?status=localeDone`), lp.getByRole('button', { name: 'Save language' }).click()]);
  t.check((await lp.getAttribute('html', 'lang')) === 'es', 'html lang is es after saving');
  t.check((await status(lp)) === 'Idioma guardado.', `the Spanish done message, got ${await status(lp)}`);
  t.check((await lp.locator('label[for="locale-select"]').textContent()).trim() === 'Idioma (Language)', 'the label reads Idioma (Language) in es');
  t.check((await lp.locator('p.consent').getAttribute('lang')) === 'en', 'the consent line is wrapped in lang="en" on the es page');
  await lp.context().close();

  // Your data: one primary, the download is a plain post that saves in place, and the fourth export of the day shows the limit.
  const cookieX = await t.signIn('settings-e2e-x@example.com');
  const xp = await t.page({ cookie: cookieX, viewport: VIEWPORT });
  await xp.goto(`${base}/finder/settings`);
  const data = xp.locator('.finder-case', { has: xp.getByRole('heading', { name: 'Your data' }) });
  t.check((await data.locator('.btn-primary').count()) === 1 && (await data.locator('.btn-primary').textContent()).trim() === 'Download my data', 'data: Download my data is the only primary');
  t.check((await data.locator('form[action="/api/finder/data-request"] .btn-outline').count()) === 1, 'data: Request my data is the outlined button');
  const fileDay = new Date().toISOString().slice(0, 10);
  for (let n = 1; n <= 3; n++) {
    const [dl] = await Promise.all([xp.waitForEvent('download'), data.getByRole('button', { name: 'Download my data' }).click()]);
    t.check(dl.suggestedFilename() === `toolify-data-${fileDay}.json`, `data: file name, got ${dl.suggestedFilename()}`);
    const doc = JSON.parse(require('node:fs').readFileSync(await dl.path(), 'utf8'));
    t.check(typeof doc === 'object' && doc !== null, 'data: the download parses as JSON');
    t.check(new URL(xp.url()).pathname === '/finder/settings' && !xp.url().includes('status='), 'data: the page did not navigate');
    // The message waits 1.5 s (a refused export unloads the page first), so poll for it; the busy state below lasts 3 s.
    await xp.waitForFunction(() => document.querySelector('[data-finder-status]')?.textContent.trim() === 'Your download has started.', null, { timeout: 4000 }).catch(() => {});
    t.check((await status(xp)) === 'Your download has started.', 'data: the started message shows');
    const busy = data.locator('form[action="/api/finder/export"] button');
    t.check((await busy.getAttribute('aria-busy')) === 'true' && (await busy.textContent()).trim() === 'Preparing…', 'data: busy while preparing');
    await xp.waitForFunction(() => !document.querySelector('form[action="/api/finder/export"] button[aria-busy]'), null, { timeout: 8000 });
    t.check((await busy.textContent()).trim() === 'Download my data', 'data: the button is re-enabled after the download');
  }
  await Promise.all([xp.waitForURL(`${base}/finder/settings?status=exportLimit#data-alert`), data.getByRole('button', { name: 'Download my data' }).click()]);
  t.check((await xp.locator('[data-alert="data"]').textContent()).trim() === 'You can download your data 3 times a day. Try again tomorrow.', 'data: the limit message shows in the Your data alert');
  await xp.waitForFunction(() => document.activeElement?.getAttribute('data-alert') === 'data', null, { timeout: 4000 }).catch(() => {});
  t.check((await xp.evaluate(() => document.activeElement?.getAttribute('data-alert'))) === 'data', 'data: the alert takes focus after the reload');
  t.check((await xp.locator('form[action="/api/finder/export"] button[aria-busy]').count()) === 0, 'data: the button is usable after the limit');
  await xp.goto(`${base}/finder/settings?status=exportFailed`);
  t.check((await xp.locator('[data-alert="data"]').textContent()).trim() === "We couldn't make your file. Try again in a minute, or use the email request.", 'data: the failed message shows');
  // Preference failures land in the Match updates alert.
  await xp.goto(`${base}/finder/settings?status=rateLimited`);
  t.check((await xp.locator('[data-alert="match"]').textContent()).trim() === 'Too many attempts from this connection. Wait a minute and try again.', 'match: rate-limited alert');
  await xp.goto(`${base}/finder/settings?status=server`);
  t.check((await xp.locator('[data-alert="match"]').textContent()).trim().startsWith('Something went wrong on our side'), 'match: server alert');
  await t.axe(xp, 'settings, server alert');
  await xp.context().close();

  // Request my data (a plain form post: the status shows after the 303 back) and sign out.
  const cookie = await t.signIn('settings-e2e-a@example.com');
  const page = await t.page({ cookie, viewport: VIEWPORT });
  await page.goto(`${base}/finder/settings`);
  t.check((await page.locator('h1').count()) === 1, 'one h1');
  t.check((await page.locator('form[method="post"][action="/api/finder/data-request"]').count()) === 1, 'the data request is a plain form');
  await t.axe(page, 'settings');

  await Promise.all([page.waitForURL(`${base}/finder/settings?status=dataDone`), page.getByRole('button', { name: 'Request my data' }).click()]);
  t.check((await status(page)) === "Request received. We'll email you within one month.", 'the done status shows after the data request');
  // A second request the same day is refused: the Your data panel carries it (not the Match updates alert), in English.
  await Promise.all([page.waitForURL(`${base}/finder/settings?status=dataLimited#data-alert`), page.getByRole('button', { name: 'Request my data' }).click()]);
  t.check((await page.locator('[data-alert="data"]').textContent()).trim().startsWith('Too many attempts') && (await page.locator('[data-alert="match"]').textContent()).trim() === '', 'a refused data request shows in the Your data alert only');

  await Promise.all([page.waitForURL(`${base}/finder/sign-in?status=signedOut`), page.getByRole('button', { name: 'Sign out' }).click()]);
  t.check((await status(page)) === "You're signed out.", 'the signed-out status shows after sign out');
  await page.goto(`${base}/finder/settings`);
  t.check(new URL(page.url()).pathname === '/finder/sign-in', 'settings redirects to sign-in once signed out');
  await page.context().close();

  // Delete the account by keyboard: the dialog opens on Keep my account, the confirm lands on sign-in with the deleted status.
  const cookie2 = await t.signIn('settings-e2e-b@example.com');
  const del = await t.page({ cookie: cookie2, viewport: VIEWPORT });
  await del.goto(`${base}/finder/settings`);
  await del.focus('[data-opens="dlg-delete-account"]');
  await del.keyboard.press('Enter');
  await del.waitForSelector('dialog#dlg-delete-account[open]');
  t.check((await active(del)) === 'Keep my account', `the dialog opens with focus on Keep my account, got ${await active(del)}`);
  await t.axe(del, 'settings, delete dialog open');
  await del.keyboard.press('Tab');
  t.check((await active(del)) === 'Delete my account', 'Tab reaches the confirm button');
  await Promise.all([del.waitForURL(`${base}/finder/sign-in?status=deleted`), del.keyboard.press('Enter')]);
  t.check((await status(del)) === 'Your account is deleted.', 'the deleted status shows after deletion');
  await del.context().close();

  const old = await t.page({ cookie: cookie2, viewport: VIEWPORT });
  await old.goto(`${base}/finder/settings`);
  t.check(new URL(old.url()).pathname === '/finder/sign-in', 'the old session cookie no longer opens settings');
  await old.context().close();
};
