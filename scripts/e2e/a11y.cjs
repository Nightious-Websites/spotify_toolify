'use strict';
// Route-by-state accessibility sweep (02-14; QUAL-01, QUAL-02). Seeds every finder state once (scripts/lib/e2e-seed.cjs statesScenario), then for
// each route and state:
//   - at 390x844 and 1280x900: axe with zero serious or critical issues, plain and with forced colours and with prefers-contrast: more plus
//     prefers-reduced-transparency: reduce emulated (the CDP features a Playwright context cannot set);
//   - at 390x844 and 1280x900: every focusable control is at least 48x48 CSS px unless it is an inline text link inside a sentence (WCAG 2.5.8),
//     Tab reaches every control and each shows a focus indicator (outline or box-shadow differs from unfocused);
//   - under prefers-reduced-motion: reduce, document.getAnimations() is empty after load;
//   - at 320, 390, 768, 1024, 1280, 1440, 1920 and 2560: no horizontal overflow and a cumulative layout shift of at most CLS_MAX.
// (The playlist error state needs a server round trip, so scripts/e2e/playlist.cjs runs axe, overflow and the 48px check on it.)
// Prints `A11Y <route> <state> ok` per route and state; the runner prints `FLOW OK a11y`. Runs last (see finder-e2e.cjs).
const { execSql, seedPosts, statesScenario, updatesScenario } = require('../lib/e2e-seed.cjs');
const { unsubToken } = require('../lib/unsub-token.cjs');

const VIEWPORTS = [{ width: 390, height: 844 }, { width: 1280, height: 900 }];
// Exactly 0: FinderLayout preloads the italic serif, so the italic `.locked` line no longer re-wraps when the face arrives (02-15).
const CLS_MAX = 0;
const WIDTHS = [320, 390, 768, 1024, 1280, 1440, 1920, 2560];
const CONTRAST = [{ name: 'prefers-contrast', value: 'more' }, { name: 'prefers-reduced-transparency', value: 'reduce' }];

// In the page: the visible, enabled, focusable controls. (The filter is repeated inside each evaluate: a page.evaluate body cannot share code with
// the script, and the page's CSP forbids building a function from a string.)
const FOCUSABLE = 'a[href], button, input:not([type="hidden"]), select, textarea, summary, [tabindex]:not([tabindex="-1"])';

// Targets under 48x48 that are not exempt. A checkbox or radio is measured by its label (the control itself is a 20px glyph inside a 48px row).
function undersized(selector) {
  const out = [];
  for (const e of [...document.querySelectorAll(selector)].filter((x) => !x.disabled && x.checkVisibility({ visibilityProperty: true }))) {
    if (e.classList.contains('skip-link')) continue; // off-screen until focused, sized by its own focus rule
    const wrapped = /^(checkbox|radio)$/.test(e.type) ? e.labels?.[0] ?? e.closest('label') : null;
    const r = (wrapped ?? e).getBoundingClientRect();
    if (r.width === 0 || r.height === 0) continue;
    if (r.width >= 47.5 && r.height >= 47.5) continue;
    const inlineLink = e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.parentElement.textContent.trim().length > e.textContent.trim().length;
    if (inlineLink) continue;
    out.push(`${e.tagName.toLowerCase()}${e.className ? `.${String(e.className).split(' ')[0]}` : ''} "${(e.textContent || e.getAttribute('aria-label') || e.name || '').trim().slice(0, 24)}" ${Math.round(r.width)}x${Math.round(r.height)}`);
  }
  return out;
}

async function sweepTab(t, page, where) {
  await page.evaluate(
    (sel) => {
      const sig = (e) => {
        const cs = getComputedStyle(e);
        return `${cs.outlineStyle}|${cs.outlineWidth}|${cs.outlineColor}|${cs.boxShadow}`;
      };
      const els = [...document.querySelectorAll(sel)].filter((e) => !e.disabled && !e.closest('[inert]') && e.checkVisibility({ visibilityProperty: true }) && e.getBoundingClientRect().width > 0 && e.getBoundingClientRect().height > 0);
      window.__a11y = { els, sig, seen: new Set(), bad: [] };
      window.__a11y.before = window.__a11y.els.map(sig);
    },
    FOCUSABLE,
  );
  const total = await page.evaluate(() => window.__a11y.els.length);
  for (let i = 0; i < total + 4; i++) {
    await page.keyboard.press('Tab');
    await page.evaluate(() => {
      const a = window.__a11y;
      const i = a.els.indexOf(document.activeElement);
      if (i < 0) return;
      a.seen.add(i);
      if (a.sig(document.activeElement) === a.before[i]) a.bad.push(`${document.activeElement.tagName.toLowerCase()}.${String(document.activeElement.className).split(' ')[0]} "${document.activeElement.textContent.trim().slice(0, 24)}"`);
    });
  }
  const r = await page.evaluate(() => {
    const a = window.__a11y;
    // Tab visits one radio per group (arrow keys move inside it), so a group counts as reached when any member was.
    const reached = (e, i) => a.seen.has(i) || (e.type === 'radio' && e.name && a.els.some((o, j) => o.type === 'radio' && o.name === e.name && a.seen.has(j)));
    return { missed: a.els.filter((e, i) => !reached(e, i)).map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 24)}"`), bad: [...new Set(a.bad)] };
  });
  t.check(r.missed.length === 0, `${where}: Tab never reaches ${r.missed.join(', ')}`);
  t.check(r.bad.length === 0, `${where}: no visible focus indicator on ${r.bad.join(', ')}`);
  return total;
}

