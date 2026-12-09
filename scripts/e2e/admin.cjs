'use strict';
// /admin/reports in a real browser (02-12): a 404 for everyone but a moderator, then a moderator hides a reported post through the dialog by
// keyboard. Posts are seeded straight into local D1 (a post made through the API is not live for 10 minutes, so the reporter could not see it
// or report it); the report itself goes through POST /api/finder/report. Needs MODERATOR_EMAILS=mod@example.com in .dev.vars (npm run typegen).
const fs = require('node:fs');
const path = require('node:path');
const { seedPosts, execSql } = require('../lib/e2e-seed.cjs');

const MODERATOR = 'mod@example.com';
// Greece and Cyprus are used by no other flow: this flow's accounts end up live (restore, unban), and in ES or PT they would join the feed flow's ranked order.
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
    { email: 'admin-e2e-reporter@example.com', signIn: true, handle: 'Quiet Heron 12', own: { cc: 'GR', city: 'Athens' }, twin: { cc: 'CY', city: 'Nicosia' } },
    { email: 'admin-e2e-subject@example.com', handle: SUBJECT_HANDLE, own: { cc: 'CY', city: 'Nicosia', genre: 'fado' }, twin: { cc: 'GR', city: 'Athens', age: 31 } },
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
  await page.setViewportSize({ width: 1280, height: 900 });
  await queue(t, page, subject);
  await history(t, page, reporter, subject, cookie);
  await audit(t, page, reporter);
  await longText(t, subject, cookie);
  await page.context().close();
};

// 02.1-20 Task 1: the SLA tile, the filters, paging and the links on a tile. By now the only report is resolved, so the open queue is empty.
// 11 spam and 1 under-18 report are seeded straight into D1; qr-00 is 25 hours old (over the 24-hour target), the rest a minute apart after it.
async function queue(t, page, subject) {
  const { base } = t;
  const PLAYLIST = '0123456789abcdefghijAB';
  await page.goto(`${base}/admin/reports`);
  t.check((await page.locator('.admin-nav .chip[aria-current="page"]').textContent()).trim() === 'Reports', 'the sub-nav marks Reports as current');
  t.check((await page.locator('.sla').innerText()).includes('No open reports.') && !(await page.locator('.sla').innerText()).includes('Open for'), 'an empty queue: the tile says No open reports. with no age');
  t.check((await page.locator('main p', { hasText: 'No open reports.' }).count()) >= 2, 'an empty queue: the list says No open reports. too');
  t.check((await page.locator('.sla.is-over').count()) === 0, 'an empty queue is not over target');

  const at = (min) => new Date(Date.now() - 25 * 3_600_000 + min * 60_000).toISOString();
  const rows = Array.from({ length: 12 }, (_, i) => `INSERT INTO reports (id, reported_user_id, reported_email_hmac, reason, created_at) VALUES ('qr-${String(i).padStart(2, '0')}', '${subject.id}', 'h', '${i === 11 ? 'under18' : 'spam'}', '${at(i)}');`);
  execSql(t, [`UPDATE posts SET playlist_id = '${PLAYLIST}' WHERE id = '${subject.postId}';`, ...rows].join(' '));

  await page.goto(`${base}/admin/reports`);
  const sla = page.locator('.sla');
  t.check((await sla.count()) === 1 && (await sla.evaluate((e) => e.classList.contains('is-over'))), 'a 25-hour-old report: the tile is over target');
  const text = await sla.innerText();
  t.check(/Open for 25 hours/.test(text) && text.includes('Over the 24-hour target') && text.includes('Open reports: 12'), `the SLA tile reads age, over target and count, got ${JSON.stringify(text)}`);
  t.check((await sla.locator('svg use').getAttribute('href')) === '#s-differs', 'over target is the half-dot icon, not a danger colour');
  t.check((await page.locator('ol.reports > li').count()) === 10 && (await page.locator('a[rel="next"]').textContent()).trim() === 'Show the next 10', 'ten tiles and the paging link');
  t.check((await page.locator('ol.reports > li').first().getAttribute('id')) === 'report-qr-00', 'oldest first');
  const first = page.locator('ol.reports > li').first();
  t.check((await first.getByRole('link', { name: 'View account history' }).getAttribute('href')) === `/admin/accounts/${subject.id}`, 'the tile links to the reported account history, by internal id');
  const pl = first.locator('a.playlist-link');
  t.check(/\/playlist\/0123456789abcdefghijAB$/.test(await pl.getAttribute('href')) && (await pl.getAttribute('rel')) === 'noopener noreferrer' && (await pl.getAttribute('referrerpolicy')) === 'no-referrer' && (await pl.getAttribute('target')) === '_blank', 'the playlist row carries the card link attributes');
  await t.axe(page, 'admin queue, over-target tile and filters');

  // Filter by reason: only that reason, oldest first, to the end.
  await page.selectOption('#f-reason', 'spam');
  await Promise.all([page.waitForURL(/reason=spam/), page.getByRole('button', { name: 'Apply filters' }).click()]);
  t.check((await page.evaluate(() => document.activeElement?.id)) === 'admin-h1', 'filtering lands focus on the h1');
  const reasons = await page.locator('ol.reports > li > h2').allTextContents();
  t.check(reasons.length === 10 && reasons.every((r) => r.startsWith('Spam or a scam (Report ')), 'the reason filter keeps only that reason');
  t.check((await page.locator('ol.reports > li').first().getAttribute('id')) === 'report-qr-00', 'filtered, still oldest first');
  t.check((await page.getByRole('link', { name: 'Clear filters' }).count()) === 1, 'Clear filters shows only while a filter is set');
  await Promise.all([page.waitForURL(/cursor=/), page.locator('a[rel="next"]').click()]);
  t.check((await page.locator('ol.reports > li').count()) === 1 && (await page.locator('ol.reports > li').first().getAttribute('id')) === 'report-qr-10', 'page 2 is the last spam report');
  t.check((await page.locator('a[rel="next"]').count()) === 0 && (await page.locator('main').innerText()).includes("That's all the reports."), 'the last page says That\'s all the reports.');
  await t.axe(page, 'admin queue, last page');

  // A filter that matches nothing.
  await page.goto(`${base}/admin/reports?reason=impersonation`);
  t.check((await page.locator('main').innerText()).includes('No reports match these filters.') && (await page.getByRole('link', { name: 'Clear filters' }).count()) === 2, 'a filter with no match shows emptyFiltered with Clear filters');
  await t.axe(page, 'admin queue, filtered empty');
  await Promise.all([page.waitForURL(`${base}/admin/reports?state=open`), page.getByRole('link', { name: 'Clear filters' }).first().click()]);
  t.check((await page.locator('ol.reports > li').count()) === 10, 'Clear filters restores the full queue');

  // A tampered cursor or filter value is ignored, never echoed.
  await page.goto(`${base}/admin/reports?reason=%3Cb%3Ex&post=nope&cursor=garbage`);
  t.check((await page.locator('ol.reports > li').count()) === 10 && (await page.locator('main b').count()) === 0, 'a tampered filter and cursor restart at page 1');
}

