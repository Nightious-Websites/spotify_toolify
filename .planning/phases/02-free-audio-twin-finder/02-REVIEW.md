---
phase: 02-free-audio-twin-finder
reviewed: 2026-12-07T00:00:00Z
depth: standard
files_reviewed: 139
files_reviewed_list:
  - .dev.vars.example
  - docs/finder-dpia.md
  - migrations/0002_auth.sql
  - migrations/0003_limits.sql
  - migrations/0004_finder.sql
  - migrations/0005_cities.sql
  - package.json
  - README.md
  - scripts/art-crops.py
  - scripts/bench-score.mjs
  - scripts/check-brand-probe.sh
  - scripts/check-brand.sh
  - scripts/check-glass-css.sh
  - scripts/check-predeploy.sh
  - scripts/e2e/a11y.cjs
  - scripts/e2e/admin.cjs
  - scripts/e2e/connect.cjs
  - scripts/e2e/editor.cjs
  - scripts/e2e/feed.cjs
  - scripts/e2e/preview.cjs
  - scripts/e2e/settings.cjs
  - scripts/e2e/signin.cjs
  - scripts/finder-e2e.cjs
  - scripts/glass-contrast.cjs
  - scripts/glass-suite.sh
  - scripts/lib/browser.cjs
  - scripts/lib/e2e-seed.cjs
  - scripts/lib/finder-session.cjs
  - scripts/seed-cities.py
  - scripts/smoke.sh
  - src/components/finder/CardDialogs.astro
  - src/components/finder/CityField.astro
  - src/components/finder/ClueFields.astro
  - src/components/finder/ConcealedCard.astro
  - src/components/finder/ConfirmDialog.astro
  - src/components/finder/ContactFields.astro
  - src/components/finder/CountrySelect.astro
  - src/components/finder/ErrorSummary.astro
  - src/components/finder/EvidenceCard.astro
  - src/components/finder/FeedFilters.astro
  - src/components/finder/FinderNav.astro
  - src/components/finder/InboxContext.astro
  - src/components/finder/InboxRow.astro
  - src/components/finder/SignInForm.astro
  - src/components/Sprite.astro
  - src/config/countries.ts
  - src/config/finder.ts
  - src/config/handles.ts
  - src/config/legal-text.ts
  - src/config/site.ts
  - src/env.d.ts
  - src/layouts/Base.astro
  - src/layouts/FinderLayout.astro
  - src/lib/admin.ts
  - src/lib/alerts.ts
  - src/lib/auth-gate.ts
  - src/lib/auth.ts
  - src/lib/cities.ts
  - src/lib/cron.ts
  - src/lib/cursor.ts
  - src/lib/dal/account.ts
  - src/lib/dal/admin.ts
  - src/lib/dal/connections.ts
  - src/lib/dal/feed.ts
  - src/lib/dal/lifecycle.ts
  - src/lib/dal/live.ts
  - src/lib/dal/posts.ts
  - src/lib/dal/preview.ts
  - src/lib/dal/safety.ts
  - src/lib/disclose.ts
  - src/lib/headers.ts
  - src/lib/http.ts
  - src/lib/limits.ts
  - src/lib/mail.ts
  - src/lib/next-path.ts
  - src/lib/not-found.ts
  - src/lib/outbox.ts
  - src/lib/post-input.ts
  - src/lib/quota.ts
  - src/lib/score.ts
  - src/lib/viewer.ts
  - src/lib/waitlist.ts
  - src/middleware.ts
  - src/pages/admin/reports.astro
  - src/pages/api/admin/report-action.ts
  - src/pages/api/auth/[...all].ts
  - src/pages/api/finder/account.ts
  - src/pages/api/finder/block.ts
  - src/pages/api/finder/cities.ts
  - src/pages/api/finder/data-request.ts
  - src/pages/api/finder/decide.ts
  - src/pages/api/finder/post.ts
  - src/pages/api/finder/report.ts
  - src/pages/api/finder/request.ts
  - src/pages/finder/index.astro
  - src/pages/finder/post.astro
  - src/pages/finder/requests.astro
  - src/pages/finder/settings.astro
  - src/pages/finder/sign-in.astro
  - src/pages/index.astro
  - src/scripts/finder/admin.ts
  - src/scripts/finder/cities.ts
  - src/scripts/finder/connect.ts
  - src/scripts/finder/dialogs.ts
  - src/scripts/finder/editor.ts
  - src/scripts/finder/forms.ts
  - src/scripts/finder/settings.ts
  - src/scripts/finder/signin.ts
  - src/styles/finder.css
  - src/styles/global.css
  - src/worker.ts
  - test/account.test.ts
  - test/admin.test.ts
  - test/auth-gate.test.ts
  - test/auth.test.ts
  - test/cities.test.ts
  - test/connections.test.ts
  - test/copy-frozen.test.ts
  - test/cron.test.ts
  - test/cursor.test.ts
  - test/dal.test.ts
  - test/disclose.test.ts
  - test/feed.test.ts
  - test/finder-copy.test.ts
  - test/fixtures/city-norm.json
  - test/helpers/seed.ts
  - test/http.test.ts
  - test/legal.test.ts
  - test/limits.test.ts
  - test/mail.test.ts
  - test/next-path.test.ts
  - test/outbox.test.ts
  - test/post.test.ts
  - test/quota.test.ts
  - test/safety.test.ts
  - test/score.test.ts
  - test/waitlist.test.ts
  - vitest.config.ts
  - wrangler.jsonc
