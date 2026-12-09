'use strict';
// /finder/unsubscribe in a real browser (390x844, 02.1-18): the signed-out confirm, apply and done flow by keyboard with script off and with script on
// (busy label, a second press ignored, focus on the done h1), the repeat as success, and the invalid state. Users are plain inserts (no session needed).
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { execSql } = require('../lib/e2e-seed.cjs');
const { unsubToken } = require('../lib/unsub-token.cjs');

const root = path.join(__dirname, '..', '..');
const VIEWPORT = { width: 390, height: 844 };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const optedIn = (t, id) => {
  const sql = `SELECT digest_opt_in AS n FROM notification_prefs WHERE user_id = '${id}'`;
  const r = spawnSync('npx', ['wrangler', 'd1', 'execute', 'DB', '--local', ...t.persist, '--json', '--command', sql], { cwd: root, encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`reading notification_prefs failed:\n${r.stdout}\n${r.stderr}`);
  return JSON.parse(r.stdout.slice(r.stdout.indexOf('[')))[0].results[0]?.n;
};

// Tab until the primary button holds focus (the skip link and header links come first).
async function tabToPrimary(t, page, where) {
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.matches('form[data-unsub] button[type="submit"]'))) return;
  }
  throw new Error(`${where}: Tab never reached the primary button`);
}

module.exports = async (t) => {
  const { base } = t;
  const at = new Date().toISOString();
  const ids = ['unsub-e2e-nojs', 'unsub-e2e-js'];
  execSql(
    t,
    ids
      .map(
        (id) =>
          `INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) VALUES ('${id}', '', '${id}@example.com', 1, '${at}', '${at}', '${at}'); ` +
          `INSERT INTO notification_prefs (user_id, digest_opt_in, consented_at, consent_version) VALUES ('${id}', 1, '${at}', 'e2e');`,
      )
      .join(' '),
  );
  const link = (id) => `${base}/finder/unsubscribe?t=${encodeURIComponent(unsubToken(id))}`;

  // Script off: a plain form post.
  const bare = await t.browser.newContext({ viewport: VIEWPORT, javaScriptEnabled: false });
  const plain = await bare.newPage();
  await plain.goto(link(ids[0]));
  t.check((await plain.locator('h1').count()) === 1, 'confirm: one h1');
  t.check((await plain.locator('h1').textContent()).trim() === 'Turn off match updates?', 'confirm: the h1');
  t.check((await plain.getByRole('link', { name: 'Keep match updates' }).getAttribute('href')) === '/finder', 'confirm: Keep match updates goes to /finder');
  t.check((await optedIn(t, ids[0])) === 1, 'opened, not yet applied');
  await tabToPrimary(t, plain, 'script off');
  await Promise.all([plain.waitForURL(`${base}/finder/unsubscribe?done=1`), plain.keyboard.press('Enter')]);
  t.check(!plain.url().includes('t='), 'done: no token in the URL');
  t.check((await plain.locator('h1').textContent()).trim() === 'Match updates are off.', 'done: the h1 (script off)');
  t.check((await optedIn(t, ids[0])) === 0, 'script off: the opt-in is off after the confirm');
  await bare.close();

  // Script on: busy label, a second press ignored, focus on the done h1.
  const page = await t.page({ viewport: VIEWPORT });
  const posts = [];
  page.on('request', (r) => r.method() === 'POST' && posts.push(r.url()));
  await page.route('**/finder/unsubscribe', async (route) => (route.request().method() === 'POST' ? (await sleep(700), route.continue()) : route.continue()));
  await page.goto(link(ids[1]));
  await t.axe(page, 'unsubscribe, confirm');
  await tabToPrimary(t, page, 'script on');
  // The busy state is recorded inside the page at submit time (after the page's own listener, so it sees the swap) and read back from window.name
  // once the done page loads: a Playwright call made while the submit navigation is pending intermittently never matches the old document.
  await page.evaluate(() =>
    document.querySelector('form[data-unsub]').addEventListener('submit', () => {
      const b = document.querySelector('form[data-unsub] button');
      window.name = JSON.stringify({ busy: b.getAttribute('aria-busy'), label: b.textContent.trim() });
    }, { once: true }),
  );
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await page.waitForURL(`${base}/finder/unsubscribe?done=1`);
  const saving = JSON.parse(await page.evaluate(() => window.name));
  t.check(saving.busy === 'true', 'the button is aria-busy while saving');
  t.check(saving.label === 'Saving…', 'the busy label is Saving…');
  await page.waitForFunction(() => document.activeElement?.tagName === 'H1');
  t.check(posts.length === 1, `a second press is ignored, saw ${posts.length} posts`);
  t.check((await page.evaluate(() => document.activeElement.textContent.trim())) === 'Match updates are off.', 'the done h1 takes focus');
  t.check((await optedIn(t, ids[1])) === 0, 'script on: the opt-in is off after the confirm');
  await t.axe(page, 'unsubscribe, done');

  // Already off: the same link still opens the confirm, and confirming again reads as success.
  await page.unroute('**/finder/unsubscribe');
  await page.goto(link(ids[1]));
  await tabToPrimary(t, page, 'repeat');
  await Promise.all([page.waitForURL(`${base}/finder/unsubscribe?done=1`), page.keyboard.press('Enter')]);
  t.check((await page.locator('h1').textContent()).trim() === 'Match updates are off.', 'a repeat shows the done state');

  // Invalid: no detail, a Sign in link that carries next to settings, no form.
  await page.goto(`${base}/finder/unsubscribe?t=${encodeURIComponent(unsubToken(ids[1]))}x`);
  t.check((await page.locator('h1').textContent()).trim() === "That link isn't valid any more.", 'invalid: the h1');
  t.check((await page.locator('form[data-unsub]').count()) === 0, 'invalid: no form');
  t.check((await page.getByRole('link', { name: 'Sign in' }).getAttribute('href')) === '/finder/sign-in?next=%2Ffinder%2Fsettings', 'invalid: Sign in carries next to settings');
  await t.axe(page, 'unsubscribe, invalid');
  await page.context().close();
};
