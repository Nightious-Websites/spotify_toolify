---
phase: 02-free-audio-twin-finder
verified: 2026-12-07T14:45:00Z
status: human_needed
score: 8/8 must-haves verified
covered_files:
  - ".planning/phases/02-free-audio-twin-finder/02-01-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-01-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-02-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-02-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-03-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-03-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-04-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-04-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-05-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-05-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-06-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-06-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-07-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-07-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-08-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-08-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-09-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-09-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-10-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-10-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-11-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-11-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-12-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-12-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-13-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-13-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-14-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-14-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-15-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-15-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-16-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-16-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-17-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-17-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-18-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-18-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-19-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-19-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-20-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-20-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-21-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-21-SUMMARY.md"
  - ".planning/phases/02-free-audio-twin-finder/02-22-PLAN.md"
  - ".planning/phases/02-free-audio-twin-finder/02-22-SUMMARY.md"
  - "src/config/finder.ts"
  - "src/lib/admin.ts"
  - "src/lib/alerts.ts"
  - "src/lib/cron.ts"
  - "src/lib/dal/connections.ts"
  - "src/lib/dal/feed.ts"
  - "src/lib/dal/lifecycle.ts"
  - "src/lib/dal/live.ts"
  - "src/lib/dal/preview.ts"
  - "src/lib/quota.ts"
  - "src/pages/admin/reports.astro"
  - "src/pages/api/admin/report-action.ts"
  - "src/pages/finder/index.astro"
  - "wrangler.jsonc"
covered_digest: "v4:sha256:c6c68aceb49c97ae7010832bff2c9fc5fbd8278daba52f03e0448d4d75ecaacb"
behavior_unverified: 0
overrides_applied: 0
deferred:
  - truth: "FIND-04 playlist links and reactions; FIND-06 opt-in daily strong-match digest; notification centre; full admin UI; extra locales; self-serve JSON export"
    addressed_in: "Slice 1B (same phase, later work)"
    evidence: "ROADMAP Phase 2 Goal: 'Complete reactions, playlist links, alerts, admin UI and i18n in slice 1B'; 02-CONTEXT.md lines 22 and 189. Excluded from 1A by design; the orchestrator confirmed the scope."
human_verification:
  - test: "Open /finder on a real iPhone (Safari/WebKit) over the LAN. Exercise the city typeahead, an OTP sign-in with iOS code autofill, the report/block/request dialogs (showModal) including scroll behaviour behind a dialog, and the :has()-dependent states."
    expected: "Typeahead suggestions appear and select; the code autofills; dialogs open, trap focus and do not scroll the page behind them; layout matches the approved Chromium render."
    why_human: "No WebKit device exists in the sandbox. 02-QUAL02-REVIEW section 10 and the dialog scroll guard (dialogs.ts) were verified only against headless Chromium. The owner has not reported this check."
  - test: "Counsel and owner reconcile the drafted privacy/terms text with shipped behaviour (02-QUAL02-REVIEW section 6, items 1-6), fill {CONTROLLER} and {GOVERNING_LAW}, decide the Art 27 representatives, then set legal.reviewed and re-pin LEGAL_SHA256."
    expected: "Privacy text says what the code does: the keyed email hash also lives up to 30 days in scrubbed reports rows and moderation_audit; post expiry is create time + 60 days (about 10 minutes before 60 days after publication); undelivered outbox rows and pre-ban verification rows are described or purged; Settings delete notice and privacy page agree."
    why_human: "Legal wording needs counsel. The mismatches are recorded, not fixed, and the pages are marked drafts. check-predeploy.sh fails on them by design, so nothing can ship, but LEGAL-01 ('live before any data is collected') is not met until this is done."
  - test: "Owner approves or changes the 'Usually listens' option label set and the D-14 amendment (post-created message no longer promises an expiry reminder email)."
    expected: "Owner decision recorded; test/finder-copy.test.ts pins the final wording."
    why_human: "Product wording decision handed to the owner (02-QUAL02-REVIEW section 10)."
  - test: "Owner stops required before any deploy (not gaps): choose and credential the mail sender (MAIL_PRIMARY/MAIL_FALLBACK are stub); production Turnstile keys; wrangler login, d1 create, production migrations and city seed; secrets (BETTER_AUTH_SECRET, CURSOR_HMAC_KEY, TOMBSTONE_HMAC_KEY, DISCORD_WEBHOOK_URL, MODERATOR_EMAILS); Workers Paid; per-IP WAF rules and budget alerts; named moderators, 24-hour commitment and Cloudflare Access on /admin/*; trademark, domain, legal entity and art licences."
    expected: "Each item done by the owner; check-predeploy.sh then exits 0."
    why_human: "Needs the owner's accounts, money or legal decisions. ABUSE-01 'per-IP WAF limits' and OPS-01 'budget alarms' are dashboard configuration, not code."
