'use strict';
// Connections in a real browser (02-13). Two seeded users with mutually matching posts: A asks B to connect from a feed card.
// Seeds through scripts/lib/e2e-seed.cjs (real sign-in plus local D1 inserts).
const { seedPosts, execSql } = require('../lib/e2e-seed.cjs');

const text = async (scope, sel) => ((await scope.locator(sel).first().textContent()) ?? '').trim();
const card = (page, handle) => page.locator('ol.grid > li', { has: page.locator('h2', { hasText: handle }) });
const focusedId = (page) => page.evaluate(() => document.activeElement?.id ?? '');
const statusFocused = (page) => page.evaluate(() => document.activeElement?.hasAttribute('data-finder-status') ?? false);

// A: Dublin IE (twin Amsterdam NL), shares email and Instagram. B and C: Amsterdam (twin Dublin), so each is a mutual card for A and A for them.
// Countries no other flow uses (feed.cjs ranks ES, PT, SE, NO, FI and DK pools in the same database).
const SEED = [
  { email: 'conn-a@example.com', signIn: true, handle: 'Reed Wren 733', own: { cc: 'IE', city: 'Dublin' }, twin: { cc: 'NL', city: 'Amsterdam' }, shareEmail: true, instagram: 'a_insta' },
  { email: 'conn-b@example.com', signIn: true, handle: 'Cedar Finch 611', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' }, instagram: null, discord: 'b#1234', other: 'b on signal' },
  { email: 'conn-e@example.com', handle: 'Wick Dove 318', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' } },
  { email: 'conn-d@example.com', handle: 'Pine Crow 214', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' } },
  { email: 'conn-z@example.com', signIn: true, handle: 'Ash Swift 905', own: { cc: 'LU', city: 'Luxembourg' }, twin: { cc: 'MT', city: 'Valletta' } },
  { email: 'conn-c@example.com', signIn: true, handle: 'Moss Lark 512', own: { cc: 'NL', city: 'Amsterdam' }, twin: { cc: 'IE', city: 'Dublin' } },
];
const NOTE = 'Hello from Dublin, this is A.';

// The request dialog from a card, by keyboard: focus lands in the note field, the h2 carries the handle, Send request posts and the card says so.
async function tracer(t, a) {
  const page = await t.page({ cookie: a.cookie, viewport: { width: 1280, height: 900 } });
  await page.goto(`${t.base}/finder`);
  const b = card(page, 'Cedar Finch 611');
  t.check((await b.locator('[data-opens="dlg-request"]').count()) === 1 && (await text(b, '[data-opens="dlg-request"]')) === 'Send request', 'a feed card has Send request');
  t.check((await b.locator('footer').textContent()).includes('Report Cedar Finch 611') && (await b.locator('footer').textContent()).includes('Block Cedar Finch 611'), 'Report and Block carry the handle for screen readers');

  // The triggers carry the handle, the post id and the dialog title, nothing else (no clue value rides in any attribute).
  const attrs = await page.$$eval('[data-opens]', (els) => [...new Set(els.flatMap((e) => e.getAttributeNames()))].filter((n) => !/^(class|type|data-astro-cid-.*)$/.test(n)).sort());
  t.check(JSON.stringify(attrs) === JSON.stringify(['data-handle', 'data-opens', 'data-post-id', 'data-title']), `trigger attributes are fixed (${attrs})`);

  // Esc closes without sending.
  await card(page, 'Moss Lark 512').locator('[data-opens="dlg-request"]').focus();
  await page.keyboard.press('Enter');
  t.check(await page.locator('#dlg-request').evaluate((d) => d.open), 'Enter on Send request opens the dialog');
  await page.keyboard.press('Escape');
  t.check(!(await page.locator('#dlg-request').evaluate((d) => d.open)) && (await card(page, 'Moss Lark 512').locator('[data-opens="dlg-request"]').isVisible()), 'Esc closes the dialog and sends nothing');

  await b.locator('[data-opens="dlg-request"]').focus();
  await page.keyboard.press('Enter');
  t.check((await focusedId(page)) === 'dlg-request-note', 'initial focus is the note field');
  t.check((await text(page, '#dlg-request-title')) === 'Ask Cedar Finch 611 to connect', 'the h2 carries the handle');
  const shares = await page.locator('#dlg-request dl').innerText();
  t.check(shares.includes('conn-a@example.com') && shares.includes('a_insta') && !shares.includes('Discord'), 'What they will see lists only A\'s chosen contacts');
  t.check((await page.locator('#dlg-request a', { hasText: 'Change what you share' }).getAttribute('href')) === '/finder/post', 'Change what you share links to the editor');
  t.check((await page.locator('#dlg-request-note').getAttribute('maxlength')) === '280', 'the note is capped at 280');
  await page.keyboard.type(NOTE);
  await shot(page, 'request-dialog');
  await t.axe(page, 'request dialog open');
  await t.axe(page, 'request dialog open, forced colours', { forcedColors: 'active' });

  await page.locator('#dlg-request button[value="send"]').click();
  await page.waitForFunction(() => !document.getElementById('dlg-request').open);
  t.check((await text(b, '.state:not([hidden])')) === 'Request sent' && (await b.locator('[data-opens="dlg-request"]').isHidden()), 'the card shows Request sent in place of the button');
  t.check((await text(page, '[data-finder-status]')) === 'Request sent to Cedar Finch 611.' && (await statusFocused(page)), 'the status region announces it and holds focus');
  t.check((await page.locator('#dlg-request-note').inputValue()) === '', 'the note field is empty for the next card');

  await page.reload();
  t.check((await text(card(page, 'Cedar Finch 611'), '.state')) === 'Request sent' && (await card(page, 'Cedar Finch 611').locator('[data-opens="dlg-request"]').count()) === 0, 'after a reload the card still says Request sent');
  await page.context().close();
}

// E2E_SHOTS=<dir> keeps a screenshot of the main states for a human look; unset, nothing is written.
const shot = async (page, name) => {
  if (!process.env.E2E_SHOTS) return;
  await page.waitForTimeout(300); // the dialog fade is 200ms
  await page.screenshot({ path: `${process.env.E2E_SHOTS}/${name}.png` });
};
const dts = (scope) => scope.locator('dt').allTextContents();
const cookiePair = (cookie) => [cookie.slice(0, cookie.indexOf('=')), cookie.slice(cookie.indexOf('=') + 1)];

// B answers A's request in the inbox: the badge, the note, nothing of A's contacts until accept, then the contact block on both sides.
async function inbox(t, a, b) {
  const page = await t.page({ cookie: b.cookie, viewport: { width: 1280, height: 900 } });
  for (const path of ['/finder', '/finder/settings']) {
    await page.goto(t.base + path);
    t.check((await text(page, '.finder-nav .badge')) === '1' && (await text(page, '.finder-nav .sr-only')) === '(1 new)', `the Requests badge reads 1 on ${path}`);
  }
  await page.goto(`${t.base}/finder/requests`);
  t.check((await page.locator('h1').count()) === 1 && (await text(page, 'h1')) === 'Requests and updates', 'one h1, Requests and updates');
  t.check((await text(page, 'nav[aria-label="Request status"] [aria-current="page"]')) === 'Pending' && (await page.locator('nav[aria-label="Request status"] a').count()) === 4, 'four segment links, Pending is current by default while a request waits');
  const row = page.locator('ol.rows > li').first();
  t.check((await text(row, 'h2')) === 'Reed Wren 733' && (await row.locator('article.is-inbox .direction').textContent()).trim() === 'Mutual', 'the row is an inbox-variant evidence card for the sender');
  const body = await row.textContent();
  t.check(body.includes('They asked you') && body.includes('Asked ') && body.includes('Their note') && body.includes(NOTE), 'the row shows who asked, when, and the note');
  t.check(body.includes("If you accept, you'll see their contact details and they'll see yours. Declining is final: they can't ask again."), 'the helper line is there');
  t.check((await row.locator('blockquote').textContent()).trim() === NOTE, 'the note is plain text in a blockquote');
  t.check(!/a_insta|conn-a@example\.com|Their details/.test(await page.content()), 'no contact of the sender is in the page before accept');
  t.check((await row.locator('form[action="/api/finder/decide"]').count()) === 2 && (await text(row, 'button[value="accept"]')) === 'Accept request' && (await text(row, 'button[value="decline"]')) === 'Decline request', 'Accept request and Decline request are plain post forms');
  t.check((await row.locator('button[value="accept"]').boundingBox()).height >= 48 && (await row.locator('button[value="decline"]').boundingBox()).height >= 48, 'both are 48px targets');
  await shot(page, 'inbox-pending');
  await t.axe(page, 'requests pending');

  // Accept with the keyboard: a plain form post, 303 to the inbox, which opens on the Accepted tab with the status.
  await row.locator('button[value="accept"]').focus();
  await Promise.all([page.waitForURL((u) => u.pathname === '/finder/requests' && u.search === '?status=accepted'), page.keyboard.press('Enter')]);
  t.check((await text(page, '[data-finder-status]')) === 'Request accepted.' && (await statusFocused(page)), 'the accept lands on the inbox with the status, which holds focus');
  t.check((await text(page, 'nav[aria-label="Request status"] [aria-current="page"]')) === 'Accepted', 'the Accepted tab is current');
  const done = page.locator('ol.rows > li').first();
  t.check((await text(done, '.state')) === 'Connected' && (await text(done, 'h3')) === 'Their details', 'the accepted row says Connected and has the contact block');
  t.check(JSON.stringify(await dts(done.locator('dl').last())) === JSON.stringify(['Email', 'Instagram']), 'only the fields A chose are listed');
  t.check((await done.locator('a[href="mailto:conn-a@example.com"]').count()) === 1 && (await done.locator('dd', { hasText: 'a_insta' }).locator('a').count()) === 0, 'the email is a mailto link, the rest is plain text');
  const doneText = await done.textContent();
  t.check(/Shared with you on \w{3} \d{1,2}, \d{4}\./.test(doneText) && doneText.includes('A match is a lead, not proof of who someone is. Take the usual care when you first talk.'), 'the caption has the date and the lead-not-proof line');
  t.check(!doneText.includes('Discord') && !doneText.includes('Waiting'), 'nothing A did not choose is shown');
  await shot(page, 'inbox-accepted');
  await t.axe(page, 'requests accepted');
  await page.context().close();

  // A sees B's chosen fields (a discord and a free-text line, no email), and B's card in the feed says Connected.
  const pa = await t.page({ cookie: a.cookie, viewport: { width: 1280, height: 900 } });
  await pa.goto(`${t.base}/finder/requests?state=accepted`);
  const ra = pa.locator('ol.rows > li').first();
  t.check((await text(ra, 'h2')) === 'Cedar Finch 611' && JSON.stringify(await dts(ra.locator('dl').last())) === JSON.stringify(['Discord', 'Something else']), "A sees B's chosen fields only");
  t.check((await ra.locator('a[href^="mailto:"]').count()) === 0 && (await ra.textContent()).includes('b#1234') && (await ra.textContent()).includes('b on signal'), 'there is no email link when B did not share one');
  await pa.goto(`${t.base}/finder/requests?state=pending`); // no state would open Updates now: B's acceptance is unread (02.1-16)
  t.check((await text(pa, 'h2')) === 'No pending requests.', 'the pending tab is empty for A now');
  await pa.goto(`${t.base}/finder/requests?state=declined`);
  t.check((await text(pa, 'h2')) === 'Nothing declined.', 'the declined tab has its own empty state');
  await pa.goto(`${t.base}/finder`);
  const bc = card(pa, 'Cedar Finch 611');
  t.check((await text(bc, '.state')) === 'Connected' && (await bc.locator('[data-opens="dlg-request"]').count()) === 0, "B's card in the feed says Connected");
  await pa.context().close();
}

// A second request answered with JavaScript off: the form posts natively and the 303 lands on the inbox with the accepted status.
async function noScript(t, a, c, cPostId) {
  const pa = await t.page({ cookie: a.cookie });
  await pa.goto(`${t.base}/finder`);
  const sent = await pa.evaluate(async (postId) => (await fetch('/api/finder/request', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ postId, note: 'second request' }) })).status, cPostId);
  t.check(sent === 201, `A asks C (${sent})`);
  await pa.context().close();

  const ctx = await t.browser.newContext({ javaScriptEnabled: false, viewport: { width: 1280, height: 900 } });
  const [name, value] = cookiePair(c.cookie);
  await ctx.addCookies([{ name, value, url: t.base }]);
  const page = await ctx.newPage();
  await page.goto(`${t.base}/finder/requests`);
  t.check((await page.locator('.finder-nav .badge').textContent()).trim() === '1' && (await page.locator('blockquote').textContent()).trim() === 'second request', 'without script the inbox still shows the badge and the note');
  await Promise.all([page.waitForURL((u) => u.search === '?status=accepted'), page.click('button[value="accept"]')]);
  const main = await page.locator('main').textContent();
  t.check(main.includes('Request accepted.') && main.includes('Connected') && main.includes('a_insta') && (await page.locator('a[href="mailto:conn-a@example.com"]').count()) === 1, 'the no-script accept lands on the inbox with the status and the contact block');
  await ctx.close();
}

