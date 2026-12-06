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

const decode = (s) => s.replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/&quot;/g, '"');

// Raw-body structure of the signed-out page (D-12, D-13): read from the response, not the live DOM, so nothing a script adds can hide a defect.
async function structure(t) {
  const res = await fetch(`${t.base}/finder/sign-in`);
  const html = await res.text();
  t.check(res.status === 200, `signed-out /finder/sign-in answers 200, got ${res.status}`);
  t.check((html.match(/<h1[\s>]/g) ?? []).length === 1, 'exactly one h1');
  const footer = /<footer\b[\s\S]*?<\/footer>/.exec(html)?.[0] ?? '';
  t.check(footer.includes('Not affiliated with or endorsed by'), 'the footer carries the non-affiliation line');
  t.check(/<meta name="robots" content="noindex"/.test(html), 'noindex meta is present');
  t.check((html.match(/api\.js\?render=explicit/g) ?? []).length === 1, 'exactly one Turnstile api.js script');
  t.check(/<form\b[^>]*data-finder-form="sign-in"/.test(html), 'form[data-finder-form="sign-in"] is present');
  t.check(!/\sdata-form[\s=>]/.test(html), 'no data-form attribute (the waitlist hook)');
  t.check(!/\sstyle=/i.test(html), 'no inline style attribute');
  const inline = [...html.matchAll(/<script\b([^>]*)>/gi)].filter(([, a]) => !/\bsrc=/.test(a) && !/type="application\/json"/.test(a));
  t.check(inline.length === 0, `no inline script besides application/json data blocks (found ${inline.length})`);
  t.check(!/<form\b[^>]*\sdata-form[\s=>]/.test(html) && !html.includes('scripts/form'), 'the waitlist form script is not on the page');
  // The status text is fixed copy chosen by key; a hostile value is never echoed.
  const status = async (q) => decode(/data-finder-status[^>]*>([^<]*)</.exec(await (await fetch(`${t.base}/finder/sign-in${q}`)).text())?.[1] ?? '');
  t.check((await status('?status=signedOut')) === "You're signed out.", 'status=signedOut shows the signed-out text');
  t.check((await status('?reason=ended')) === 'You were signed out. Sign in again to carry on.', 'reason=ended shows the session-ended text');
  t.check((await status('?status=%3Cb%3Ex%3C%2Fb%3E')) === '', 'an unknown status value shows nothing');
}

// A signed-in request never sees the form: 302 to safeNext(next), and never to another origin.
async function redirects(t, cookie) {
  const where = async (q) => {
    const res = await fetch(`${t.base}/finder/sign-in${q}`, { redirect: 'manual', headers: { cookie } });
    const loc = new URL(res.headers.get('location') ?? 'x:', t.base);
    return { status: res.status, origin: loc.origin, to: loc.pathname + loc.search };
  };
  const dflt = await where('');
  t.check(dflt.status === 302 && dflt.origin === t.base, 'signed in: /finder/sign-in is a same-origin 302');
  t.check(dflt.to === '/finder' || dflt.to === '/finder/post', `default destination is /finder or /finder/post, got ${dflt.to}`);
  t.check((await where('?next=%2Ffinder%2Frequests')).to === '/finder/requests', 'next=/finder/requests is honoured');
  for (const bad of ['%2F%2Fevil.example', 'https%3A%2F%2Fevil.example', '%2F%5Cevil.example', 'javascript%3Aalert(1)']) {
    const r = await where(`?next=${bad}`);
    t.check(r.status === 302 && r.origin === t.base && r.to === dflt.to, `next=${decodeURIComponent(bad)} lands on the default, got ${r.origin}${r.to}`);
  }
}

module.exports = async (t) => {
  await structure(t);
  const mouse = await signIn(t, 'signin-mouse@example.com', false);
  await mouse.context().close();
  const keys = await signIn(t, 'signin-keys@example.com', true);
  await keys.context().close();
  await redirects(t, await t.signIn('signin-redirect@example.com'));
};