---

# Phase 2: Free Audio Twin Finder (slice 1A) Verification Report

**Phase Goal:** Launch the finder (slice 1A): email OTP accounts, adult participation, structured directional clues; a concealed preview and server-enforced post gate, evidence-based ranking, narrowed filters; private connection requests, block/report and moderation; anti-scraping controls, 60-day expiry, and the legal and privacy set. Reactions, playlist links, alerts, admin UI and i18n are slice 1B.
**Verified:** 2026-12-07T14:45:00Z (HEAD 82dc554)
**Status:** human_needed
**Re-verification:** No, initial verification

Repowise MCP tools were not callable in this agent (no repowise tools exposed), so lookups used Read and Grep on the files named below.

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | A user can create a post, discover and assess candidates with directional evidence, and privately connect after mutual acceptance | VERIFIED | Post create/edit/delete API and DAL (`src/pages/api/finder/post.ts`, `dal/posts.ts`); `getFeed` scores each direction separately and returns evidence-only cards (`dal/feed.ts` -> `score.ts`, `disclose.ts` `toCard`); `createRequest`/`decideRequest` in `dal/connections.ts`: one conditional UPDATE decides, accept snapshots only the contacts each side chose, declined pairs cannot re-request, `contactRows` reveals only for `state='accepted'`. `test/connections.test.ts:219` (concurrent accept/decline has exactly one winner), `test/disclose.test.ts`, `test/score.test.ts` pass in the 467-test run. Finder e2e (8 flows incl. signin, editor, feed, connect) reported green by orchestrator. |
| 2 | Visitors see a 3-card concealed preview; scrolling/filtering requires authentication AND a post, enforced on the server | VERIFIED | `dal/preview.ts` selects only `handle, published_at`, max 3. `getFeed` returns empty for any viewer without a live/pending post "whoever calls" (feed.ts:46); `index.astro` branches on `getFinderState`. Every reader goes through `live.ts` `liveWhere`/`livePreviewWhere`; `test/dal.test.ts` source-scans for `FROM posts` outside the DAL. |
| 3 | An administrator can handle reports | VERIFIED | `src/pages/admin/reports.astro` (404 via `siteNotFound` for non-moderators) and `api/admin/report-action.ts` (moderator allowlist, `actOnReport` writes audit rows). `alerts.ts`: Discord body is only report id + reason code with `allowed_mentions.parse=[]`; mail alert is an outbox row with no PII. `test/admin.test.ts:92` (non-moderator gets empty 404, nothing changes), `test/safety.test.ts`. |
| 4 | Scripted enumeration is stopped by quotas | VERIFIED | `quota.ts`: exact D1 counters, 300 distinct cards/day (guarded INSERT per id, batch), 60 filters/hour, repeat-offender scraping report on third day in seven; `cursor.ts` HMAC cursor bound to viewer, filter set and issue time; page size 20, no totals; 10-minute publication delay (`PUBLICATION_DELAY_MIN`, `posts.ts:81`); Turnstile on sign-in and post (`auth-gate.ts`, `post.ts`); per-IP/per-email bursts in `wrangler.jsonc` ratelimits and `limits.ts`; routes `noindex`/no-store. `test/quota.test.ts:35` (300 admitted, 301st refused), `quota.test.ts:71`, `limits.test.ts:19` (exactly one of two parallel calls at the edge), `cursor.test.ts`. |
| 5 | Expired posts disappear (60 days; hard delete 30 days later; tombstone 30 days) | VERIFIED | `live.ts` filters `expires_at > now` at read time (every reader); `posts.ts:81` sets `expires_at = created + POST_TTL_DAYS (60)`; `cron.ts` registers `hardDeleteExpired` (cutoff now-30d, 500 x 10 batched, FK cascades), `purgeTombstones`, `purgeReports`, `purgeAudit`, `deleteInactive`, `purgeEphemera` on `17 3 * * *`, matching `wrangler.jsonc` crons. `test/cron.test.ts`, `test/dal.test.ts` pass. `season` + `clue_schema_version` columns present (`SEASON`, `CLUE_SCHEMA_VERSION`; `live.ts` filters on season). |
| 6 | The finder does not depend on the Spotify API and no surface uses the Spotify mark in its name | VERIFIED | `bash scripts/check-brand.sh` -> `BRAND OK (361 source, 238 built)` (run here). Grep for `api.spotify`, `accounts.spotify`, `open.spotify`, embed in `src`, `wrangler.jsonc`, `package.json`: no hits. |
| 7 | Sign-in is email OTP with adult (18+) confirmation, server-stamped | VERIFIED | `auth.ts:24-27` `ageConfirmedAt` set server-side on create only, never from input; `auth-gate.ts` refuses sends without `ageConfirmed === true`; Turnstile fail-closed; `test/auth.test.ts:118` (two parallel verifies of one code yield exactly one 200), `auth-gate.test.ts`, `turnstile.test.ts`. |
| 8 | Legal and privacy set exists and a rights flow works (self-serve deletion, export request within one month) | VERIFIED (drafts) | `src/pages/privacy.astro`, `terms.astro`, `docs/finder-dpia.md`, `src/config/legal-text.ts`; `api/finder/account.ts` (self-serve delete leaving only the tombstone, `test/account.test.ts`), `api/finder/data-request.ts` (operator answers within a month). Content is drafted, pending counsel: see human verification items. |

