---
phase: "2"
slug: "free-audio-twin-finder"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
status: validated
nyquist_compliant: true
wave_0_complete: true
created: "2026-12-06"
---

# Phase 2: Validation Strategy

> This is the per-phase validation contract for feedback sampling during execution. The source is `02-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.2 + `@cloudflare/vitest-plugin` 1.10.3 (workerd, local D1, miniflare ratelimits) |
| **Config file** | `vitest.config.ts`. Wave 0 adds the `ratelimits` namespaces, `testTimeout` and the optional `nodejs_compat`. |
| **Quick run command** | `npx vitest run test/<file>.test.ts` |
| **Full suite command** | `npm test && npm run check && bash scripts/smoke.sh` |
| **Rendered gates** | `node scripts/finder-e2e.cjs` (new: real OTP via the mail stub, plus axe), `bash scripts/glass-suite.sh` (extended with finder routes), `bash scripts/check-brand.sh`, `python3 -I scripts/copy-freeze.py --check --baseline <new baseline>`, `node scripts/layout-stripes.cjs` |
| **Estimated runtime** | Quick runs take about 5 s per file. The full suite plus smoke takes about 120 s. |

---

## Sampling Rate

- **After every task commit:** run the relevant `npx vitest run test/<file>.test.ts`. Add `bash scripts/check-brand.sh` when migrations or copy changed.
- **After every plan wave:** `npm test`, `npm run check`, `bash scripts/smoke.sh`.
- **Before `/gsd-verify-work`:** the full suite, the rendered gates and `finder-e2e.cjs` must be green, then the owner's `impeccable shot` review.
- **Max feedback latency:** 120 seconds.

---

## Per-Requirement Verification Map

The planner binds each row to task IDs (`02-PP-TT`) in its plans.

| Req / Decision | Secure behaviour | Test type | Automated command | File exists | Status |
|---|---|---|---|---|---|
| D-01 / FIND-01 | OTP flow, `__Secure-toolify.session_token` cookie, attempt cap, schema parity | vitest workerd | `npx vitest run test/auth.test.ts` | ✅ | ✅ green |
| D-02 / SAFE-01 | The wrapper allowlist, fail-closed Turnstile, 18+ required on send and verify, and a server-set timestamp | vitest | `npx vitest run test/auth-gate.test.ts test/auth.test.ts test/turnstile.test.ts` | ✅ | ✅ green |
| D-03 / OPS-01 | `sendMail` failover matrix (429, 5xx, timeout, quota code; a 4xx does not fail over), the stub, and the OTP log line | vitest | `npx vitest run test/mail.test.ts` | ✅ | ✅ green |
| D-04 / SAFE-01 | Every DAL export excludes expired, unpublished, hidden, banned and blocked posts (blocks in both directions). No `FROM posts` outside the DAL. | vitest + source scan | `npx vitest run test/dal.test.ts test/feed.test.ts` (the source scan is `DAL boundary (D-04)` in `dal.test.ts`, added by this audit) | ✅ | ✅ green |
| D-04 / FIND-05 | A concurrent accept/decline has exactly one winner. A repeat request after decline is blocked. Contact snapshots are taken. A block removes details. | vitest | `npx vitest run test/connections.test.ts test/safety.test.ts` | ✅ | ✅ green |
| D-05 / BRAND-01 | Typed clue columns, `UNIQUE(user_id, season)`, and no brand mark in migrations or identifiers | gate | `bash scripts/check-brand.sh` | ✅ | ✅ green |
| D-06 / DATA-01 | Expiry at read time. The cron hard-deletes at expiry plus 30 days and purges tombstones at 30 days. | vitest scheduled | `npx vitest run test/cron.test.ts test/dal.test.ts` | ✅ | ✅ green |
| D-07 / DATA-01 | REQUIREMENTS and the privacy text state 30-day backups | vitest text | `npx vitest run test/legal.test.ts` | ✅ | ✅ green |
| D-08 / FIND-03 | Directional scoring: within 60 km agrees, 61 km doesn't; free text matches exactly only; one-way vs mutual; tier order | vitest pure | `npx vitest run test/score.test.ts` | ✅ | ✅ green |
| D-09 / FIND-02, FIND-03 | Conflicting values are absent from view models and rendered HTML/JSON. The preview has exactly 3 concealed cards. | vitest + smoke + e2e | `npx vitest run test/disclose.test.ts test/feed.test.ts && bash scripts/smoke.sh` (sentinel scenario) `&& node scripts/finder-e2e.cjs --only signin,preview` | ✅ | ✅ green |
| D-10 / ABUSE-01 | Binding bursts, 300 cards a day, 60 filters an hour, flags on repeat offenders, cursor tamper rejected, no totals | vitest | `npx vitest run test/limits.test.ts test/quota.test.ts test/cursor.test.ts test/feed.test.ts test/post.test.ts` | ✅ | ✅ green |
| D-11 / FIND-01 | Cities prefix query returns at most 8 and is accent-insensitive. The seed has at least 30,000 rows. Attribution is present. | vitest + script | `npx vitest run test/cities.test.ts && python3 -I scripts/seed-cities.py --check` (34,267 rows) | ✅ | ✅ green |
| D-12 | SSR headers equal `public/_headers`. `run_worker_first` covers `/finder`, `/finder/*` and `/admin/*`. `noindex` on gated routes. | smoke | `bash scripts/smoke.sh` | ✅ | ✅ green (02-15 close) |
| D-13 / QUAL-01 | No `data-form`, no inline style or script, copy only from `site.ts`, glass and stripe rules | gates + vitest | `bash scripts/check-glass-css.sh && bash scripts/smoke.sh && node scripts/layout-stripes.cjs --self-check && npx vitest run test/finder-copy.test.ts test/copy-frozen.test.ts` | ✅ | ✅ green |
| FIND-06 (1A) | At most 1 request email per recipient per hour, the pending badge count, and self-serve delete leaving only the tombstone | vitest | `npx vitest run test/outbox.test.ts test/account.test.ts test/connections.test.ts` | ✅ | ✅ green |
| D-15 / LEGAL-01 | Consent version bumped. Copy-freeze re-baselined. Predeploy still fails on placeholders. | gates + vitest | `npx vitest run test/waitlist.test.ts test/copy-frozen.test.ts`; `python3 -I scripts/copy-freeze.py --check --baseline .planning/phases/02-free-audio-twin-finder/02-copy-baseline.json`; `bash scripts/check-predeploy.sh` (must exit non-zero: exits 1) | ✅ | ✅ green |
| D-16 / SAFE-02 | `/admin/reports` returns 404 to non-moderators. Actions write audit rows. Discord and email payloads carry only an id and a reason code. | vitest | `npx vitest run test/admin.test.ts test/safety.test.ts test/mail.test.ts` | ✅ | ✅ green |
| QUAL-01 / QUAL-02 | axe finds 0 serious or critical issues in every state. Keyboard flows, reduced motion and rendered contrast pass. | Playwright + axe | `node scripts/finder-e2e.cjs` (flows in `scripts/e2e/*.cjs`, `a11y.cjs` sweep) `&& bash scripts/glass-suite.sh --wave B` | ✅ | ✅ green (02-15 close) |

Rows marked "02-15 close" need a local server, so this audit did not re-run them. Their last full green run is recorded in `02-QUAL02-REVIEW.md` section 1 and `02-15-SUMMARY.md`. The audit re-ran every vitest row and the static gates (brand, seed-cities `--check`, copy-freeze, predeploy, stripes `--self-check`).

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `vitest.config.ts`: `ratelimits` namespaces and `testTimeout`
- [x] `test/helpers/seed.ts` (users, posts and cities fixtures, plus truncation) and the `test/env.d.ts` bindings
- [x] Test files (all present under these names; coverage also lands in `feed`, `post`, `safety`, `turnstile`, `finder-copy`, `copy-frozen` and `waitlist` tests):
  - `test/auth.test.ts`
  - `test/auth-gate.test.ts`
  - `test/mail.test.ts`
  - `test/dal.test.ts`
  - `test/score.test.ts`
  - `test/disclose.test.ts`
  - `test/limits.test.ts`
  - `test/quota.test.ts`
  - `test/cursor.test.ts`
  - `test/cities.test.ts`
  - `test/connections.test.ts`
  - `test/cron.test.ts`
  - `test/outbox.test.ts`
  - `test/account.test.ts`
  - `test/admin.test.ts`
  - `test/legal.test.ts`
- [x] `scripts/seed-cities.py` and `scripts/finder-e2e.cjs`
- [x] Extend `smoke.sh`, `check-glass-css.sh` and `layout-stripes.cjs` routes, and add `.dev.vars.example`
- [x] No framework install is needed. `axe-core` 4.14.1 is an optional dev dependency.

---

## Manual-Only Verifications

| Behaviour | Requirement | Why manual | Test instructions |
|---|---|---|---|
| iOS Safari 17/18 and in-app WebViews (`<datalist>`, `showModal()`, `:has()`, OTP autofill) | QUAL-01 | No WebKit device in the sandbox | The owner opens each finder route on an iPhone over the LAN |
| Rendered finder look and feel | QUAL-01 | The owner's design approval | The owner reviews the `impeccable shot` set at the end of the phase |
| Real mail delivery, production Turnstile, D1, WAF and Access | OPS-01, ABUSE-01, SAFE-02 | Needs credentials (D-17 owner stops) | At deploy, after the owner provides the credentials |

---

## Validation Sign-Off

- [x] All tasks have an `<automated>` verify or a Wave 0 dependency
- [x] Sampling continuity: no 3 consecutive tasks without an automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 120 s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-07 (gsd-validate-phase)

## Validation Audit 2026-12-07

| Metric | Count |
|---|---|
| Gaps found | 1 |
| Resolved | 1 |
| Escalated | 0 |
