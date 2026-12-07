---
phase: 02-free-audio-twin-finder
fixed_at: 2026-12-07T13:20:00Z
review_path: .planning/phases/02-free-audio-twin-finder/02-REVIEW.md
iteration: 1
findings_in_scope: 12
fixed: 12
skipped: 0
recorded: 5
status: all_fixed
---

# Phase 2: Code Review Fix Report

**Fixed at:** 2026-12-07
**Source review:** `.planning/phases/02-free-audio-twin-finder/02-REVIEW.md`
**Iteration:** 1

**Summary:**
- Findings in scope: 12 (WR-01 to WR-09, IN-03, IN-05, IN-07). Three security-audit notes were fixed as well.
- Fixed: 12 findings and 3 audit notes, in 14 commits (WR-01 and WR-02 share one change and one commit).
- Skipped: 0
- Recorded only, no code change, by instruction: 5 (IN-01, IN-02, IN-04, IN-06, IN-08)
- Tests: 467 passing in 29 files (baseline before this run: 423 in 26 files). `npm run check`: 0 errors. `bash scripts/check-brand.sh`: BRAND OK. The DAL boundary test (`test/dal.test.ts`) passes inside the vitest run.
- Where verification ran: the main checkout. `workflow.use_worktrees` is `false` in `.planning/config.json`, so no worktree was created.
- Not run, by instruction: `scripts/smoke.sh`, any e2e script, any server start or stop.

## Disposition

| Id | Disposition | Commit | Test |
| --- | --- | --- | --- |
| WR-01 | fixed: requires human verification | f0a8e88 | `test/auth-gate.test.ts` "Turnstile comes before the per-address counters and the ban check": a bad token on send and on verify spends no counter and never calls Better Auth |
| WR-02 | fixed: requires human verification | f0a8e88 | same block: a bad token answers the same bytes for a banned and an unbanned address; the existing valid-token byte-equality test is unchanged |
| WR-03 | fixed: requires human verification | 7de9eb6 | `test/cursor.test.ts` (filter binding, one-hour expiry, future issue time) and `test/feed.test.ts` (replay under other filters hits the filter quota; a stale cursor is page 1 and is charged) |
| WR-04 | fixed: requires human verification | 16cff91 | `test/post.test.ts`: an edit with a failed check is 403; the 11th edit in a day is 429; next day works |
| WR-05 | fixed: requires human verification | 7be8c90 | `test/admin.test.ts` "a hide survives delete and recreate": recreate after hide starts hidden (twice), restore lifts it, account deletion erases it |
| WR-06 | fixed: requires human verification | 31576e1 | `test/connections.test.ts` "the sender copy does not outlive the request" (5 cases) and `test/cron.test.ts` "purgeEphemera: the sender copy of a request nobody can accept" |
| WR-07 | fixed | 034f3dc | `test/connections.test.ts` "reads a long id list in chunks": 250 ids, every card returned, no statement over 100 binds |
| WR-08 | fixed | 5a3dfca | `test/draft.test.ts`: `dropDraft` removes only the draft key and tolerates blocked storage; source probes that settings.ts and signin.ts call it |
| WR-09 | fixed | 8df42c7 | `test/account.test.ts` "sign-in codes in account deletion": exact identifiers deleted, `bob@x.com`, `a-b@x.com` and a suffix address kept |
| IN-03 | fixed: requires human verification | f74a502 | `test/auth-gate.test.ts` "plus-tag canonicalisation": shared send limits and verify lock across tags, ban and tombstone hold across tags, delivery address keeps its tag |
| IN-05 | fixed: requires human verification | 02042e5 | `test/feed.test.ts` "the gate is enforced inside getFeed and cardsByPostId": hidden-live, hidden-pending and expired viewers get nothing |
| IN-07 | fixed | 585467a | `test/cities.test.ts` "the cities endpoint limit": 429 before any database call, real `CITIES_READ` binding, `needsSession` is false for the path |
| Audit: predeploy | fixed | 742e155 | `scripts/check-predeploy-probe.sh` (prints PROBE OK; fails on the old prefix rule). Wired into `scripts/smoke.sh` next to the brand probe |
| Audit: error logging | fixed | afb4a52 | `test/logging.test.ts`: no console call in `src/` passes a caught error object |
| Audit: checkOrigin | fixed | e7e8c17 | `test/origin.test.ts`: config states `checkOrigin: true`; Astro's own origin-check middleware refuses cross-origin form posts to decide, data-request, report-action, sign-out and settings |
| IN-01 | recorded | none | none |
| IN-02 | recorded | none | none |
| IN-04 | recorded | none | none |
| IN-06 | recorded | none | none |
| IN-08 | recorded | none | none |