const count = (t, sql) => Number(/"n":\s*(\d+)/.exec(execSql(t, sql))?.[1] ?? NaN);
const opened = (page, id) => page.locator(`#${id}`).evaluate((d) => d.open);

// Report from a feed card: a reason is required (nothing is sent without one), then the card keeps an inline note.
async function report(t, page) {
  const sent = [];
  page.on('request', (r) => r.url().includes('/api/finder/report') && sent.push(r.url()));
  const b = card(page, 'Cedar Finch 611');
  await b.locator('[data-opens="dlg-report"]').click();
  t.check((await text(page, '#dlg-report-title')) === 'Report Cedar Finch 611' && (await page.locator('#dlg-report input[name="reason"]').count()) === 5, 'the report dialog names the person and has five reasons');
  t.check((await page.locator('#dlg-report legend').textContent()).trim() === 'Why are you reporting this?' && (await page.locator('#dlg-report textarea').getAttribute('maxlength')) === '500', 'the legend and the 500-character details are there');
  t.check(JSON.stringify(await page.locator('#dlg-report input[name="reason"]').evaluateAll((e) => e.map((i) => i.value))) === JSON.stringify(['impersonation', 'harassment', 'spam', 'under18', 'other']), 'the five stored reasons, in order');
  await shot(page, 'report-dialog');
  await t.axe(page, 'report dialog open');
  await t.axe(page, 'report dialog open, forced colours', { forcedColors: 'active' });
  await page.locator('#dlg-report button[value="send"]').click();
  t.check((await text(page, '#dlg-report [role="alert"]')) === 'Pick a reason.' && (await page.evaluate(() => document.activeElement?.matches('#dlg-report [role="alert"]'))), 'no reason: the alert says so and takes focus');
  t.check(sent.length === 0 && (await opened(page, 'dlg-report')), 'nothing was sent and the dialog stays open');
  await page.check('#dlg-report input[value="spam"]');
  await page.fill('#dlg-report textarea', 'sends the same link to everyone');
  await page.locator('#dlg-report button[value="send"]').click();
  await page.waitForFunction(() => !document.getElementById('dlg-report').open);
  t.check((await text(b, '.report-note')) === "Report sent. We'll email you when we've reviewed it." && (await b.count()) === 1, 'the card stays with the inline Report sent note');
  t.check((await text(page, '[data-finder-status]')).startsWith('Report sent.') && (await statusFocused(page)), 'the status region says so and holds focus');
  t.check(count(t, `SELECT count(*) AS n FROM reports WHERE reason = 'spam' AND details = 'sends the same link to everyone'`) === 1, 'the report is stored with its reason and details');
  t.check((await page.locator('#dlg-report input:checked').count()) === 0 && (await page.locator('#dlg-report textarea').inputValue()) === '', 'the dialog is clean for the next report');
}