const watchShifts = (page) =>
  page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => {
      for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value;
    }).observe({ type: 'layout-shift', buffered: true });
  });

async function load(t, state, viewport, opts = {}) {
  const page = await t.page({ cookie: state.cookie, viewport, ...opts });
  if (opts.shifts) await watchShifts(page);
  const res = await page.goto(t.base + state.path, { waitUntil: 'load' });
  t.check(res.status() === 200, `${state.route} ${state.name}: ${state.path} answered ${res.status()}`);
  await page.evaluate(() => document.fonts.ready);
  return page;
}

async function sweepState(t, state) {
  const where = `${state.route} ${state.name}`;
  for (const viewport of VIEWPORTS) {
    const at = `${where} ${viewport.width}x${viewport.height}`;
    const page = await load(t, state, viewport);
    const small = await page.evaluate(undersized, FOCUSABLE);
    t.check(small.length === 0, `${at}: targets under 48x48: ${small.join('; ')}`);
    await sweepTab(t, page, at);
    await t.axe(page, at);
    await t.axe(page, `${at} forced colours`, { forcedColors: 'active' });
    await t.axe(page, `${at} contrast more, reduced transparency`, { media: CONTRAST });
    await page.context().close();

    const still = await load(t, state, viewport, { reducedMotion: 'reduce' });
    await still.waitForTimeout(600);
    const running = await still.evaluate(() => document.getAnimations().map((a) => a.animationName ?? a.transitionProperty ?? a.id ?? 'animation'));
    t.check(running.length === 0, `${at}: reduced motion, ${running.length} animation(s) running after load (${running.slice(0, 3)})`);
    await still.context().close();
  }

  for (const width of WIDTHS) {
    const at = `${where} ${width}px`;
    const measure = async () => {
      const page = await load(t, state, { width, height: width < 768 ? 844 : 900 }, { shifts: true });
      await page.waitForTimeout(800);
      // `sideways` is the page scrolling; `clipped` is text or a control poking past the viewport edge (the root clips overflow, so the first
      // alone would miss it).
      const r = await page.evaluate(() => (document.getAnimations().forEach((a) => a.cancel()), {
        // (animations cancelled first: a scroll-driven reveal holds an entry transform on text that is below the fold)
        cls: window.__cls,
        sideways: document.documentElement.scrollWidth > document.documentElement.clientWidth,
        clipped: [...document.querySelectorAll('main h1, main h2, main h3, main p, main dt, main dd, main a[href], main button, main input, main select, main textarea, main summary')]
          .filter((e) => e.checkVisibility() && !e.closest('.sr-only, dialog') && e.getBoundingClientRect().width > 0)
          .filter((e) => e.getBoundingClientRect().left < -1 || e.getBoundingClientRect().right > innerWidth + 1)
          .map((e) => `${e.tagName.toLowerCase()}.${String(e.className).split(' ')[0]} "${e.textContent.trim().slice(0, 20)}"`),
      }));
      await page.context().close();
      return r;
    };
    let r = await measure();
    if (r.cls > CLS_MAX) r = await measure(); // one re-measure: layout shift under load is a known flake
    t.check(!r.sideways, `${at}: scrolls sideways`);
    t.check(r.clipped.length === 0, `${at}: reaches past the viewport edge: ${r.clipped.slice(0, 4).join('; ')}`);
    t.check(r.cls <= CLS_MAX, `${at}: layout shift ${r.cls}, expected at most ${CLS_MAX}`);
  }
  console.log(`A11Y ${state.route} ${state.name} ok`);
}

// The next page of a list, followed the way a reader would: the rel="next" link in the served page (its signed cursor lasts an hour, longer than one state's sweep).
async function nextPath(t, cookie, path) {
  const html = await (await fetch(t.base + path, { headers: { cookie } })).text();
  const href = /<a[^>]*rel="next"[^>]*>/.exec(html)?.[0].match(/href="([^"]+)"/)?.[1];
  if (!href) throw new Error(`${path}: no rel="next" link to follow`);
  return href.replace(/&amp;/g, '&');
}