**Score:** 8/8 truths verified (0 present, behavior-unverified). The state-transition and race invariants (single accept/decline winner, exact quota edge, single OTP use) each have a passing named vitest test.

### Deferred Items

Excluded from slice 1A by the roadmap goal and confirmed by the orchestrator; not gaps.

| # | Item | Addressed In | Evidence |
|---|------|-------------|----------|
| 1 | FIND-04 playlist link and reactions | Slice 1B | ROADMAP Phase 2 Goal; 02-CONTEXT.md:22,189 |
| 2 | FIND-06 opt-in daily strong-match digest and notification centre | Slice 1B | 02-DRAFT.md:62; 02-CONTEXT.md:189 (1A ships the on-site pending badge and the 1-per-recipient-per-hour request mail) |
| 3 | Full admin UI, extra locales, self-serve JSON export | Slice 1B | 02-CONTEXT.md:189 |

### Required Artifacts

All 22 PLAN `must_haves.artifacts` blocks run through `gsd-tools query verify.artifacts`: every declared file exists. Four tool flags were checked by hand and are stale declarations, not missing behaviour:

| Artifact | Flag | Status | Details |
|----------|------|--------|---------|
| `src/lib/cities.ts` (02-05) | "Missing export: CITY_ATTRIBUTION" | INFO | Export removed deliberately as dead code in 02-15 (02-QUAL02-REVIEW section 8). The GeoNames credit ships through `copy.finder.post.cityCredit` (`site.ts:300`) rendered by `CityField.astro`. |
| `src/config/site.ts` (02-17) | "Missing pattern: copy.finder" | INFO | The deck is `export const copy = { ... finder: {...} }` (`site.ts:74`, `:210`); the literal text `copy.finder` simply does not appear in the file. |
| `src/scripts/finder/editor.ts` (02-21) | "Missing pattern: toolify:finder:draft:v1" | INFO | The key moved to `DRAFT_KEY` in `forms.ts:5` (WR-08 fix); `editor.ts` imports and uses it (`:5`, `:179`, `:188`). `test/draft.test.ts` pins it. |
| 02-11 key link settings.astro -> account.ts | "/api/finder/account not found" | INFO | The fetch lives in `src/scripts/finder/settings.ts:18` (`postJson('/api/finder/account', ...)`), wired from the page. Link is intact. |