// Block from a feed card: the safe action has initial focus, Esc keeps them unblocked, the block removes the card for good.
async function blockFeed(t, page) {
  const d = card(page, 'Pine Crow 214');
  await d.locator('[data-opens="dlg-block"]').click();
  t.check((await text(page, '#dlg-block-title')) === 'Block Pine Crow 214?' && (await page.evaluate(() => document.activeElement?.textContent.trim())) === 'Keep them unblocked', 'initial focus is Keep them unblocked');
  t.check((await text(page, '#dlg-block p')).includes("You can't undo this here.") && (await page.locator('#dlg-block .actions button').first().textContent()).trim() === 'Keep them unblocked', 'the dialog says there is no unblock; the safe action is first');
  const [danger, safe] = await Promise.all([page.locator('#dlg-block button[value="send"]').boundingBox(), page.locator('#dlg-block button[value="cancel"]').boundingBox()]);
  t.check(danger.x < safe.x, 'Block this person is first in the row');
  await shot(page, 'block-dialog');
  await t.axe(page, 'block dialog open');
  await t.axe(page, 'block dialog open, forced colours', { forcedColors: 'active' });
  await page.keyboard.press('Escape');
  t.check(!(await opened(page, 'dlg-block')) && (await d.count()) === 1, 'Esc closes the dialog and keeps the card');

  await d.locator('[data-opens="dlg-block"]').click();
  await page.locator('#dlg-block button[value="send"]').click();
  await page.waitForFunction(() => !document.getElementById('dlg-block').open);
  t.check((await d.count()) === 0, 'the blocked card is gone');
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-finder-status'));
  t.check((await text(page, '[data-finder-status]')) === 'Pine Crow 214 is blocked.', 'the status region announces the block and holds focus');
  await page.reload();
  t.check((await page.locator('h2', { hasText: 'Pine Crow 214' }).count()) === 0, 'the blocked person is absent after a reload');
  t.check(count(t, `SELECT count(*) AS n FROM blocks WHERE blocked_id IN (SELECT user_id FROM posts WHERE handle = 'Pine Crow 214')`) === 1, 'the block is stored');
}