findings:
  critical: 0
  warning: 9
  info: 8
  total: 17
  necessity: 0
status: issues_found
fix_report: 02-REVIEW-FIX.md
fix_status: all_fixed
---

# Phase 2: Code Review Report

**Reviewed:** 2026-12-07
**Depth:** standard
**Files Reviewed:** 139 (package-lock.json skipped as a lockfile)
**Status:** issues_found

## Summary

I reviewed the Phase 2 slice 1A source, weighted toward the security-relevant paths: the auth gate, the DAL, the API routes, middleware and headers, migrations, and the finder pages and client scripts. Tests, e2e scripts and CSS got a lighter pass.

**Methodology note.** The Repowise MCP tools (get_answer, search_codebase, get_context) are not in this reviewer's toolset, so I used `grep` and direct reads. No source file was modified. `.claude/gsd-core/references/necessity-review.md` was read. Nothing met the necessity bar: the guards I looked at (`alias()` in live.ts, the `/..` rule in next-path.ts) are trust-boundary or defense-in-depth, which the rubric excludes.

**What I verified as sound:**
- **Posts SQL boundary.** No `FROM`/`JOIN`/`INSERT`/`UPDATE`/`DELETE` against `posts` or `post_contacts` exists outside `src/lib/dal/`. I grepped `src/` for it.
- **Live predicate.** `livePreviewWhere` and `liveWhere` are the only definitions, and every reader uses them. The only reader outside the viewer-aware path is `cardsByPostId`, which uses the preview variant and is guarded by `getInbox`'s `visibleTo` filter.
- **D-09 disclosure.** `toCard` copies a value only for `agrees`. A `differs` or `missing` row has no `value` key. `EvidenceCard.astro` renders only `r.value`. No other response path serialises a candidate row: the preview selects only `handle, published_at`, and the inbox shows contacts only for accepted connections, from the snapshot table. I found no leak of a differing value.
- **Cursor.**
  - It uses HMAC-SHA256 with `crypto.subtle.verify`, which compares in constant time.
  - The key is `CURSOR_HMAC_KEY:viewerId`, so a cursor does not replay across accounts.
  - Any decode failure falls back to page 1.
- **Connection race.**
  - `decideRequest` is one conditional `UPDATE ... WHERE recipient_id = ? AND state = 'pending'`, so exactly one caller wins.
  - The snapshot insert is guarded by `EXISTS (state = ? AND decided_at = ?)`.
  - Both run in a `batch()`.
  - `UNIQUE(user_lo, user_hi)` covers a parallel `createRequest`.
