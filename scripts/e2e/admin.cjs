'use strict';
// /admin/reports in a real browser (02-12): a 404 for everyone but a moderator, then a moderator hides a reported post through the dialog by
// keyboard. Posts are seeded straight into local D1 (a post made through the API is not live for 10 minutes, so the reporter could not see it
// or report it); the report itself goes through POST /api/finder/report. Needs MODERATOR_EMAILS=mod@example.com in .dev.vars (npm run typegen).
const fs = require('node:fs');
const path = require('node:path');
const { seedPosts } = require('../lib/e2e-seed.cjs');

const MODERATOR = 'mod@example.com';
const SUBJECT_HANDLE = 'Reported Heron 77';
// A script tag and markup in a detail must stay inert text; the long unbroken tail must wrap inside the tile at 320px.
const DETAIL = `<script>document.title='pwned';window.__xss=1</script><b>bold</b>${'W'.repeat(420)}`;
const active = (page) => page.evaluate(() => document.activeElement?.textContent?.trim());
const noSideways = (page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth);

module.exports = async (t) => {
  const { base } = t;
  const vars = fs.existsSync(path.join(__dirname, '..', '..', '.dev.vars')) ? fs.readFileSync(path.join(__dirname, '..', '..', '.dev.vars'), 'utf8') : '';
  t.check(new RegExp(`^MODERATOR_EMAILS=.*${MODERATOR}`, 'm').test(vars), `.dev.vars must hold MODERATOR_EMAILS=${MODERATOR} (run npm run typegen)`);

  const seeded = await seedPosts(t, [
    { email: 'admin-e2e-reporter@example.com', signIn: true, handle: 'Quiet Heron 12', own: { cc: 'ES', city: 'Barcelona' }, twin: { cc: 'PT', city: 'Lisbon' } },
    { email: 'admin-e2e-subject@example.com', handle: SUBJECT_HANDLE, own: { cc: 'PT', city: 'Lisbon', genre: 'fado' }, twin: { cc: 'ES', city: 'Barcelona', age: 31 } },
  ]);
  const reporter = seeded['admin-e2e-reporter@example.com'];
  const subject = seeded['admin-e2e-subject@example.com'];

  const filed = await fetch(`${base}/api/finder/report`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: base, cookie: reporter.cookie },
    body: JSON.stringify({ postId: subject.postId, reason: 'harassment', details: DETAIL }),
  });
  t.check(filed.status === 201, `the reporter files the report, got ${filed.status}`);

  // Signed out and signed in as a non-moderator (the reporter): the site 404, the endpoint an empty 404.
  for (const [who, cookie] of [['signed out', undefined], ['a non-moderator', reporter.cookie]]) {
    const page = await t.page({ cookie });
    const res = await page.goto(`${base}/admin/reports`);
    t.check(res.status() === 404, `${who}: /admin/reports answers 404, got ${res.status()}`);
    t.check((await page.locator('h1').textContent()).trim() === "That page doesn't exist.", `${who}: it is the site 404 page`);
    await page.context().close();
  }
  const denied = await fetch(`${base}/api/admin/report-action`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', origin: base, cookie: reporter.cookie },
    body: JSON.stringify({ reportId: 'x', action: 'hide' }),
  });
  t.check(denied.status === 404 && (await denied.text()) === '', 'a non-moderator POST to the endpoint is an empty 404');

  // The reporter sees the post until it is hidden.
  const mine = await t.page({ cookie: reporter.cookie, viewport: { width: 390, height: 844 } });
  await mine.goto(`${base}/finder`);
  t.check((await mine.content()).includes(SUBJECT_HANDLE), 'the reported post is in the reporter feed before the action');

  const cookie = await t.signIn(MODERATOR);
  const page = await t.page({ cookie, viewport: { width: 1280, height: 900 } });
  const res = await page.goto(`${base}/admin/reports`);
  t.check(res.status() === 200 && (res.headers()['cache-control'] ?? '').includes('no-store'), 'a moderator gets 200 and no-store');
  t.check((await page.locator('h1').count()) === 1 && (await page.locator('h1').textContent()).trim() === 'Reports', 'one h1, Reports');
  t.check((await page.locator('meta[name="robots"][content*="noindex"]').count()) === 1, 'noindex');
  t.check((await page.locator('.finder-nav .chip', { hasText: 'Matches' }).count()) === 0, 'no finder nav on the moderator page');
  const tile = page.locator('ol.reports > li').first();
  t.check((await tile.count()) === 1 && (await tile.textContent()).includes(SUBJECT_HANDLE), 'the report tile shows the reported post');
  t.check(!(await tile.innerText()).includes('@'), 'no @ anywhere in the tile (no address, no reporter)');
  t.check((await tile.locator('blockquote').textContent()).includes('<script>'), 'the script tag is visible text');
  t.check((await tile.locator('blockquote script, blockquote b').count()) === 0 && (await page.evaluate(() => window.__xss === undefined && document.title !== 'pwned')), 'a script or markup in the details stays inert');
  await t.axe(page, 'admin reports');

  // Hide by keyboard: the dialog opens on the safe action, Tab reaches the confirm.
  await tile.getByRole('button', { name: 'Hide post' }).focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('dialog#dlg-hide[open]');
  t.check((await active(page)) === 'Keep the post live', `the dialog opens with focus on Keep the post live, got ${await active(page)}`);
  await t.axe(page, 'admin reports, hide dialog open');
  await page.keyboard.press('Tab');
  t.check((await active(page)) === 'Hide post', 'Tab reaches the confirm button');
  await Promise.all([page.waitForURL(`${base}/admin/reports?state=resolved&status=done`), page.keyboard.press('Enter')]);
  t.check((await page.locator('ol.reports > li').first().textContent()).includes('Handled by mod on '), 'the tile shows the Handled line');

  await mine.reload();
  t.check(!(await mine.content()).includes(SUBJECT_HANDLE), 'the hidden post is gone from the reporter feed');
  await mine.context().close();

  // The long detail wraps inside the tile at 320 wide.
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto(`${base}/admin/reports?state=resolved`);
  t.check(await noSideways(page), 'no sideways scroll at 320px with a 500-character detail');
  await t.axe(page, 'admin reports 320');
  await page.context().close();
};
