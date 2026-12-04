---
phase: 01-toolify-landing-and-waitlist
verified: 2026-12-04T17:50:00Z
status: passed
score: 12/12 must-haves verified
covered_files:
  - ".dev.vars.example"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-01-PLAN.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-01-SUMMARY.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-02-PLAN.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-02-SUMMARY.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-03-PLAN.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-03-SUMMARY.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-04-PLAN.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-04-SUMMARY.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-05-PLAN.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-05-SUMMARY.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-06-PLAN.md"
  - ".planning/phases/01-toolify-landing-and-waitlist/01-06-SUMMARY.md"
  - "README.md"
  - "astro.config.mjs"
  - "migrations/0001_waitlist.sql"
  - "package-lock.json"
  - "package.json"
  - "public/_headers"
  - "public/og.png"
  - "scripts/check-brand-probe.sh"
  - "scripts/check-brand.sh"
  - "scripts/og-image.html"
  - "scripts/smoke.sh"
  - "src/components/DraftNote.astro"
  - "src/components/FormStatus.astro"
  - "src/components/OrbArt.astro"
  - "src/components/RemoveForm.astro"
  - "src/components/SignupForm.astro"
  - "src/components/SiteFooter.astro"
  - "src/components/SiteHeader.astro"
  - "src/components/TurnstileField.astro"
  - "src/config/legal-text.ts"
  - "src/config/site.ts"
  - "src/layouts/Base.astro"
  - "src/layouts/LegalPage.astro"
  - "src/lib/turnstile.ts"
  - "src/lib/waitlist.ts"
  - "src/pages/404.astro"
  - "src/pages/api/remove.ts"
  - "src/pages/api/waitlist.ts"
  - "src/pages/index.astro"
  - "src/pages/privacy.astro"
  - "src/pages/remove.astro"
  - "src/pages/terms.astro"
  - "src/scripts/form.ts"
  - "src/styles/global.css"
  - "test/apply-migrations.ts"
  - "test/env.d.ts"
  - "test/remove.test.ts"
  - "test/turnstile.test.ts"
  - "test/waitlist.test.ts"
  - "tsconfig.json"
  - "vitest.config.ts"
  - "wrangler.jsonc"
covered_digest: "v4:sha256:6048ffecc4f67867ec5f48bf8bf090e53ac92535dbb8d2ece3511748dc60bb3a"
behavior_unverified: 0
overrides_applied: 0
deferred:
  - truth: "Hero CTA target /finder resolves to a real page"
    addressed_in: "Phase 2"
    evidence: "Phase 2 delivers the Audio Twin finder; D-06 holds Phase 1 deploy until the finder launches, so /finder renders the 404 page until then"
---

# Phase 1: Toolify Landing and Waitlist Verification Report

**Phase Goal:** Build the Toolify landing page explaining the Audio Twin finder, with one optional, unticked email opt-in for all future Toolify launches (single opt-in, stored in D1, no email sender). Its count is the Phase 4 demand signal.
**Verified:** 2026-12-04
**Status:** passed
**Re-verification:** No, initial verification

## Goal Achievement

### Full suite, run by the verifier

| Command | Result |
| --- | --- |
| `npm run check` | 31 files, 0 errors, 0 warnings, 0 hints |
| `npx vitest run` | 3 files, 68 tests passed |
| `bash scripts/check-brand.sh` | `BRAND OK (41 source, 23 built)` |
| `bash scripts/smoke.sh` | exit 0, `SMOKE OK` |
| `ss -ltnp \| grep workerd` after smoke | nothing listening (no leftover process, nothing killed) |

### Observable Truths