// 02.1-20: the admin states in one database. The moderator is statesScenario's. Countries LI and SM are used by no other flow; the queue gets one report
// 26 hours old (over target) and 11 recent ones (so page 2 is the last page), an account banned with a hidden post (both actions), one reported (history
// without actions), one with no history, and the five audit actions plus a row about an account that no longer exists. Seeds no `ban` audit row: the empty
// audit state filters on it.
async function adminScenario(t) {
  const em = (n) => `a11y-adm-${n}@example.com`;
  const place = { own: { cc: 'LI', city: 'Vaduz' }, twin: { cc: 'SM', city: 'Serravalle' } };
  const now = Date.now();
  const iso = (ms) => new Date(ms).toISOString();
  const seeded = await seedPosts(t, [
    { email: em('banned'), handle: 'Banned Wren 31', ...place, post: { hidden_at: iso(now) } },
    { email: em('reported'), handle: 'Pale Lark 74', ...place },
    { email: em('empty'), handle: 'Calm Finch 52', ...place },
  ]);
  const [banned, reported, empty] = ['banned', 'reported', 'empty'].map((n) => seeded[em(n)]);
  const report = (id, minutesAgo, reason) => `INSERT INTO reports (id, reported_user_id, reported_email_hmac, reason, details, created_at) VALUES ('${id}', '${reported.id}', 'h', '${reason}', 'Seeded for the admin sweep.', '${iso(now - minutesAgo * 60_000)}');`;
  const audit = (id, action, target, minutesAgo, reportId) => `INSERT INTO moderation_audit (id, report_id, moderator_email, action, target_user_id, created_at) VALUES ('${id}', ${reportId ? `'${reportId}'` : 'NULL'}, 'mod@example.com', '${action}', '${target}', '${iso(now - minutesAgo * 60_000)}');`;
  execSql(t, [
    `INSERT INTO account_state (user_id, banned_at, last_seen_day) VALUES ('${banned.id}', '${iso(now)}', '${iso(now).slice(0, 10)}');`,
    report('a11y-q-old', 26 * 60, 'spam'),
    ...Array.from({ length: 11 }, (_, i) => report(`a11y-q-${String(i).padStart(2, '0')}`, 60 - i, 'spam')),
    audit('a11y-au-1', 'hide', reported.id, 50, 'a11y-q-old'),
    audit('a11y-au-2', 'restore', reported.id, 40),
    audit('a11y-au-3', 'unban', banned.id, 30),
    audit('a11y-au-4', 'dismiss', 'a11y-deleted-account', 20, 'a11y-q-00'),
  ].join(' '));
  return { banned: banned.id, reported: reported.id, empty: empty.id };
}

// The unban dialog open: not a sweepState (a modal makes the rest of the page unreachable by Tab, which that sweep asserts), so the dialog's own
// checks run here: 48px targets, focus on the safe action, a visible indicator on both buttons, axe plain, forced colours and contrast, and Esc closes.
async function sweepUnban(t, path, cookie) {
  for (const viewport of VIEWPORTS) {
    const at = `/admin/accounts unban dialog open ${viewport.width}x${viewport.height}`;
    const page = await t.page({ cookie, viewport });
    await page.goto(t.base + path);
    await page.evaluate(() => document.fonts.ready);
    // By keyboard, so :focus-visible applies to the autofocused button the way it does for a keyboard user.
    await page.locator('button[data-opens="dlg-unban"]').focus();
    await page.keyboard.press('Enter');
    await page.waitForSelector('dialog#dlg-unban[open]');
    const small = await page.evaluate(undersized, 'dialog[open] button');
    t.check(small.length === 0, `${at}: targets under 48x48: ${small.join('; ')}`);
    const shown = () => page.evaluate(() => {
      const cs = getComputedStyle(document.activeElement);
      return { name: document.activeElement.textContent.trim(), ring: cs.outlineStyle !== 'none' || cs.boxShadow !== 'none' };
    });
    const first = await shown();
    await page.keyboard.press('Tab');
    const second = await shown();
    t.check(first.name === 'Keep the account banned' && second.name === 'Unban account' && first.ring && second.ring, `${at}: focus starts on the safe action and both buttons show an indicator (${JSON.stringify([first, second])})`);
    await t.axe(page, at);
    await t.axe(page, `${at} forced colours`, { forcedColors: 'active' });
    await t.axe(page, `${at} contrast more, reduced transparency`, { media: CONTRAST });
    await page.keyboard.press('Escape');
    t.check((await page.locator('dialog[open]').count()) === 0, `${at}: Esc closes the dialog`);
    await page.context().close();
  }
  console.log('A11Y /admin/accounts unban dialog open ok');
}