// Block from an accepted inbox row: the row and the details are gone, in the DOM and after a reload.
async function blockInbox(t, a) {
  const page = await t.page({ cookie: a.cookie, viewport: { width: 1280, height: 900 } });
  await page.goto(`${t.base}/finder/requests?state=accepted`);
  const row = page.locator('ol.rows > li', { has: page.locator('h2', { hasText: 'Moss Lark 512' }) });
  t.check((await row.textContent()).includes('seeded') && (await page.content()).includes('seeded'), "C's chosen contact is on the page while connected");
  t.check((await row.locator('[data-opens="dlg-report"]').count()) === 1 && (await row.locator('[data-opens="dlg-block"]').count()) === 1, 'an accepted row carries Report and Block');
  await row.locator('[data-opens="dlg-block"]').click();
  await page.locator('#dlg-block button[value="send"]').click();
  await page.waitForFunction(() => !document.getElementById('dlg-block').open);
  t.check((await page.locator('ol.rows > li').count()) === 1 && !(await page.content()).includes('seeded'), 'the row and its details are gone at once');
  await page.waitForFunction(() => document.activeElement?.hasAttribute('data-finder-status'));
  t.check((await text(page, '[data-finder-status]')) === 'Moss Lark 512 is blocked.', 'the block is announced');
  await page.reload();
  t.check((await page.locator('ol.rows > li').count()) === 1 && !(await page.content()).includes('seeded') && (await page.locator('h2', { hasText: 'Moss Lark 512' }).count()) === 0, 'after a reload the row and the details are still gone');
  await page.goto(`${t.base}/finder`);
  t.check((await page.locator('h2', { hasText: 'Moss Lark 512' }).count()) === 0, 'and the person is gone from the feed');
  await page.context().close();
}