| # | Truth | Status | Evidence |
| --- | --- | --- | --- |
| 1 | The page explains the Audio Twin finder (SC1) | VERIFIED | `src/pages/index.astro` renders `copy.hero`, `how` (3 steps), `example`, `trust` from `src/config/site.ts`; smoke asserts one h1 and footer on `/`; page is prerendered into `dist/client/index.html` |
| 2 | A visitor can join the list under published legal terms (SC2a) | VERIFIED | `SignupForm.astro` (`data-endpoint="/api/waitlist"`, unticked required checkbox, email only) posts via `src/scripts/form.ts` to `joinWaitlist` in `src/lib/waitlist.ts`; row written with `ON CONFLICT(email) DO NOTHING`; consent link and `/privacy`, `/terms` in footer |
| 3 | A submission without a valid Turnstile token is rejected (SC2b) | VERIFIED | `verifyTurnstile` is fail-closed (missing, empty or over-long token, missing secret, non-2xx, `success !== true`, hostname outside allowlist, empty allowlist, timeout, network throw all return false); `handleForm` returns 403 `turnstile_failed` before any `opts.run`; `test/turnstile.test.ts` and `test/waitlist.test.ts` pass; smoke covers the always-fail secret and hostname mismatch |
| 4 | Legal pages are live before the first address is collected (SC3) | VERIFIED | `/privacy` and `/terms` are static assets with draft notes; `scripts/smoke.sh` asserts both answer 200 before its first submission; pages built into `dist/client`. Content gaps (`{CONTROLLER}`, counsel review) are owner deploy items, see below |
| 5 | No surface, identifier, cookie or sender uses the Spotify mark (SC4, BRAND-01) | VERIFIED | `check-brand.sh` green over 41 source and 23 built files (plus mutation probe in smoke); `package.json` and `wrangler.jsonc` name `toolify`, D1 `toolify-db`, binding `DB`; remaining "Spotify" strings in `src/config/site.ts` are descriptive copy values only ("Not affiliated with or endorsed by Spotify AB", "No Spotify login needed"); no cookie anywhere (smoke asserts no Set-Cookie on all pages and API responses) |
| 6 | Single opt-in stored in D1, server writes consent proof (D-02, D-04) | VERIFIED | `migrations/0001_waitlist.sql`: `waitlist(email PK lowercase CHECK, consent_at, consent_version) STRICT`; `waitlist.ts` binds `new Date().toISOString()` and `legal.consentVersion` itself, ignores body values; consent must be `=== true`; tests assert row contents and the consent text and version pair |
| 7 | No email sender in Phase 1 (D-03) | VERIFIED | No `send_email` or mail binding in `wrangler.jsonc`, no SMTP or mail client in `package.json` dependencies or `src/`; the only secret is `TURNSTILE_SECRET_KEY`; privacy text says nothing has been sent. Not enforced by a dedicated test (see prohibitions) |
| 8 | Self-serve removal hard-deletes with identical hit and miss response (D-05) | VERIFIED | `removeEmail` runs `DELETE ... WHERE email = ?1` through the same pipeline, result unread; `test/remove.test.ts` and smoke assert byte-identical status and body; `/remove` is noindex and linked from consent note, success body and footer |
| 9 | Abuse controls: rate limit, body cap, content-type, no enumeration | VERIFIED | `FORM_LIMITER` (10 per 60 s, IPv6 collapsed to /64) checked before parsing and siteverify; 4096-byte cap; exact `application/json`; smoke proves the 11th request gives 429; no endpoint reads rows |
| 10 | No Audio Twin clue data collected; only email and consent | VERIFIED | Only `name="email"` and `name="consent"` inputs exist across `SignupForm.astro` and `RemoveForm.astro`; payload is `{email, cf-turnstile-response, consent?}` (`form.ts`); smoke asserts the posted fields |
| 11 | Security headers and third-party limits | VERIFIED | `public/_headers` sets CSP (`script-src 'self' https://challenges.cloudflare.com`, `frame-src` Turnstile only, `frame-ancestors 'none'`), nosniff, Referrer-Policy, X-Frame-Options DENY; API responses carry `cache-control: no-store` and nosniff; smoke asserts these; Turnstile `api.js` appears on `/` and `/remove` only (grep of `dist/client`: 1, 1, 0 on `/privacy`); no Spotify-hosted resource anywhere |
| 12 | Landing shell, design and legal contract (UI-SPEC / D-07 / D-08) | VERIFIED | Single brand config `src/config/site.ts`; footer non-affiliation line first on all five pages (smoke asserts order); palette in `global.css` has no green; `public/og.png` is 1200x630 built from `scripts/og-image.html` with no `references/` content; `references/` and `.mcp.json` are not tracked (`git ls-files` clean); DraftNote shown while `legal.reviewed` is false; form-hide fix `[data-form-body][hidden]{display:none}` present in source and built CSS |