module.exports = async function a11y(t) {
  const s = await statesScenario(t);
  const adm = await adminScenario(t);
  const v = s.viewer_cookie;
  const u = await updatesScenario(t, 'a11y'); // 02.1-16: the notification centre in each of its states
  // 02.1-19: a viewer with match updates on (the real endpoint, so the state is what a person gets), for the On state of the panel.
  const matchOn = await t.signIn('a11y-match-on@example.com');
  const turnedOn = await fetch(`${t.base}/api/finder/match-updates`, { method: 'POST', redirect: 'manual', headers: { cookie: matchOn, origin: t.base, 'content-type': 'application/x-www-form-urlencoded' }, body: 'on=1' });
  if (turnedOn.status !== 303) throw new Error(`a11y: turning match updates on answered ${turnedOn.status}`);
  // Signed out with posts, then every signed-in state of every route.
  const states = [
    ['/finder', 'preview', undefined],
    ['/finder', 'gate no post', s.nopost_cookie],
    ['/finder', 'gate expired', s.expired_cookie],
    ['/finder', 'feed, card with playlist, reactions none, some and own pressed', v],
    ['/finder/sign-in', 'signed out', undefined],
    ['/finder/post', 'create, playlist empty', s.nopost_cookie],
    ['/finder/post', 'edit, playlist saved, reactions tile with counts', v],
    ['/finder/post', 'edit, reactions tile empty', s.quiet_cookie],
    ['/finder/requests', 'pending, read-only reactions', v],
    ['/finder/requests?state=accepted', 'accepted', v],
    ['/finder/requests?state=declined', 'declined', v],
    ['/finder/requests?state=updates', 'updates, empty', u.empty],
    ['/finder/requests?state=updates', 'updates, unread rows with Mark all as read', u.unread],
    ['/finder/requests?state=updates', 'updates, all read', u.read],
    ['/finder/requests?state=updates', 'updates, one row', u.one],
    ['/finder/requests?state=updates', 'updates, 45 rows, first page and paging link', u.paged],
    ['/finder/requests?state=updates', 'updates, page 3 with the retention caption', u.paged, async () => nextPath(t, u.paged, await nextPath(t, u.paged, '/finder/requests?state=updates'))],
    ['/finder/requests?state=updates', 'updates, 60-character handle', u.long],
    ['/finder/settings', 'settings, language visible, match updates off with the consent line, your data', v],
    ['/finder/settings', 'settings, match updates on', matchOn],
    ['/finder/settings?status=exportLimit', 'settings, export limit in the Your data alert', v],
    ['/finder/settings?status=rateLimited', 'settings, match updates alert', v],
    // 02.1-18: signed out; a GET only verifies the signature, so the token needs no account behind it.
    [`/finder/unsubscribe?t=${encodeURIComponent(unsubToken('a11y-unsub'))}`, 'confirm', undefined],
    ['/finder/unsubscribe?done=1', 'done', undefined],
    ['/finder/unsubscribe?t=not-a-token', 'invalid', undefined],
    ['/admin/reports', 'pending reports', s.mod_cookie],
    ['/admin/reports?state=resolved', 'resolved reports', s.mod_cookie],
    // 02.1-20: the queue over target with the filters, a filter matching nothing, the last page, history with and without actions, empty, and the audit list.
    ['/admin/reports', 'queue, over-target tile, filters, ten tiles and the paging link', s.mod_cookie],
    ['/admin/reports?reason=impersonation', 'queue, filter matches nothing', s.mod_cookie],
    ['/admin/reports', 'queue, last page', s.mod_cookie, async () => nextPath(t, s.mod_cookie, '/admin/reports')],
    [`/admin/accounts/${adm.banned}`, 'history, banned account with Unban and Restore', s.mod_cookie],
    [`/admin/accounts/${adm.reported}`, 'history, events and no actions', s.mod_cookie],
    [`/admin/accounts/${adm.empty}`, 'history, empty', s.mod_cookie],
    ['/admin/audit', 'audit, populated', s.mod_cookie],
    ['/admin/audit?action=ban', 'audit, empty', s.mod_cookie],
  ].map(([path, name, cookie, resolve]) => ({ route: path.split('?')[0], path, name, cookie, resolve }));
  // A11Y_ONLY=<substring of "route name"> narrows the sweep while fixing one state; unset, every state runs.
  for (const state of states.filter((x) => !process.env.A11Y_ONLY || `${x.route} ${x.name}`.includes(process.env.A11Y_ONLY))) {
    if (state.resolve) state.path = await state.resolve(); // resolved just before its sweep, so a signed cursor is fresh
    await sweepState(t, state);
  }
  if (!process.env.A11Y_ONLY || '/admin/accounts unban dialog'.includes(process.env.A11Y_ONLY)) await sweepUnban(t, `/admin/accounts/${adm.banned}`, s.mod_cookie);
};