## Fixed Issues

### WR-01 and WR-02: Turnstile before the OTP counters and the ban check

**Files modified:** `src/lib/auth-gate.ts`, `src/scripts/finder/signin.ts`, `scripts/lib/finder-session.cjs`, `test/auth-gate.test.ts`, `test/auth.test.ts`, `test/helpers/seed.ts`
**Commit:** f0a8e88
**Applied fix:** After the per-IP burst, both routes now verify Turnstile first. Only then does send spend the per-email cooldown, the per-email and per-IP hour counters and the global ceiling, and only then does the ban check run. Verify checks the token before it reads or writes the per-email failure count. A bad token is 403 `turnstile_failed` for every address, so banned and unbanned addresses answer identical bytes. The `shortcut:` comment about "counted before Turnstile" is gone. The timing `shortcut:` comment stays, with the Turnstile clause removed.
Because verify now needs a token, the sign-in client takes one for verify (and resets it, as it already did for send), and `finder-session.cjs` sends the Turnstile test token on verify.
**Decisions to confirm:** (1) The per-IP burst limiter still runs before Turnstile. It is the cheap guard that stops Turnstile siteverify calls being hammered, and it is not a per-address counter. (2) Verify has no ban check today, so on verify the change is the token plus "no failure count without a solved check".

### WR-03: cursor bound to filters and issue time

**Files modified:** `src/lib/cursor.ts`, `src/lib/dal/feed.ts`, `src/config/finder.ts`, `test/cursor.test.ts`, `test/feed.test.ts`
**Commit:** 7de9eb6
**Applied fix:** The signed payload now carries the normalised filter tag (`tier|mutual`) and the issue time. `decodeCursor` returns null for a different filter set, a cursor older than `CURSOR_TTL_MINUTES` (60, new constant) or one issued in the future. "Reject it with the existing error state" is implemented as the existing behaviour for a bad cursor: it decodes to null, the request is page 1, and a filtered page 1 is charged to the filter quota (so it cannot bypass it).

### WR-04: edit cap and Turnstile

**Files modified:** `src/config/finder.ts`, `src/pages/api/finder/post.ts`, `src/pages/finder/post.astro`, `src/scripts/finder/editor.ts`, `test/post.test.ts`, `scripts/e2e/editor.cjs`
**Commit:** 16cff91
**Applied fix:** New `POST_EDITS_PER_DAY = 10`. `PUT` now verifies Turnstile and spends a daily `postedit:<viewer>` counter, in the same order as create. It already had the shared 5 a minute burst. The edit page now renders the Turnstile slot and the editor sends a token on save. `scripts/e2e/editor.cjs` was updated to expect the slot in edit mode and wait for the token before saving (not run).

### WR-05: a moderator hide survives delete and recreate

**Files modified:** `migrations/0006_post_hidden.sql` (new), `src/lib/dal/admin.ts`, `src/lib/dal/posts.ts`, `test/admin.test.ts`, `docs/finder-dpia.md`
**Commit:** 7be8c90
**Applied fix:** New table `post_hidden (user_id, season, hidden_at)`, cascading with the user. The moderator `hide` action writes it, `restore` deletes it, and `createPost` gives the new post that `hidden_at` in the same batch. This also covers renewal after expiry. The DPIA inventory has a row for it. `ban` is unchanged (a ban already outlives the post through the account state and tombstone).
**Decision recorded:** marker table keyed by user and season, rather than keeping a tombstone post row, because a tombstone row would make the owner's next create answer `already_posted` and would need content scrubbing.

### WR-06: sender contact copy