**Score:** 12/12 truths verified (0 present, behavior-unverified)

### Deferred Items

| # | Item | Addressed In | Evidence |
| --- | --- | --- | --- |
| 1 | Hero CTA `/finder` renders the 404 page | Phase 2 | Phase 2 builds the finder; D-06 holds the Phase 1 deploy until it launches |

### Required Artifacts

`verify.artifacts` for all six plans: every declared artifact passes (8/8, 6/6, 5/5, 5/5, 5/5, 1/1). No stubs. Level 4 data flow: the signup form's data goes UI to fetch to Worker to D1 `INSERT`; no hardcoded or static data source.

### Key Link Verification

`verify.key-links` reports 3 of 4 plans fully wired and two pattern misses that I checked by hand and judge to be tool-pattern artefacts, not broken links:

| From | To | Status | Details |
| --- | --- | --- | --- |
| `src/pages/index.astro` | `src/pages/api/waitlist.ts` | WIRED | Plan pattern expected the literal `/api/waitlist` in index.astro. The link goes via `<SignupForm />` (`index.astro:109`), whose form has `data-endpoint="/api/waitlist"`; smoke exercises it end to end |
| `src/pages/index.astro` | `src/config/site.ts` | WIRED | Pattern expected `copy.hero` etc. The page imports `copy` and destructures `const { updates, hero, how, example, trust } = copy` (`index.astro:5-7`) |
| all other links (waitlist to turnstile, to migration, to site config, remove handler, form.ts, legal pages, brand guard to dist) | | WIRED | Tool-verified |

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
| --- | --- | --- | --- |
| Signup, removal, Turnstile rejection, rate limit, duplicate, headers, five pages, brand guard against a real `wrangler dev` | `bash scripts/smoke.sh` | `SMOKE OK` | PASS |
| API pipeline edge cases against local D1 in workerd | `npx vitest run` | 68 passed | PASS |
| Brand guard | `bash scripts/check-brand.sh` | `BRAND OK (41 source, 23 built)` | PASS |

### Probe Execution

No `probe-*.sh` files declared or present. `scripts/check-brand-probe.sh` is a mutation probe run inside smoke (passed within `SMOKE OK`).

### Requirements Coverage

| Requirement | Source Plans | Description | Status | Evidence |
| --- | --- | --- | --- | --- |
| HOME-01 | 01-01, 01-02, 01-03, 01-04, 01-06 | Landing page, one optional unticked single opt-in in D1, no email sent, self-serve removal, no clue data, legal pages live before collection | SATISFIED | Truths 1-4, 6-8, 10. Marked `[x]` in REQUIREMENTS.md |
| BRAND-01 | 01-01, 01-03, 01-04, 01-05, 01-06 | Toolify name, no Spotify mark in any identifier, non-affiliation on every surface | SATISFIED (Phase 1 scope) | Truths 5, 11, 12. Remaining scope (finder surfaces, trademark search) belongs to Phases 2-4 per traceability; checkbox correctly stays open |
| LEGAL-01 | 01-01, 01-02, 01-04, 01-05, 01-06 | Privacy and terms live before data is collected | SATISFIED (waitlist scope) | Truth 4; `/privacy` and `/terms` drafted to exactly what Phase 1 collects, lawful basis Art 6(1)(a), processors named. Finder and partner scope continue in Phases 2-3; checkbox correctly stays open |

All three IDs declared in plan frontmatter are accounted for. No orphaned requirements: REQUIREMENTS.md maps no other ID to Phase 1.

### CONTEXT Decisions

