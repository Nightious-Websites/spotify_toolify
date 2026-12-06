'use strict';
// /finder/sign-in in a real browser (390x844): axe, partial-form errors that send nothing, then the full email-code sign-in once with the
// mouse and once with the keyboard only. Each run uses its own address (60 s resend cooldown and hour caps are per address).
const fs = require('node:fs');
const { codeFromLog } = require('../lib/finder-session.cjs');

const VIEWPORT = { width: 390, height: 844 };
const NEXT = '/finder/settings';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const stubCount = (logPath, email) => fs.readFileSync(logPath, 'utf8').split('\n').filter((l) => l.includes('MAIL_STUB') && l.includes(email)).length;

async function readCode(t, email) {
  for (let i = 0; i < 60; i++) {
    const code = codeFromLog(t.logPath, email);
    if (code) return code;
    await sleep(250);
  }
  throw new Error(`no MAIL_STUB code for ${email} within 15 s`);
}

const text = async (page, sel) => ((await page.textContent(sel)) ?? '').trim();
// The Turnstile test widget writes its token into a hidden input once it has run.
const turnstileReady = (page) =>
  page.waitForFunction(() => document.querySelector('input[name="cf-turnstile-response"]')?.value, null, { timeout: 20000 });

async function partials(t, page, copy) {
  const send = page.locator('[data-send]');
  await send.click();
  t.check((await text(page, '[data-error-for="email"]')) === copy.emailEmpty, 'empty form shows emailEmpty');
  t.check((await text(page, '[data-error-for="age"]')) === copy.ageRequired, 'empty form shows ageRequired');
  t.check((await page.getAttribute('#signin-email', 'aria-invalid')) === 'true', 'email is aria-invalid after a failed submit');
  t.check(await page.evaluate(() => document.activeElement?.id === 'signin-email'), 'focus goes to the first invalid field');

  const addr = 'partial@example.com';
  await page.fill('#signin-email', addr);
  await send.click();
  t.check((await text(page, '[data-error-for="email"]')) === '', 'a valid email clears its error');
  t.check((await text(page, '[data-error-for="age"]')) === copy.ageRequired, 'email without the 18+ box shows ageRequired');
  await page.fill('#signin-email', '');
  await page.check('#signin-age');
  await send.click();
  t.check((await text(page, '[data-error-for="email"]')) === copy.emailEmpty, 'ticked box without an email shows emailEmpty');
  await page.fill('#signin-email', 'not-an-email');
  await send.click();
  t.check((await text(page, '[data-error-for="email"]')) === copy.emailInvalid, 'a malformed email shows emailInvalid');
  await sleep(750);
  t.check(stubCount(t.logPath, addr) === 0 && !fs.readFileSync(t.logPath, 'utf8').includes('not-an-email'), 'nothing was sent for any partial form');
  await page.fill('#signin-email', '');
  await page.uncheck('#signin-age');
}

// Steps 1 and 2 are the same page; `keyboard` swaps every click for Tab, Space and Enter.
async function signIn(t, email, keyboard) {
  const page = await t.page({ viewport: VIEWPORT });
  await page.goto(`${t.base}/finder/sign-in?next=${encodeURIComponent(NEXT)}`);
  const copy = JSON.parse(await page.textContent('[data-finder-copy]'));
  const h1 = page.locator('h1');
  t.check((await h1.count()) === 1, 'one h1');
  const title1 = await page.title();

  if (!keyboard) {
    await t.axe(page, 'sign-in step 1');
    await partials(t, page, copy);
  }

  if (keyboard) {
    for (let i = 0; i < 12 && !(await page.evaluate(() => document.activeElement?.id === 'signin-email')); i++) await page.keyboard.press('Tab');
    t.check(await page.evaluate(() => document.activeElement?.id === 'signin-email'), 'Tab reaches the email field');
    await page.keyboard.type(email);
    await page.keyboard.press('Tab');
    t.check(await page.evaluate(() => document.activeElement?.id === 'signin-age'), 'Tab moves to the 18+ box');
    await page.keyboard.press('Space');
    t.check(await page.isChecked('#signin-age'), 'Space ticks the 18+ box');
  } else {
    await page.fill('#signin-email', email);
    await page.check('#signin-age');
  }
  await turnstileReady(page);
  if (keyboard) {
    for (let i = 0; i < 4 && !(await page.evaluate(() => document.activeElement?.matches('[data-send]'))); i++) await page.keyboard.press('Tab');
    t.check(await page.evaluate(() => document.activeElement?.matches('[data-send]')), 'Tab reaches the send button');
    await page.keyboard.press('Enter');
  } else await page.click('[data-send]');

  // Step 2: the h1 and title change, focus is on the h1, the code field is next.
  await page.waitForFunction((c) => document.querySelector('h1')?.textContent === c, copy.codeH1, { timeout: 15000 });
  t.check((await page.title()) === copy.codeTitle && (await page.title()) !== title1, 'document.title changes on the code step');
  t.check(await page.evaluate(() => document.activeElement === document.querySelector('h1')), 'focus moves to the h1');
  t.check((await text(page, '[data-code-intro]')).includes(email), 'the code intro names the address');
  const code = page.locator('#signin-code');
  for (const [k, v] of Object.entries({ autocomplete: 'one-time-code', inputmode: 'numeric', pattern: '\\d{6}', maxlength: '6', type: 'text' }))
    t.check((await code.getAttribute(k)) === v, `code input has ${k}="${v}"`);
  t.check((await page.getAttribute('[data-resend]', 'aria-disabled')) === 'true', 'resend is disabled after a send');
  t.check(await page.locator('[data-resend-wait]').isVisible(), 'the static resend caption is shown');
  t.check(await page.isHidden('[data-step-email]'), 'the email step is swapped out');
  if (!keyboard) await t.axe(page, 'sign-in step 2');

  const digits = await readCode(t, email);
  if (keyboard) {
    await page.keyboard.press('Tab');
    t.check(await page.evaluate(() => document.activeElement?.id === 'signin-code'), 'Tab from the h1 reaches the code field');
    await page.keyboard.type(digits);
    await page.keyboard.press('Enter');
  } else {
    await code.fill(digits);
    await page.click('[data-verify]');
  }
  await page.waitForURL(`${t.base}${NEXT}`, { timeout: 15000 });
  t.check((await text(page, 'main')).includes(email), 'the landing page names the signed-in address');
  return page;
}

module.exports = async (t) => {
  const mouse = await signIn(t, 'signin-mouse@example.com', false);
  await mouse.context().close();
  const keys = await signIn(t, 'signin-keys@example.com', true);
  await keys.context().close();
};