// Each dialog scrolls inside itself on a short screen (320x568, and 320x300 with a keyboard open), and a wheel over it leaves the page where it is.
// A dialog that fits the viewport is not a scroll container, so dialogs.ts cancels the wheel itself (02-15); the page holds in both cases.
async function overflow(t, a) {
  const opener = { 'dlg-request': ['Wick Dove 318', 'dlg-request'], 'dlg-report': ['Cedar Finch 611', 'dlg-report'], 'dlg-block': ['Cedar Finch 611', 'dlg-block'] };
  for (const [name, width, height] of [['320x568', 320, 568], ['320x300 keyboard open', 320, 300], ['1280x900 (dialogs fit)', 1280, 900]]) {
    const page = await t.page({ cookie: a.cookie, viewport: { width, height } });
    await page.goto(`${t.base}/finder`);
    t.check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), `${name}: no sideways scroll on the feed`);
    for (const [id, [handle, kind]] of Object.entries(opener)) {
      const from = card(page, handle).locator(`[data-opens="${kind}"]`);
      await from.scrollIntoViewIfNeeded();
      await from.click();
      const m = await page.locator(`#${id}`).evaluate((d) => ({ h: d.getBoundingClientRect().height, scroll: d.scrollHeight, client: d.clientHeight, vh: innerHeight }));
      t.check(m.h <= m.vh, `${name}: ${id} fits the viewport (${Math.round(m.h)} of ${m.vh})`);
      // The guard itself (engine independent: Chromium here honours overscroll-behavior on a dialog that fits, WebKit does not): a wheel the
      // dialog cannot take is cancelled, one it can take is not.
      const cancelled = (dy) =>
        page.locator(`#${id}`).evaluate((d, deltaY) => {
          d.scrollTop = 0; // opening focuses a field, which can scroll a tall dialog
          const e = new WheelEvent('wheel', { deltaY, bubbles: true, cancelable: true });
          d.dispatchEvent(e);
          return e.defaultPrevented;
        }, dy);
      t.check((await cancelled(-600)) === true, `${name}: ${id} cancels an upward wheel at its top edge`);
      t.check((await cancelled(600)) === (m.scroll <= m.client), `${name}: ${id} ${m.scroll > m.client ? 'lets a downward wheel scroll itself' : 'fits, so it cancels a downward wheel'}`);
      if (m.scroll > m.client) {
        const before = await page.evaluate(() => scrollY);
        await page.mouse.move(width / 2, height / 2);
        await page.mouse.wheel(0, 600);
        await page.waitForTimeout(200);
        const after = await page.evaluate(() => ({ y: scrollY, top: document.querySelector('dialog[open]').scrollTop }));
        t.check(after.top > 0 && after.y === before, `${name}: ${id} scrolls inside itself and the page behind holds (page ${before} -> ${after.y}, dialog ${after.top})`);
      } else {
        const before = await page.evaluate(() => scrollY);
        await page.mouse.move(width / 2, height / 2);
        await page.mouse.wheel(0, 600);
        await page.mouse.move(2, 2); // the backdrop
        await page.mouse.wheel(0, 600);
        await page.waitForTimeout(200);
        const y = await page.evaluate(() => scrollY);
        t.check(y === before, `${name}: ${id} fits, and a wheel over it or its backdrop leaves the page where it is (${before} -> ${y})`);
      }
      await page.keyboard.press('Escape');
    }
    await page.context().close();
  }
}