### Key Link Verification

`verify.key-links` across 22 plans: all links verified except the 2 stale patterns above (02-11, 02-21), both resolved by hand. Core data path traced by hand: `index.astro` -> `getFinderState`/`getFeed`/`getPreview` -> `liveWhere`/`livePreviewWhere` (single definition of "live") -> `admitCards`/`admitFilter` -> `toCard`.

### Data-Flow Trace (Level 4)

| Artifact | Data Variable | Source | Produces Real Data | Status |
|----------|---------------|--------|--------------------|--------|
| `finder/index.astro` feed | `page.cards` | `getFeed` -> D1 `posts` pool query, scored, quota-admitted | Yes | FLOWING |
| `finder/index.astro` preview | `cards` | `getPreview` -> D1 `posts` (handle, hour only) | Yes | FLOWING |
| `admin/reports.astro` | `reports` | `listReports(env.DB, tab, now)` | Yes | FLOWING |
| `finder/requests.astro` | inbox | `getInbox` / `contactsFor` over `connections` + `connection_contacts` snapshots | Yes | FLOWING |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Full unit/integration suite | `npx vitest run` (once, HEAD 82dc554) | 29 files, 467 tests passed | PASS |
| Brand rule | `bash scripts/check-brand.sh` | `BRAND OK (361 source, 238 built)` | PASS |
| Predeploy guard fails as designed | `bash scripts/check-predeploy.sh` | exits non-zero: `{GOVERNING_LAW}`, draft-for-counsel note, Turnstile test key, MAIL_PRIMARY/MAIL_FALLBACK stub | PASS (expected, owner stops) |
| Skipped/disabled tests | grep `it.skip|xit|it.todo|.only(` in `test`, `scripts/e2e` | none | PASS |
| Debt markers | grep `TBD|FIXME|XXX` in `src test scripts` | none | PASS |

Not run by instruction: `scripts/smoke.sh`, finder e2e, glass suite, servers. Their green status is the orchestrator's report on HEAD 82dc554 and the recorded runs in 02-QUAL02-REVIEW section 1 and 02-15-SUMMARY.

### Probe Execution

No `scripts/*/tests/probe-*.sh` conventional probes are declared by the plans for this phase. The two phase-owned probe scripts (`check-brand-probe.sh`, `check-predeploy-probe.sh`) were not separately run; their subject gates (`check-brand.sh`, `check-predeploy.sh`) were run above.

### Requirements Coverage

All IDs in the 22 PLAN frontmatters are present in REQUIREMENTS.md and map to Phase 2. No orphaned IDs (REQUIREMENTS traceability maps the same set to Phase 2). FIND-04 appears in no plan, consistent with its 1B deferral.

| Requirement | Source Plans | Status | Evidence |
|-------------|--------------|--------|----------|
| BRAND-01 (finder surfaces) | 02-04, 14, 15, 17 | SATISFIED | `check-brand.sh` OK; no Spotify API/embed. Trademark clearance is an owner stop. |
| FIND-01 | 02-01,02,03,04,05,09,21 | SATISFIED | OTP sign-in, one post per user/season, GeoNames cities seed (34,267 rows), free-text fallback |
| FIND-02 | 02-07,10,14,22 | SATISFIED | Concealed 3-card preview; server-side gate (truths 2) |
| FIND-03 | 02-07,10,19,22 | SATISFIED | Directional scoring, tiers, mutual-only, evidence-only cards (`score.ts`, `disclose.ts`) |
| FIND-04 | none (1B) | DEFERRED | Slice 1B by design |
| FIND-05 | 02-08,13 | SATISFIED | Request + note, accept/decline, snapshot reveal (truth 1) |
| FIND-06 | 02-08,11,13 | SATISFIED for 1A | On-site pending badge, request mail batched to 1/recipient/hour (`requestKey`); daily digest is 1B |
| SAFE-01 | 02-01,02,08,12,13,18,20 | SATISFIED | 18+ server-stamped, decline/block/report, repeat-after-decline blocked |
| SAFE-02 | 02-12,14,20 | SATISFIED (code); named moderators and 24 h commitment are owner stops | Moderator page, audit rows, Discord and mail with no PII |
| ABUSE-01 | 02-02,03,04,05,07,10,14,16 | SATISFIED (code); per-IP WAF rules are an owner stop | Truth 4 |
| DATA-01 | 02-04,06,07,11,16,18 | SATISFIED (code); privacy text mismatches pending counsel | Truth 5; `BACKUP_DAYS = 30`; `test/legal.test.ts` |
| OPS-01 | 02-02,11,16,17 | SATISFIED (code and cost model in README); budget alarms and real mail sender are owner stops | Mail failover (`mail.ts`), outbox cron, README cost model (low/base/spike) |
| LEGAL-01 (finder) | 02-06,11 | PARTIAL: drafts and rights flow built, not live; needs counsel | See human verification item 2 |
| QUAL-01 | 02-03,09,10,13,14,15,17,21,22 | SATISFIED; WebKit check pending | axe 0 serious/critical and glass/stripe gates reported green; owner approved the rendered finder 2026-12-07 |
| QUAL-02 | 02-01,15 | SATISFIED | `02-QUAL02-REVIEW.md` complete with owner stops listed |

