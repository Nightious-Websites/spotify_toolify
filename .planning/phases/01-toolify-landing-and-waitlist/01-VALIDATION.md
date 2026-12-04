---
phase: "1"
slug: "toolify-landing-and-waitlist"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: draft
nyquist_compliant: false
wave_0_complete: false
created: "2026-12-04"
---

# Phase 1 — Validation Strategy

> Per-phase validation contract for feedback sampling during execution. Source: `01-RESEARCH.md` § Validation Architecture.

---

## Test Infrastructure

| Property | Value |
|----------|-------|
| **Framework** | vitest 5.1.2 + @cloudflare/vitest-plugin 1.10.3 (workerd, local D1) |
| **Config file** | `vitest.config.ts` (Wave 0 installs) |
| **Quick run command** | `npx vitest run` |
| **Full suite command** | `npm run check && npx vitest run && bash scripts/check-brand.sh && bash scripts/smoke.sh` |
| **Estimated runtime** | ~1 s quick; ~60 s full (build + `wrangler dev` smoke) |

---

## Sampling Rate

- **After every task commit:** Run `npx vitest run` and `npm run check`
- **After every plan wave:** Run the full suite command
- **Before `/gsd-verify-work`:** Full suite must be green, plus `impeccable shot` review
- **Max feedback latency:** 60 seconds

---

## Per-Task Verification Map

Requirement-level map (task IDs are filled in once plans exist).

| Requirement | Behavior | Threat Ref | Test Type | Automated Command | File Exists | Status |
|-------------|----------|------------|-----------|-------------------|-------------|--------|
| HOME-01 | Signup stores normalised email once; duplicate is a no-op with identical response | List enumeration | integration (D1) | `npx vitest run test/waitlist.test.ts` | ❌ W0 | ⬜ pending |
| HOME-01 | Consent unticked/missing → `consent_required`, nothing stored; row has `consent_at` + `consent_version` | — | integration | `npx vitest run test/waitlist.test.ts` | ❌ W0 | ⬜ pending |
| HOME-01 | Removal deletes row; existing vs missing address responses identical | List enumeration | integration | `npx vitest run test/remove.test.ts` | ❌ W0 | ⬜ pending |
| HOME-01 | Rate limit → 429 `rate_limited` | Scripted signups | unit | `npx vitest run test/ratelimit.test.ts` | ❌ W0 | ⬜ pending |
| HOME-01 | Page explains finder: one H1, 3 steps, example card; no clue-data inputs | — | smoke | `bash scripts/smoke.sh` | ❌ W0 | ⬜ pending |
| HOME-01 | Submission without valid Turnstile token rejected (empty, fail secret, `success:false`, siteverify error, hostname mismatch) | Scripted signups / token replay | unit + smoke | `npx vitest run test/turnstile.test.ts`; `bash scripts/smoke.sh` | ❌ W0 | ⬜ pending |
| HOME-01 | `/api/*` rejects non-JSON / malformed bodies with JSON 400, never HTML 500 | CSRF / input validation | integration | `npx vitest run test/waitlist.test.ts` | ❌ W0 | ⬜ pending |
| LEGAL-01 | `/privacy`, `/terms` built and 200 under `wrangler dev`; consent version stored | — | smoke + integration | `bash scripts/smoke.sh` | ❌ W0 | ⬜ pending |
| LEGAL-01 | Draft legal sections carry `DraftNote` while `legal.reviewed` is false | — | smoke | `bash scripts/smoke.sh` | ❌ W0 | ⬜ pending |
| BRAND-01 | No "spotify"/`spot*` identifier in tracked source/config outside allowlist | — | static | `bash scripts/check-brand.sh` | ❌ W0 | ⬜ pending |
| BRAND-01 | No `Set-Cookie` on any response; non-affiliation footer on all pages | — | smoke | `bash scripts/smoke.sh` | ❌ W0 | ⬜ pending |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [ ] `vitest.config.ts`, `test/apply-migrations.ts`, `test/env.d.ts`, tsconfig `types`
- [ ] `test/{waitlist,remove,turnstile,ratelimit}.test.ts`
- [ ] `scripts/smoke.sh`, `scripts/check-brand.sh`
- [ ] `package.json` scripts: `typegen`, `check`, `test`, `build`, `db:local`, `smoke`
- [ ] Framework install (versions per `01-RESEARCH.md` Installation block)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| 320px / 1280px layout, 400% zoom, focus ring, Turnstile widget slot | UI-SPEC | Visual judgement | Orca browser screenshots + `impeccable shot <page>` for `/`, `/remove`, `/privacy`, `/terms`, 404; owner review at phase end |
| Turnstile explicit-render callbacks (`expired-callback`, `timeout-callback`) in a real browser | HOME-01 | Needs a browser with the widget loaded | Load `/` in Orca browser with test sitekey, submit, confirm widget resets |

---

## Validation Sign-Off

- [ ] All tasks have `<automated>` verify or Wave 0 dependencies
- [ ] Sampling continuity: no 3 consecutive tasks without automated verify
- [ ] Wave 0 covers all MISSING references
- [ ] No watch-mode flags
- [ ] Feedback latency < 60s
- [ ] `nyquist_compliant: true` set in frontmatter

**Approval:** pending