**Files modified:** `src/lib/dal/connections.ts`, `src/lib/dal/posts.ts`, `src/lib/dal/lifecycle.ts`, `test/connections.test.ts`, `test/cron.test.ts`, `docs/finder-dpia.md`
**Commit:** 31576e1
**Applied fix:**
- Decline deletes the connection's sender copy in the same batch, guarded so only the winning decision deletes.
- `deletePost` deletes the sender copy of the viewer's pending requests (received and sent) in the same batch as the post delete.
- `purgeEphemera` (the existing daily job) deletes the sender copy of a pending request that is older than `POST_TTL_DAYS` or whose recipient has no unexpired post. This is the "recipient post expires" case.
- Accept now also requires that the sender copy still exists. Without that guard a recipient could accept a request whose copy was dropped and receive nothing while sending their own contacts, which breaks the symmetric exchange the code comment promises.
- The DPIA inventory and necessity text now describe request-time copying and its retention.
**Beyond the brief:** the sender-deletes-own-post case and the accept guard. **Left as is:** a sender who edits a contact out of a still-live post does not change an already-pending copy. The DPIA says so.

### WR-07: inbox card chunking

**Files modified:** `src/lib/dal/feed.ts`, `test/connections.test.ts`
**Commit:** 034f3dc
**Applied fix:** `cardsByPostId` reads ids in chunks of 90 (plus 3 live binds, under 100) in one `db.batch`. The reviewer's other two suggestions (stop swallowing the error in `requests.astro`, a path past the 200-row cap) were not asked for and are not done.

### WR-08: editor draft key

**Files modified:** `src/scripts/finder/forms.ts`, `src/scripts/finder/editor.ts`, `src/scripts/finder/settings.ts`, `src/scripts/finder/signin.ts`, `test/draft.test.ts` (new), `docs/finder-dpia.md`
**Commit:** 5a3dfca
**Applied fix:** `DRAFT_KEY` and `dropDraft` moved to `forms.ts` and are shared with the editor. Account deletion calls `dropDraft` after the success response and before leaving. Sign-out is a native form post, so there is no script-side success response: the sign-in page clears the draft when it is reached with `?status=signedOut` (the sign-out 303) or `?status=deleted`. The DPIA lists the on-device draft and its clearing.

### WR-09: exact verification delete

**Files modified:** `src/lib/dal/account.ts`, `test/account.test.ts`
**Commit:** 8df42c7
**Applied fix:** `lower(identifier) IN ('sign-in-otp-' || lower(?1), 'email-verification-otp-' || lower(?1), 'forget-password-otp-' || lower(?1))`.

### IN-03: canonical address for keys only

**Files modified:** `src/lib/dal/account.ts`, `src/lib/auth-gate.ts`, `src/lib/dal/safety.ts` (comment), `test/auth-gate.test.ts`
**Commit:** f74a502
**Applied fix:** `canonicalEmail` (NFKC, lower-case, `+tag` removed from the local part, all domains; a leading `+` is left alone) is used for the `otpsend` and `otpfail` counter keys, the ban lookup (the stored address is canonicalised in SQL, scanning banned accounts only) and `tombstoneHash`. The address forwarded to Better Auth, and every stored address, is unchanged.
**Side effects to know:** (1) Tombstones written before this change for an address that had a `+tag` were hashed with the tag and will not match for the rest of their 30-day window. Untagged addresses hash the same as before. (2) Two live accounts that already differ only by tag stay two accounts; a ban on one now blocks new sign-in codes for all of them, but it does not delete the others' sessions.

### IN-05: gate inside the DAL

**Files modified:** `src/lib/dal/feed.ts`, `src/lib/dal/posts.ts`, `test/feed.test.ts`
**Commit:** 02042e5
**Applied fix:** One `mayBrowse` rule (unexpired, and live or about to publish) is used by `getFinderState`, `getFeed` and `cardsByPostId`. `getOwnPost` now reports `publishesInMinutes: 0` for a hidden post. Without that, a hidden post in its first 10 minutes counted as "about to publish" and passed the gate. This matters more after WR-05, because a recreated post under a hide marker starts hidden and pending.

### IN-07: cities limit

**Files modified:** `wrangler.jsonc`, `vitest.config.ts`, `src/lib/cities.ts`, `src/lib/session-paths.ts` (new), `src/middleware.ts`, `src/pages/api/finder/cities.ts`, `test/cities.test.ts`
**Commit:** 585467a
**Applied fix:** New `CITIES_READ` binding (60 a minute per IP bucket; 3 in the test config) through the existing `burst` adapter and `ipBucket`. `handleCities` takes the limiter and IP and answers 429 `rate_limited` before any database call. `needsSession` (new, tiny) lets the middleware skip session and viewer loading for `/api/finder/cities`.