const NO_EMAIL = /[^\s@]+@[^\s@]+/;
const mainText = (page) => page.locator('main').innerText();
const status = (page) => page.locator('[data-finder-status]').innerText();

// 02.1-20 Task 2: account history with Restore and Unban, the audit list, English under an es browser, and the 404s.
async function history(t, page, reporter, subject, modCookie) {
  const { base } = t;
  const MOD_EMAIL = MODERATOR;
  const seeded = await seedPosts(t, [
    { email: 'admin-e2e-banned@example.com', handle: 'Banned Wren 31', own: { cc: 'CY', city: 'Nicosia' }, twin: { cc: 'GR', city: 'Athens' }, post: { hidden_at: new Date().toISOString() } },
    { email: 'admin-e2e-empty@example.com', handle: 'Calm Finch 52', own: { cc: 'CY', city: 'Nicosia' }, twin: { cc: 'GR', city: 'Athens' } },
    { email: 'admin-e2e-busy@example.com', handle: 'Busy Crane 63', own: { cc: 'CY', city: 'Nicosia' }, twin: { cc: 'GR', city: 'Athens' } },
  ]);
  const banned = seeded['admin-e2e-banned@example.com'];
  const empty = seeded['admin-e2e-empty@example.com'];
  const busy = seeded['admin-e2e-busy@example.com'];
  const now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  // 52 old audit rows on one account (a second page of events), one row about an account that no longer exists.
  const busyRows = Array.from({ length: 52 }, (_, i) => `INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) VALUES ('bz-${String(i).padStart(2, '0')}', NULL, '${MOD_EMAIL}', 'restore', '${busy.id}', '${iso(now - 3_600_000 - i * 60_000)}');`);
  execSql(t, [
    `INSERT INTO account_state (user_id, banned_at, last_seen_day) VALUES ('${banned.id}', '${iso(now - 60_000)}', '${iso(now).slice(0, 10)}');`,
    `INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) VALUES ('gone-1', NULL, '${MOD_EMAIL}', 'dismiss', 'deleted-account-id', '${iso(now - 120_000)}');`,
    ...busyRows,
  ].join(' '));

  // Restore: no dialog, no report; the status region says so.
  await page.goto(`${base}/admin/accounts/${subject.id}`);
  t.check((await page.locator('h1').textContent()).trim() === 'Account history', 'account history h1');
  t.check((await page.locator('.admin-nav [aria-current]').count()) === 0 && (await page.locator('.admin-nav .chip').count()) === 2, 'the sub-nav marks neither page on an account');
  const summary = await page.locator('.admin-summary').innerText();
  t.check(/Active/.test(summary) && /Hidden/.test(summary) && /13/.test(summary), `the summary shows Active, Hidden and the report count, got ${JSON.stringify(summary)}`);
  t.check((await page.getByRole('button', { name: 'Unban account' }).count()) === 0, 'a live account has no Unban');
  t.check((await mainText(page)).includes('History covers the last 30 days.'), 'the history window caption');
  const times = await page.locator('ol.admin-list time').evaluateAll((els) => els.map((e) => e.getAttribute('datetime')));
  t.check(times.length >= 14 && times.every((x, i) => i === 0 || times[i - 1] >= x), 'events are newest first');
  const text = await mainText(page);
  t.check(text.includes('Report filed: Spam or a scam') && text.includes('Post hidden by mod'), 'events show a report and a moderator action');
  t.check((await page.getByRole('link', { name: 'View report' }).count()) >= 13, 'report events link to the queue');
  t.check(!NO_EMAIL.test(text), 'no email on the account page');
  await t.axe(page, 'admin account history, with Restore');
  await Promise.all([page.waitForURL(/status=done/), page.getByRole('button', { name: 'Restore post' }).click()]);
  t.check((await status(page)).includes('Post restored.'), `restore says Post restored., got ${JSON.stringify(await status(page))}`);
  t.check((await page.getByRole('button', { name: 'Restore post' }).count()) === 0 && /Live/.test(await page.locator('.admin-summary').innerText()), 'the post is live and Restore is gone');
  t.check((await mainText(page)).includes('Post restored by mod'), 'the restore is in the history');

  // Unban by keyboard: the dialog opens on the safe action, Esc closes it and focus returns to the button.
  await page.goto(`${base}/admin/accounts/${banned.id}`);
  t.check(/Banned/.test(await page.locator('.admin-summary').innerText()), 'a banned account reads Banned');
  const unbanBtn = page.getByRole('button', { name: 'Unban account' });
  await unbanBtn.focus();
  await page.keyboard.press('Enter');
  await page.waitForSelector('dialog#dlg-unban[open]');
  t.check((await active(page)) === 'Keep the account banned', `unban dialog opens on Keep the account banned, got ${await active(page)}`);
  t.check((await page.locator('dialog#dlg-unban.danger').count()) === 0 && (await page.locator('dialog#dlg-unban').getAttribute('closedby')) === 'closerequest', 'the unban dialog is not danger and closes on a request');
  await t.axe(page, 'admin account history, unban dialog open');
  await page.keyboard.press('Escape');
  await page.waitForSelector('dialog#dlg-unban:not([open])');
  t.check((await active(page)) === 'Unban account', `Esc returns focus to Unban account, got ${await active(page)}`);
  t.check(/Banned/.test(await page.locator('.admin-summary').innerText()), 'Esc changes nothing');
  await page.keyboard.press('Enter');
  await page.waitForSelector('dialog#dlg-unban[open]');
  await page.keyboard.press('Tab');
  t.check((await active(page)) === 'Unban account', 'Tab reaches the confirm button');
  await Promise.all([page.waitForURL(/status=done/), page.keyboard.press('Enter')]);
  t.check((await status(page)).includes('Account unbanned.'), `unban says Account unbanned., got ${JSON.stringify(await status(page))}`);
  t.check(/Active/.test(await page.locator('.admin-summary').innerText()) && (await page.getByRole('button', { name: 'Unban account' }).count()) === 0, 'the account is active and Unban is gone');
  t.check((await mainText(page)).includes('Account unbanned by mod'), 'the unban is in the history');

  // A conflict (the second unban of an already active account) is the action-failed text.
  await page.goto(`${base}/admin/accounts/${banned.id}?status=failed`);
  t.check((await status(page)).includes("That didn't go through."), 'status=failed shows errors.actionFailed');

  // An account with no events, and one with a second page of events.
  await page.goto(`${base}/admin/accounts/${empty.id}`);
  t.check((await mainText(page)).includes('Nothing in the last 30 days.') && (await page.locator('ol.admin-list').count()) === 0, 'no events shows account.empty');
  t.check((await page.getByRole('button').filter({ hasText: /Unban|Restore/ }).count()) === 0, 'a live account with a live post has no actions');
  await t.axe(page, 'admin account history, empty');
  await page.goto(`${base}/admin/accounts/${busy.id}`);
  t.check((await page.locator('ol.admin-list > li').count()) === 50 && (await page.locator('a[rel="next"]').textContent()).trim() === 'Show the next 50', 'fifty events then the paging link');
  await Promise.all([page.waitForURL(/cursor=/), page.locator('a[rel="next"]').click()]);
  t.check((await page.locator('ol.admin-list > li').count()) === 2 && (await page.locator('a[rel="next"]').count()) === 0, 'the second page holds the last two events');
  t.check((await active(page)) === 'Account history', 'paging lands focus on the h1');
  await t.axe(page, 'admin account history, page 2');

  // English whatever the browser says; no email on any admin page.
  const es = await t.page({ cookie: modCookie, locale: 'es-ES', viewport: { width: 390, height: 844 } });
  for (const route of ['/admin/reports', '/admin/audit', `/admin/accounts/${subject.id}`]) {
    await es.goto(`${base}${route}`);
    t.check((await es.locator('html').getAttribute('lang')) === 'en', `${route} renders html lang="en" under an es browser`);
    t.check((await es.locator('h1').textContent()).trim().length > 0 && /^[\x00-\x7F\u2019]*$/.test(await es.locator('h1').textContent()), `${route} h1 is English`);
    t.check(!NO_EMAIL.test(await mainText(es)), `${route}: no email in the page text`);
  }
  await es.context().close();

  // The site 404 for an unknown id, signed out and a non-moderator.
  const unknown = await page.goto(`${base}/admin/accounts/no-such-account`);
  t.check(unknown.status() === 404 && (await page.locator('h1').textContent()).trim() === "That page doesn't exist.", 'an unknown account id is the site 404');
  for (const [who, cookie] of [['signed out', undefined], ['a non-moderator', reporter.cookie]]) {
    const p = await t.page({ cookie });
    for (const route of ['/admin/audit', `/admin/accounts/${subject.id}`]) {
      const r = await p.goto(`${base}${route}`);
      t.check(r.status() === 404 && (await p.locator('h1').textContent()).trim() === "That page doesn't exist.", `${who}: ${route} is the site 404`);
    }
    await p.context().close();
  }
}

