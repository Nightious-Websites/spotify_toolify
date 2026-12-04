---
phase: "1"
slug: "toolify-landing-and-waitlist"
# status lifecycle: draft (seeded by plan-phase) → validated (set by validate-phase §6)
# audit-milestone §5.5 distinguishes NOT-VALIDATED (draft) from PARTIAL (validated + nyquist_compliant: false) (#2117)
status: validated
nyquist_compliant: true
wave_0_complete: true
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

Task IDs are `{phase}-{plan}-{task}`. Commands are the plans' `<verify>` commands. Threat refs point at each plan's `<threat_model>`.

| Task ID | Plan | Wave | Requirement | Threat Ref | Secure Behavior | Test Type | Automated Command | File Exists | Status |
|---------|------|------|-------------|------------|-----------------|-----------|-------------------|-------------|--------|
| 01-01-01 | 01 | 1 | BRAND-01 | T-01-SC, T-01-06 | Exact pins with registry provenance; `.dev.vars` and build output ignored; names free of the mark | static | provenance one-liner, PIN check, `npm run typegen` (see 01-01-PLAN Task 1) | ✅ | ✅ green |
| 01-01-02 | 01 | 1 | HOME-01, LEGAL-01 | T-01-01 to T-01-05, T-01-07, T-01-08 | Signup stored once, normalised, consent proof written by the server; missing token gives 403; no Set-Cookie | smoke (wrangler dev + local D1) | `bash scripts/smoke.sh`; `npm run check` | ✅ | ✅ green |
| 01-02-01 | 02 | 2 | HOME-01, LEGAL-01 | T-01-09, T-01-10 | Removal hard-deletes; existing and missing addresses get byte-identical responses; limiter and Turnstile run first | integration (D1) | `npx vitest run test/remove.test.ts` | ✅ | ✅ green |
| 01-02-02 | 02 | 2 | HOME-01 | T-01-01, T-01-03, T-01-04, T-01-08 | Turnstile fails closed (empty, fail secret, success false, non-2xx, throw, hostname); consent required; malformed body gives JSON 400; duplicate and racing signups keep the first row; 429 after 10 per 60 s (signup and removal) | unit + integration + smoke | `npx vitest run` (test/turnstile.test.ts, test/waitlist.test.ts, test/remove.test.ts); `bash scripts/smoke.sh` | ✅ | ✅ green |
| 01-03-01 | 03 | 2 | BRAND-01 | T-01-13 | Self-hosted fonts, no font CDN; non-affiliation footer in the shared layout | build + grep | SHELL OK command (01-03-PLAN Task 1); `bash scripts/smoke.sh` | ✅ | ✅ green |
| 01-03-02 | 03 | 2 | HOME-01 | T-01-14 | Page explains the finder: one h1, three steps, example card, privacy list; no img; OG 1200x630 | build + python | HOME OK command (01-03-PLAN Task 2); `bash scripts/smoke.sh` | ✅ | ✅ green |
| 01-04-01 | 04 | 3 | HOME-01, LEGAL-01 | T-01-15 | Only email and consent collected; box unticked; address never reflected; Turnstile once per form page | build + python + browser | FORM OK command (01-04-PLAN Task 1); `bash scripts/smoke.sh` | ✅ | ✅ green |
| 01-04-02 | 04 | 3 | HOME-01, LEGAL-01, BRAND-01 | T-01-16 to T-01-18 | /remove noindex; CSP limits scripts and frames to self and Turnstile; frame-ancestors none | build + grep + browser | REMOVE PAGE OK command (01-04-PLAN Task 2); `bash scripts/smoke.sh` | ✅ | ✅ green |
| 01-05-01 | 05 | 3 | LEGAL-01 | T-01-19 | Privacy notice and terms built; draft note on every section while `legal.reviewed` is false; version line shown | build + python | LEGAL OK command (01-05-PLAN Task 1) | ✅ | ✅ green |
| 01-05-02 | 05 | 3 | BRAND-01 | T-01-20 | No mark or prefix-led identifier in source or dist/client; mutation probe caught; empty scan set fails | static | `bash scripts/check-brand.sh` + probe (01-05-PLAN Task 2); NOTFOUND OK command | ✅ | ✅ green |
| 01-06-01 | 06 | 4 | HOME-01, BRAND-01, LEGAL-01 | T-01-21 | Legal pages 200 before first signup; footer order on five pages; no Set-Cookie; security headers; API no-store; brand guard on built output | full suite | `npm run check && npx vitest run && bash scripts/check-brand.sh && bash scripts/smoke.sh` | ✅ | ✅ green |
| 01-06-02 | 06 | 4 | HOME-01, BRAND-01 | — | Impeccable audit and shots of five pages at 320 and 1280 | manual-assisted | SHOTS OK command (01-06-PLAN Task 2) | ✅ | ✅ green (manual-assisted) |
| 01-06-03 | 06 | 4 | HOME-01, BRAND-01, LEGAL-01 | — | Owner visual sign-off (checkpoint) | manual | — (checkpoint:human-verify) | n/a | manual-only (owner sign-off) |

*Status: ⬜ pending · ✅ green · ❌ red · ⚠️ flaky*

---

## Wave 0 Requirements

- [x] `vitest.config.ts`, `test/apply-migrations.ts`, `test/env.d.ts` (Plan 01-02 Task 1); tsconfig `types` (Plan 01-01 Task 1)
- [x] `test/{waitlist,remove,turnstile}.test.ts` (Plan 01-02; rate-limit cases live in waitlist and remove tests, the real binding is proven in smoke)
- [x] `scripts/smoke.sh` (Plan 01-01 Task 2), `scripts/check-brand.sh` (Plan 01-05 Task 2)
- [x] `package.json` scripts: `typegen`, `check`, `test`, `build`, `db:local`, `preview`, `smoke` (Plan 01-01 Task 1)
- [x] Framework install (versions per `01-RESEARCH.md` Installation block, provenance-checked in Plan 01-01 Task 1)

---

## Manual-Only Verifications

| Behavior | Requirement | Why Manual | Test Instructions |
|----------|-------------|------------|-------------------|
| 320px / 1280px layout, 400% zoom, focus ring, Turnstile widget slot | UI-SPEC | Visual judgement | Orca browser screenshots + `impeccable shot <page>` for `/`, `/remove`, `/privacy`, `/terms`, 404; owner review at phase end |
| Turnstile explicit-render callbacks (`expired-callback`, `timeout-callback`) in a real browser | HOME-01 | Needs a browser with the widget loaded | Load `/` in Orca browser with test sitekey, submit, confirm widget resets |

---

## Validation Sign-Off

- [x] All tasks have `<automated>` verify or Wave 0 dependencies
- [x] Sampling continuity: no 3 consecutive tasks without automated verify
- [x] Wave 0 covers all MISSING references
- [x] No watch-mode flags
- [x] Feedback latency < 60s
- [x] `nyquist_compliant: true` set in frontmatter

**Approval:** validated 2026-12-04 (npm run check, vitest 49 pass, check-brand, smoke incl. brand mutation probe all green)