// Four chips with a two-digit badge wrap to two rows at 320px and stay 48px tall. Z has ten incoming requests.
async function badge(t, z) {
  const at = new Date().toISOString();
  const n = 'WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n WHERE i < 10)';
  execSql(
    t,
    `${n} INSERT INTO "user" (id, name, email, emailVerified, createdAt, updatedAt, ageConfirmedAt) SELECT 'cx-' || i, '', 'cx' || i || '@example.com', 1, '${at}', '${at}', '${at}' FROM n;
     ${n} INSERT INTO connections (id, user_lo, user_hi, sender_id, recipient_id, state, note, created_at) SELECT 'cc-' || i, min('cx-' || i, '${z.id}'), max('cx-' || i, '${z.id}'), 'cx-' || i, '${z.id}', 'pending', NULL, '${at}' FROM n;`,
  );
  const page = await t.page({ cookie: z.cookie, viewport: { width: 320, height: 568 } });
  await page.goto(`${t.base}/finder/requests`);
  t.check((await text(page, '.finder-nav .badge')) === '10', 'the badge reads 10');
  const chips = await page.locator('.finder-nav .chip').evaluateAll((e) => e.map((c) => c.getBoundingClientRect()).map((r) => ({ top: Math.round(r.top), h: r.height })));
  t.check(chips.length === 4 && new Set(chips.map((c) => c.top)).size === 2 && chips.every((c) => c.h >= 48 && c.h < 49), `four chips wrap to two rows and stay 48px tall (${JSON.stringify(chips)})`);
  t.check(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth), 'no sideways scroll at 320px');
  t.check((await page.locator('ol.rows > li').count()) === 10 && (await page.locator('ol.rows > li h2').first().textContent()).trim() === 'No longer available', 'ten pending rows; senders without a post read No longer available');
  t.check((await page.locator('ol.rows button[value="accept"]').count()) === 0, 'a row whose post is gone has no accept or decline');
  await t.axe(page, 'requests at 320px');
  await page.context().close();
}

module.exports = async (t) => {
  const ids = await seedPosts(t, SEED);
  const a = ids['conn-a@example.com'];
  await tracer(t, a);
  await inbox(t, a, ids['conn-b@example.com']);
  await noScript(t, a, ids['conn-c@example.com'], ids['conn-c@example.com'].postId);

  const page = await t.page({ cookie: a.cookie, viewport: { width: 1280, height: 900 } });
  await page.goto(`${t.base}/finder`);
  await report(t, page);
  await blockFeed(t, page);
  await page.context().close();
  await blockInbox(t, a);
  await overflow(t, a);
  await badge(t, ids['conn-z@example.com']);
};