### Anti-Patterns Found

None blocking. No debt markers, no disabled tests, no inline `TODO/HACK/PLACEHOLDER` in `src`/`test`. `shortcut:` comments exist with stated limits (inbox capped at 200 rows in `getInbox`; unbounded deletes in `purgeEphemera`); both are documented, acceptable at 1A volume. `{CONTROLLER}` and `{GOVERNING_LAW}` placeholders are intentional and guarded by `check-predeploy.sh`.

Info-level observations (recorded in 02-QUAL02-REVIEW, not blockers): outbox rows that exhaust retries are never purged; a sign-in code issued before a ban stays until expiry; free-text city matching is NFKD plus lowercase only.

### Human Verification Required

#### 1. iPhone / WebKit device check

**Test:** On a real iPhone, open `/finder`, sign in with an emailed code (check iOS autofill), use the city typeahead, open the report, block and request dialogs and try to scroll behind them.
**Expected:** Datalist suggestions work, dialogs behave modally with no page scroll chaining, layout matches the approved render.
**Why human:** No WebKit in the sandbox; all prior rendering evidence is Chromium. Owner has not reported the check.

#### 2. Counsel review of privacy and terms text (LEGAL-01 / DATA-01)

**Test:** Counsel and owner settle 02-QUAL02-REVIEW section 6 items 1-6 (change the text or the behaviour), fill `{CONTROLLER}` and `{GOVERNING_LAW}`, decide Art 27 representatives, sign DPAs, set `legal.reviewed`, re-pin `LEGAL_SHA256`.
**Expected:** The published text matches the shipped retention and hashing behaviour.
**Why human:** Legal wording and sign-off. Until then the text is inaccurate in known ways (keyed hash retained in `reports` and `moderation_audit`; "60 days after you publish" versus create + 60 days), which is why predeploy blocks release.

#### 3. Owner product decisions

**Test:** Approve the "Usually listens" label set and the D-14 amendment.
**Expected:** Decision recorded; `finder-copy.test.ts` matches.
**Why human:** Product wording.

#### 4. Owner deploy stops (informational, not gaps)

Mail provider and credentials, production Turnstile keys, wrangler login/D1/migrations/city seed, secrets, Workers Paid, per-IP WAF rules, budget alerts, named moderators and Cloudflare Access on `/admin/*`, trademark/domain/entity/art licences. `check-predeploy.sh` must exit 0 afterwards.

### Gaps Summary

No code gaps against the slice 1A goal. Every roadmap success criterion is backed by implementation read in this pass, wired end to end, and exercised by passing tests (467/467 re-run here). The phase is not `passed` only because three things need a human: the unreported iPhone/WebKit check, counsel's reconciliation of known privacy-text inaccuracies (LEGAL-01 is not live until then), and owner wording decisions. The owner deploy stops are required before launch but are outside what this phase's code can deliver.

---

_Verified: 2026-12-07T14:45:00Z_
_Verifier: Claude (gsd-verifier)_
