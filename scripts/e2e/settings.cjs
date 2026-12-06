'use strict';
// /finder/settings in a real browser (390x844, 02-11): axe, the plain-form data request, sign out, then deleting an account by keyboard.
// Two addresses, because the 60 s OTP resend cooldown is per address.
const VIEWPORT = { width: 390, height: 844 };
const status = async (page) => ((await page.textContent('[data-finder-status]')) ?? '').trim();
const active = (page) => page.evaluate(() => document.activeElement?.textContent?.trim());

module.exports = async (t) => {
  const { base } = t;

  // Request my data (a plain form post: the status shows after the 303 back) and sign out.
  const cookie = await t.signIn('settings-e2e-a@example.com');
  const page = await t.page({ cookie, viewport: VIEWPORT });
  await page.goto(`${base}/finder/settings`);
  t.check((await page.locator('h1').count()) === 1, 'one h1');
  t.check((await page.locator('form[method="post"][action="/api/finder/data-request"]').count()) === 1, 'the data request is a plain form');
  await t.axe(page, 'settings');

  await Promise.all([page.waitForURL(`${base}/finder/settings?status=dataDone`), page.getByRole('button', { name: 'Request my data' }).click()]);
  t.check((await status(page)) === "Request received. We'll email you within one month.", 'the done status shows after the data request');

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