async function audit(t, page) {
  const { base } = t;
  await page.goto(`${base}/admin/audit`);
  t.check((await page.locator('h1').textContent()).trim() === 'Audit' && (await page.locator('.admin-nav .chip[aria-current="page"]').textContent()).trim() === 'Audit', 'audit h1 and sub-nav');
  t.check((await page.locator('ol.admin-list > li').count()) === 50 && (await page.locator('a[rel="next"]').textContent()).trim() === 'Show the next 50', 'fifty audit rows then the paging link');
  t.check((await mainText(page)).includes('Entries are kept for 30 days.'), 'the retention caption');
  const first = page.locator('ol.admin-list > li').first();
  t.check(/Account unbanned|Post restored/.test(await first.innerText()) && (await first.innerText()).includes('By mod'), 'rows show the action and the moderator');
  t.check((await first.getByRole('link', { name: 'View account history' }).count()) === 1, 'a row links to the account history');
  t.check(!NO_EMAIL.test(await mainText(page)), 'no email in the audit list');
  await t.axe(page, 'admin audit, populated');
  await Promise.all([page.waitForURL(/cursor=/), page.locator('a[rel="next"]').click()]);
  t.check((await active(page)) === 'Audit', 'paging lands focus on the h1');

  // Filter by action, then the deleted-account row, then an empty result.
  await page.goto(`${base}/admin/audit`);
  await page.selectOption('#f-action', 'unban');
  await Promise.all([page.waitForURL(/action=unban/), page.getByRole('button', { name: 'Apply filters' }).click()]);
  const rows = await page.locator('ol.admin-list > li').allInnerTexts();
  t.check(rows.length >= 1 && rows.every((r) => r.includes('Account unbanned')), 'the action filter keeps only Account unbanned');
  await page.selectOption('#f-action', 'dismiss');
  await Promise.all([page.waitForURL(/action=dismiss/), page.getByRole('button', { name: 'Apply filters' }).click()]);
  const gone = await page.locator('ol.admin-list > li').allInnerTexts();
  t.check(gone.length === 1 && gone[0].includes('Account deleted') && !gone[0].includes('View account history'), 'a row about a deleted account says Account deleted and has no history link');
  await t.axe(page, 'admin audit, deleted account row');
  await page.goto(`${base}/admin/audit?action=ban`);
  t.check((await mainText(page)).includes('No audit entries in the last 30 days.') && (await page.locator('ol.admin-list').count()) === 0, 'an empty audit list shows audit.empty');
  await t.axe(page, 'admin audit, empty');
  // A tampered filter is ignored.
  await page.goto(`${base}/admin/audit?action=%3Cb%3Ex&cursor=garbage`);
  t.check((await page.locator('ol.admin-list > li').count()) === 50 && (await page.locator('main b').count()) === 0, 'a tampered filter and cursor restart at page 1');
}