- **Admin 404.** Both `/admin/reports` and `/api/admin/report-action` return an empty or site 404 (not 403) for a non-moderator or signed-out viewer. The check comes before any body parsing.
- **CSRF and origin.**
  - `dist/server/entry.mjs` has `checkOrigin: true`.
  - Astro's `isForbiddenCrossOriginRequest` covers the form-encoded endpoints (decide, data-request, report-action, sign-out).
  - JSON-only endpoints demand exactly `application/json`, which forces a CORS preflight.
- **IDOR.** Every id-taking endpoint resolves through the viewer: `livePostById`, `recipient_id = viewer` in the UPDATE, or sender/recipient membership in `resolveTarget`.
- **safeNext.** `//`, `\`, control characters and non-`/finder|/admin` prefixes are rejected, and encoded forms stay same-origin paths.
- **CSP.** A repo-wide grep finds no inline handler, no `style=` attribute and no `innerHTML`. The two `set:html` uses are JSON data blocks with `<` escaped. Client scripts use `textContent` only.
- **Deletion.** `deleteAccount` leaves a keyed tombstone and scrubs reports and audit of free text and user ids. All other user-linked tables go by `ON DELETE CASCADE` or `SET NULL`.

There are no confirmed critical defects. The nine warnings below are real, verified gaps. The most important are WR-01, WR-02, WR-04 and WR-05, which weaken stated security properties (T-02-61, D-09, SAFE-02).

## Warnings

### WR-01: OTP limits are spent before Turnstile, so anyone can lock out a victim's sign-in or exhaust the global ceiling

**File:** `src/lib/auth-gate.ts:77-98` (also `:101-108`)
**Issue:** On `send`, the per-email cooldown (`otpEmail` burst, 1 per 60 s), the per-email hour counter (5/h), the per-IP hour counter (20/h) and the global hour counter (`otp:global`, 5000/h) are all consumed at lines 79-86. `verifyTurnstile` only runs at line 92. An unauthenticated script with no Turnstile solution therefore gets two effects:
- **Targeted lockout.** It can keep `victim@example.com` in `rate_limited` indefinitely, at about one request a minute.
- **Site-wide outage.** It can drive `otp:global` to its ceiling from a modest pool of IPs, after which every user gets `send_busy` 503.

The `verify` route is also unauthenticated and has no Turnstile. Five wrong guesses against a victim's pending code make Better Auth return `TOO_MANY_ATTEMPTS` and invalidate it. Ten failures an hour (`failKey`) block the victim's correct code with `rate_limited`. The code comment at `:84` records this as a deferred shortcut, but a targeted per-address lockout is a stronger harm than "bots drain the ceiling".
**Fix:** Verify Turnstile (it has its own cost and single-use tokens) before the per-email and global counters, keeping only the cheap per-IP burst ahead of it.
```ts
if (!(await burst(deps.otpIp, ipDigest))) return refuse('rate_limited', 429);
if (route === 'send') {
  if (body.type !== 'sign-in') return refuse('bad_request', 400);
  const human = await verifyTurnstile({ /* as today */ });
  if (!human) return refuse('turnstile_failed', 403);
  // only now spend the per-email, per-IP-hour and global counters
}
```
For `verify`, count `INVALID_OTP` failures against the IP digest as well as the email, so one address cannot be frozen from many places. Alternatively, make the per-email lock on `verify` soft: slow the response instead of refusing the correct code.

### WR-02: Banned-address oracle: a banned address skips Turnstile, so a bad token distinguishes it

**File:** `src/lib/auth-gate.ts:88-98`
**Issue:** `isBanned` runs before `verifyTurnstile`, and a banned address returns `sendOk()` (200). A normal address with a missing or invalid `cf-turnstile-response` returns `403 turnstile_failed`. An attacker can therefore probe any email by posting `{email, type:'sign-in', ageConfirmed:true}` with no token. A 200 means "banned or tombstoned-banned"; a 403 means "not banned". This contradicts the stated T-02-61 rule that "nothing about the answer may differ from a normal send". The `shortcut:` comment at `:47` mentions only timing. The limits at `:79-86` slow the probing but do not stop it.
**Fix:** Run Turnstile first (this also fixes WR-01), then the ban check. A banned address with a valid token gets the fake 200; a bad token gets 403 for everyone.

### WR-03: The filter quota (60/h) is bypassed by replaying any valid cursor with different filters

**File:** `src/lib/dal/feed.ts:47-52`, `src/lib/cursor.ts:10-13`
**Issue:** `admitFilter` runs only when `(opts.tier || opts.mutualOnly) && !pos`. A cursor from an unfiltered page 1 is valid for the whole session. It has no expiry, and its signature does not cover the filter set (`encodeCursor` signs `[tier, score, publishedAt, id]` plus `key:viewerId`). A viewer can save one cursor and call `?loc=city&mutual=1&cursor=C`, `?loc=country&cursor=C` and so on without limit. Each call re-runs the whole ranked query and bills no filter quota. The card-view cap still bounds distinct cards, so exposure is limited, but the ABUSE-01 filter limit is not enforced as designed.
**Fix:** Put the filter set in the signed payload and treat a cursor whose filters differ from the request as page 1 (and charge it).
```ts
const payload = [pos.tier, pos.score, pos.publishedAt, pos.id, filterTag]; // filterTag = `${tier ?? ''}|${mutualOnly ? 1 : 0}`
// decodeCursor(s, key, filterTag) returns null when the tag differs
```
Add a short expiry (for example the hour window) so a saved cursor does not live forever.

### WR-04: Post edits are uncapped, which gives an oracle against D-09 clue secrecy

**File:** `src/pages/api/finder/post.ts:30,39-42`, `src/lib/dal/posts.ts:98-110`, `wrangler.jsonc:26`
**Issue:** `PUT` has only the 5 per minute burst on `POST_WRITE`. It has no Turnstile and no daily cap. Twin clues can be edited freely, and `admitCards` lets a card already seen today be re-read without limit. A single account can:
1. Cycle `twin_age` over 18..99 (82 edits), `twin_sign` over 12 values, `twin_listens` and the joined month.
2. Re-read the same up to 300 cards after each edit.
3. Read each candidate's exact value from the `agrees` rows, for every enumerable clue.

D-09 says a conflicting value never leaves the Worker. The value is never sent, but it is fully recoverable by enumeration. That turns "300 cards a day, agreeing clues only" into "300 cards a day, all enumerable clues". The ranking and the `location.agrees` flag give the same leverage for the city.
**Fix:** Add a daily D1 cap on edits that change a twin clue, using the existing `hit()` primitive.
```ts
if (request.method === 'PUT' && !(await hit(db, `postedit:${viewer.id}`, windowStart(now, 'day'), POST_EDITS_PER_DAY))) return refuse('rate_limited', 429);
```
A cap of about 5 to 10 a day is enough for legitimate use. Optionally apply it only when a twin field differs from the stored post.

### WR-05: A moderator "hide" is undone by delete and recreate

**File:** `src/lib/dal/posts.ts:113-116` and `:72-95`; effect at `src/lib/dal/admin.ts:100`
**Issue:** `hidden_at` lives on the post row. `deletePost` deletes any unexpired own post (`notExpired` only, with no `hidden_at IS NULL`). `createPost` then succeeds, because the old row is gone, and inserts a fresh row with `hidden_at = NULL`. The `hide` action (SAFE-02) is therefore reversible by the owner. Doing it takes about a minute: three creates a day, with Turnstile each time and a 10 minute publication delay. Only `ban` is durable.
**Fix:** Make hidden state survive the post, for example:
- Refuse `DELETE`/create for an account with any hidden post.
- Keep `hidden_at` in `account_state` so `createPost` inherits it.
- Or let `deletePost` erase the content but leave a hidden tombstone row, so `UNIQUE (user_id, season)` blocks the recreate.

### WR-06: A sender's contact snapshot is taken at request time and kept indefinitely, contrary to the DPIA

**File:** `src/lib/dal/connections.ts:18-31,52,68-83`; `docs/finder-dpia.md:22-23,38`; `src/lib/dal/lifecycle.ts` (no connection purge)
**Issue:** `createRequest` calls `snapshot(db, id, 'sender', ...)` inside the request batch, so the sender's email, Instagram, Discord and other contact are copied into `connection_contacts` immediately. Three consequences:
- **Declined requests.** `decide('decline')` neither deletes the snapshot nor clears it.
- **Pending requests.** No job ever expires a pending request, so the snapshot stays until a user deletes their account or the 12-month inactivity job runs.
- **Stale contacts.** If the sender later edits out an Instagram handle or deletes the post, the old snapshot is still disclosed when the recipient accepts.

The DPIA table says "Contact snapshot taken on acceptance … With the connection". That is wrong for the sender's side, and it is an unlisted retention gap against DATA-01 and minimisation.
**Fix:**
- On `decline`, delete the connection's `connection_contacts` rows in the same batch.
- Add a cron step that expires pending requests older than N days, with their snapshot.
- Better, snapshot the sender at acceptance time from the live post, as the DPIA states.
- Otherwise, correct the DPIA and privacy text to describe request-time copying and its retention.

### WR-07: Inbox evidence cards silently vanish for large inboxes (D1 100-parameter limit)

**File:** `src/lib/dal/feed.ts:94`, `src/pages/finder/requests.astro:41`, `src/lib/dal/connections.ts:133`
**Issue:** `cardsByPostId` builds `IN (?,?,...)` with one placeholder per post id, plus three live binds. `getInbox` returns up to 200 rows, and `requests.astro` passes every shown id. D1 allows 100 bound parameters per statement. `quota.ts:26` shows the authors know this limit. With about 97 or more rows in one tab (incoming requests are not capped per recipient) the query throws. `requests.astro:41` swallows it with `.catch(() => new Map())`, so every row degrades to a plain tile with no evidence card and no error. Separately, `getInbox` truncates at 200, so older pending requests become unreachable while the badge (`pendingCount`) still counts them.
**Fix:** Chunk the ids (at most 90 per statement) in `cardsByPostId`, and surface the failure instead of swallowing it. Add a cursor or older-requests path before the 200 cap becomes reachable.

### WR-08: The post draft in localStorage is not disclosed and survives sign-out and account deletion

**File:** `src/scripts/finder/editor.ts:13,189`; `src/scripts/finder/settings.ts:16-28`; `docs/finder-dpia.md` and `src/config/legal-text.ts` (no mention)
**Issue:** While a post is being created, every change stores the location and all clue fields (own and twin) in `localStorage['toolify:finder:draft:v1']`. It is dropped only on a successful create, a successful delete or the page's "discard draft" button. The sign-out form and the account-delete handler never clear it, so on a shared device a deleted or signed-out user's city, age, sign and other clues remain readable. The DPIA says "one cookie" and the privacy notice does not mention on-device storage, which is an ePrivacy and transparency gap for LEGAL-01.
**Fix:** Call the `dropDraft` logic on sign-out and after a successful account delete (move the key constant into `forms.ts`). Add a line about the on-device draft to the privacy text and DPIA, or drop the feature.

### WR-09: Account deletion removes sign-in codes by substring match

**File:** `src/lib/dal/account.ts:34`
**Issue:** `DELETE FROM verification WHERE instr(lower(identifier), lower(?)) > 0` matches any identifier that contains the address. Better Auth identifiers look like `sign-in-otp-<email>`. Deleting `b@x.com` therefore also deletes the pending code of `bob@x.com` (or `a-b@x.com`). The effect is small, but the match is wrong, and an attacker who owns a short address can use it to knock out a specific victim's pending code.
**Fix:** Match exactly, for each type Better Auth writes:
```sql
DELETE FROM verification WHERE lower(identifier) IN ('sign-in-otp-' || lower(?1), 'email-verification-otp-' || lower(?1), 'forget-password-otp-' || lower(?1))
```

## Info

### IN-01: The mail stub logs the OTP and address; stub is the shipped default

**File:** `src/lib/mail.ts:59-64`, `wrangler.jsonc:39-40`
**Issue:** The stub transport does `console.log('MAIL_STUB ' + JSON.stringify({ to, text }))`. `text` contains the 6-digit code, and the stub is the default `MAIL_PRIMARY` in the deployed `vars` with `observability.enabled`. `check-predeploy.sh` blocks a deploy while it is `stub`, which is the only guard. `stubSent` also grows without bound in a long-lived isolate.
**Fix:** Log only `kind` unless an explicit local flag is set, and cap or clear `stubSent`.

### IN-02: `npm run preview` cannot complete a local sign-in

**File:** `.dev.vars.example:1-11`, `README.md:13`, `wrangler.jsonc:38`
**Issue:** Local `wrangler dev` reads `BETTER_AUTH_URL` from `vars` (`https://toolify.services`), and `.dev.vars.example` does not override it. Better Auth then rejects the `http://localhost` Origin, and cookies get the `__Secure-` prefix. `smoke.sh`, `glass-suite.sh` and `finder-e2e.cjs` all pass `--var BETTER_AUTH_URL:http://127.0.0.1:$port`, which hides the gap.
**Fix:** Add a commented `BETTER_AUTH_URL=http://localhost:8790` line to `.dev.vars.example` and mention it in the README.