### Audit: `scripts/check-predeploy.sh` origin match

**Commit:** 742e155
`BETTER_AUTH_URL` must now equal `https://toolify.services` exactly. It still exits non-zero on the placeholders (stub mail, the Turnstile test key), which `scripts/check-predeploy-probe.sh` also asserts. The probe is a shell script in the style of `check-brand-probe.sh`; vitest cannot run bash in the workerd pool.

### Audit: error logging

**Commit:** afb4a52
`finder/index.astro` (two places) and `finder/requests.astro` now log `e instanceof Error ? e.name : 'unknown'`.

### Audit: `security.checkOrigin`

**Commit:** e7e8c17
`astro.config.mjs` states `security: { checkOrigin: true }`. The test imports Astro's origin-check middleware by file path (it is not a public export; Astro is pinned at 7.4.14, and the test is what notices a move).

## Recorded, no code change

| Id | Reason |
| --- | --- |
| IN-01 | The mail stub logs the OTP and address by design for local runs. `check-predeploy.sh` already refuses a deploy while `MAIL_PRIMARY` or `MAIL_FALLBACK` is `stub`, so it cannot ship. Left alone by instruction. |
| IN-02 | `npm run preview` cannot complete a local sign-in because `BETTER_AUTH_URL` comes from `wrangler.jsonc` vars. The smoke, glass and e2e scripts pass `--var BETTER_AUTH_URL:http://127.0.0.1:$port`. Developer-only; left alone by instruction. |
| IN-04 | The DPIA audit-retention row ("kept while moderation runs") disagrees with the 30-day `AUDIT_DAYS` the cron enforces. This is a counsel item and is already in QUAL-02 section 6. Left alone by instruction. |
| IN-06 | A banned account loads as `viewer = null`, so it cannot use self-serve erasure or the data request form, and its data waits for the 12-month inactivity job. Record for counsel and the owner. The manual route today is a request to the privacy contact. The retention basis (evidence for moderation) is not yet written in the DPIA. |
| IN-08 | `normalizeCity` is shared by city and free-text clue matching. Naming only; the shared fixture test already pins the behaviour. Left alone by instruction. |

## For counsel and the owner

- `src/config/legal-text.ts` is frozen and was not touched. The privacy notice does not mention: the on-device post draft in `localStorage` (WR-08), the sender's request-time contact copy and its deletion rules (WR-06), or the hide marker (WR-05, a moderation record that lives until restore or account deletion). All three are in `docs/finder-dpia.md`; owner item 8 there asks for them in the next reviewed notice text.
- IN-06 above (banned users and erasure) needs a counsel decision.

## Before the owner reviews on the running server

- **Migration 0006 is not applied to any database.** The wrangler dev instance on 8790 was not touched. `createPost` now reads `post_hidden`, so a build of this code against a database without migration 0006 fails on create. Apply it with `npm run db:local` (or the usual migrations apply) before rebuilding and restarting.
- **`wrangler.jsonc` has a new `CITIES_READ` rate-limit binding.** A running `wrangler dev` needs a restart to see it, and the types file is regenerated by `npm run check` (done; `worker-configuration.d.ts` is gitignored).
- `scripts/e2e/editor.cjs`, `scripts/lib/finder-session.cjs` and `scripts/smoke.sh` were edited for the new Turnstile and probe behaviour and were not run.

## Could not fix, or limits of the fixes

- Repowise MCP tools (`get_risk`, `get_context`) are not in this agent's toolset, so no risk lookup was possible. Grep and direct reads were used instead, including a grep for every caller of the changed signatures (`encodeCursor`, `decodeCursor`, `handleCities`, `tombstoneHash`).
- WR-07: the 200-row inbox cap and the swallowed error in `requests.astro` remain (not in the brief).
- WR-06: a copy goes stale if the sender edits a contact out while the request is pending (documented in the DPIA, not changed).
- IN-03: no dot folding for Gmail, by the stated rule.
- Logic fixes are marked "requires human verification" above because the tests check behaviour I defined from the brief, not the owner's intent: WR-01 to WR-06, IN-03 and IN-05.

---

_Fixed: 2026-12-07_
_Fixer: Claude (gsd-code-fixer)_
_Iteration: 1_