D-01 (one unticked checkbox, all launches), D-02 (single opt-in, consent proof per row), D-03 (no sender), D-04 (one D1 table), D-05 (hit and miss identical), D-07 (draft legal pages, `{CONTROLLER}` placeholder, counsel-review notes) and D-08 (brand config in one module) are honored. D-06 (deploy held for Phase 2) is honored: nothing deployed, `/finder` is not live.

### Prohibitions

| Prohibition | Tier | Status |
| --- | --- | --- |
| No email sending or mail binding (D-03) | test | Satisfied by inspection (no mail binding, dependency or code path). No dedicated negative test enforces it. Flagged, not green by enforcement: a future change adding a sender would not fail the suite |
| Consent sentence changes must bump `legal.consentVersion` | test | Enforced by `test/waitlist.test.ts:199-202` literals |
| No clue data or extra fields | test | Enforced by smoke's posted-field assertion; confirmed in markup |
| No Spotify-hosted script, iframe, image, font or API | test | Enforced by CSP and smoke; `dist/client` references only Turnstile |
| Draft note while `legal.reviewed` is false | test | Enforced by smoke (`DRAFT` assertion) |
| No invented counts or testimonials; no green; no `references/` media; privacy text matches the build; no endorsement implied | judgment | Non-authoritative verifier judgment: satisfied on the evidence read (palette, og.png provenance, `git ls-files`, cookie claim matches no-cookie build, ME-01 retention fix committed). Owner already reviewed visuals at 01-06 |

### Anti-Patterns Found

No `TBD`, `FIXME` or `XXX` markers in phase files that lack a reference. No stub returns or console-only handlers in the signup path. `console.error` calls in `waitlist.ts` and `turnstile.ts` log reason codes only, never the address, token or secret.

### Code review, security and UI follow-ups

`01-SECURITY.md` verdict SECURED, 22/22 threats closed. `01-REVIEW.md`: HI-01, ME-01, ME-02, LO-01, LO-02, LO-04, LO-05, SEC-03 and UI-REVIEW-2/3 fixed and committed. Deferred with reasons recorded: LO-03 (email strictness, Phase 4), LO-06 and LO-07 (owner deploy items), IN-01..04, UI-REVIEW-4..9 (minor polish: empty Turnstile slot spacing, legal page left-weighting at 1280px, chip padding). None touches a must-have.

### Residual owner checks (non-gating)

Per the verification brief, these need a real browser and the owner checkpoint plus the execution-time Orca DOM walkthrough (01-04-SUMMARY) cover the behaviour; they do not set `human_needed`. The HI-01 hide fix landed after that walkthrough and is verified only by source and built CSS, so it is worth a glance.

1. **Live Turnstile widget (interactive challenge).** Test: with real site key on the deployed host, submit both forms. Expected: token issued, submit succeeds. Why human: tests use Cloudflare test keys and the interactive challenge was never clicked through.
2. **Rendered success state after HI-01.** Test: sign up in a browser. Expected: form body disappears, success panel shows, focus on the heading. Why human: no automated browser test of the rendered result post-fix.
3. **Focus ring paint and screen reader.** Test: tab through both forms; run NVDA or VoiceOver over the alert and success regions. Expected: 3px cyan ring on every control, errors and success announced. Why human: paint and announcement are not observable from code.
4. **JavaScript off.** Test: disable JS. Expected: `errors.noscript` message replaces each form. Why human: never seen in a browser.

### Owner deploy blockers (known, held by D-06, not verification gaps)

`{CONTROLLER}` and `{GOVERNING_LAW}` tokens and `legal.reviewed: false` (counsel review), real Turnstile site key and secret, real `database_id` and rate-limit namespace, trademark search, `toolify.services` ownership, legal entity, and the Phase 2 finder so `/finder` resolves. The footer currently shows `© 2026 {CONTROLLER}`.

### Gaps Summary

No gaps. The built Worker, D1 schema, Turnstile gate, removal path, legal pages and brand guard exist, are wired end to end and pass a full verifier-run suite. The phase goal is achieved for build scope; deploy stays held on the owner items above.

---

_Verified: 2026-12-04_
_Verifier: Claude (gsd-verifier)_