### IN-03: No plus-address canonicalisation, so per-account quotas and bans are bypassable

**File:** `src/lib/auth-gate.ts:68`
**Issue:** The email is NFKC-lowercased but not canonicalised for `+tag` (or Gmail dots). `a+1@gmail.com` and `a+2@gmail.com` are separate accounts. Each gets its own one-post-per-season slot, 300 card views a day, 60 filters an hour, and escapes a ban on the base address. The cost is a Turnstile solve and mailbox access per account.
**Fix:** Decide a policy. At minimum, strip `+tag` for the tombstone and ban lookups. Or accept the limit and say so in the DPIA's risk section.

### IN-04: The moderation audit retention in the DPIA does not match the code

**File:** `docs/finder-dpia.md:26`, `src/lib/dal/lifecycle.ts:81-85`
**Issue:** The DPIA says audit rows are "Kept while moderation runs; reviewed by the owner", but `purgeAudit` deletes them after `AUDIT_DAYS` (30). The retention figure in the document should be the one the cron enforces.
**Fix:** Put "30 days" in the DPIA row, taken from `AUDIT_DAYS`.

### IN-05: `getFeed` and `cardsByPostId` accept a moderator-hidden own post; only the page enforces the gate

**File:** `src/lib/dal/feed.ts:41,90`
**Issue:** Both functions check `!own || own.expired`. `getFinderState` additionally treats a hidden post as `gate`, and `index.astro` relies on that. A future caller of `getFeed` that skips `getFinderState` would serve the feed to a user whose post was hidden. D-09 says the gate is enforced when the server builds the response, so it should hold in the DAL.
**Fix:** Require `own.live || own.publishesInMinutes > 0` inside `getFeed` and `cardsByPostId`.