// Backstop truth (02.1-20): a 500-character report detail and long unbroken free text in every clue field wrap inside the moderator tile at 320px and
// at 400% zoom (1280 CSS px / 4 = 320 wide and 256 tall, the WCAG 1.4.10 reflow box) without sideways scroll, overflow or a clipped box.
async function longText(t, subject, cookie) {
  const { base } = t;
  const long = (c, n) => c.repeat(n);
  const side = (p) => `${p}_genre = '${long('G', 200)}', ${p}_song = '${long('S', 200)}', ${p}_artists_display = '${long('A', 300)}', ${p}_listens = 'other', ${p}_listens_other = '${long('L', 150)}', ${p}_city_text = '${long('C', 120)}'`;
  execSql(t, [
    `UPDATE posts SET ${side('own')}, ${side('twin')} WHERE id = '${subject.postId}';`,
    `INSERT INTO reports (id, reported_user_id, reported_email_hmac, reason, details, created_at) VALUES ('qr-long', '${subject.id}', 'h', 'other', '${long('X', 500)}', '${new Date(Date.now() - 27 * 3_600_000).toISOString()}');`,
  ].join(' '));
  const fits = (page) =>
    page.evaluate(() => {
      const tile = document.querySelector('#report-qr-long');
      const box = tile.getBoundingClientRect();
      const w = document.documentElement.clientWidth;
      const bad = [];
      for (const e of [tile, ...tile.querySelectorAll('*:not(.sr-only)')]) {
        const r = e.getBoundingClientRect();
        if (!r.width && !r.height) continue;
        if (r.left < -1 || r.right > w + 1 || r.right > box.right + 1 || r.left < box.left - 1) bad.push(`${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} ${Math.round(r.left)}..${Math.round(r.right)}`);
        if (e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflowX !== 'visible') bad.push(`clipped ${e.tagName.toLowerCase()}`);
      }
      return { bad: [...new Set(bad)].slice(0, 5), sideways: document.documentElement.scrollWidth > w, detail: tile.querySelector('blockquote')?.textContent.length };
    });
  for (const [name, viewport] of [['320 wide', { width: 320, height: 568 }], ['400% zoom (320x256)', { width: 320, height: 256 }]]) {
    const page = await t.page({ cookie, viewport });
    await page.goto(`${base}/admin/reports`);
    const r = await fits(page);
    t.check(r.detail === 500, `the seeded detail is 500 characters, got ${r.detail}`);
    t.check(!r.sideways && r.bad.length === 0, `${name}: the long-text tile overflows or clips: ${JSON.stringify(r)}`);
    await t.axe(page, `admin report tile with long text, ${name}`);
    await page.context().close();
  }
}