### IN-06: A banned user cannot use self-serve erasure or data requests

**File:** `src/lib/viewer.ts:17`, `src/pages/api/finder/account.ts:19`
**Issue:** A banned account loads as `viewer = null`, so `/api/finder/account` returns 401 and the settings page redirects. The user cannot delete the account or file a data request from the product. Their data lives on until the 12-month inactivity job. This may be intended (evidence retention), but it is not stated in the DPIA.
**Fix:** Document the retention basis, or allow account deletion and data requests for banned users while keeping every other route closed.

### IN-07: `/api/finder/cities` has no rate limit and loads a session on every keystroke

**File:** `src/lib/cities.ts:40-50`, `src/middleware.ts:12-16`, `wrangler.jsonc:22-29`
**Issue:** The endpoint is public by design, but it sits under a `SESSION_PREFIXES` path, so each call also runs `getSession` and `loadViewer` (two D1 reads) before the city query. There is no burst limiter. An anonymous client can drive unbounded D1 reads.
**Fix:** Bind a small `CITIES_READ` limiter keyed by IP bucket, and skip viewer loading for this path.

### IN-08: `normalizeCity` is reused for artists, genre and song

**File:** `src/lib/post-input.ts:95,102-103`, `src/lib/cities.ts:6-9`
**Issue:** The function name says "city" but it normalises every free-text clue and truncates to 80 code points. The result is correct, but the name hides the coupling: a change for city matching also changes how all clue agreement is decided.
**Fix:** Rename to `normalizeText` (or export an alias) and keep the shared fixture test.

---

_Reviewed: 2026-12-07_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: standard_
