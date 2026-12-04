---
phase: 01-toolify-landing-and-waitlist
plan: 01
subsystem: infra
tags: [astro, cloudflare-workers, d1, turnstile, tracer]

requires: []
provides:
  - Exact-pinned Astro 7 + Workers toolchain with provenance-checked installs
  - D1 waitlist table (STRICT) and local schema push
  - src/config/site.ts single config module (brand, routes, legal, copy)
  - verifyTurnstile (fail closed, hostname allowlist) reusable by Phase 2
  - handleForm / joinWaitlist shared signup pipeline over injected deps
  - POST /api/waitlist and a prerendered home page with a working signup form
  - scripts/smoke.sh end-to-end smoke under wrangler dev
affects: [01-02, 01-03, 01-04, 01-05, 01-06, phase-02]

actuals:
  tokens: 6900
  tasks: 2
  commits: 2
plan_head_before: defd9292b41785019d11a179a5a9168b3b146a9d
plan_head_after: 6bd6478f246497a5dc56e5556fb11f060446d562

tech-stack:
  added: [astro 7.4.14, "@astrojs/cloudflare 14.4.10", wrangler 4.171.0, vitest 5.1.2, "@cloudflare/vitest-plugin 1.10.3", typescript 6.0.3, "@astrojs/check 0.9.12", fontsource unbounded and figtree 5.3.0]
  patterns:
    - Static-by-default Astro with per-endpoint prerender = false
    - Bindings via cloudflare:workers env, typed by wrangler types
    - Thin endpoint over a pure lib taking injected deps (db, limiter, secret, hostnames)
    - Turnstile fails closed; consent proof written by the server only

key-files:
  created:
    - package.json
    - package-lock.json
    - astro.config.mjs
    - wrangler.jsonc
    - tsconfig.json
    - .dev.vars.example
    - migrations/0001_waitlist.sql
    - src/config/site.ts
    - src/lib/turnstile.ts
    - src/lib/waitlist.ts
    - src/pages/api/waitlist.ts
    - src/pages/index.astro
    - scripts/smoke.sh
  modified:
    - .gitignore (Toolify block only, staged via blob)

key-decisions:
  - "Package legitimacy handled by exact pins plus registry provenance command (repository.url, sha512 integrity, no postinstall) instead of a blocking checkpoint, per yolo mode and the plan"
  - "Shared pipeline exported as handleForm(request, deps, { prefix, requireConsent, run }) so the Plan 02 removal handler reuses steps a to f unchanged"
  - "Turnstile api.js loaded with &onload=initTurnstile after the processed module script, so explicit render runs once the API is ready"
  - "Page copy reaches the script only as a JSON data block; success copy is a server-rendered template element"

requirements-completed: [HOME-01, BRAND-01, LEGAL-01]

duration: 15min
completed: 2026-12-04
status: complete
---

# Phase 1 Plan 01: Toolchain and Tracer Signup Summary

**One consent-stamped signup travels from the prerendered Toolify home page through a Worker endpoint with fail-closed Turnstile siteverify into local D1, on an exact-pinned, provenance-checked Astro 7 + Cloudflare toolchain.**

## Performance

- **Duration:** about 15 min
- **Tasks:** 2 (Task 1 auto, Task 2 tracer)
- **Files:** 14 (13 created, `.gitignore` hunk modified)

## Accomplishments

- Toolchain: 9 packages pinned exactly; `PROVENANCE OK` and `PIN OK` both passed; `package-lock.json` committed; workerd/esbuild install scripts left unapproved (build, dev and smoke all ran without them).
- Worker config: `toolify`, D1 `toolify-db` bound as `DB`, rate limiter `FORM_LIMITER` (10 per 60 s), Cloudflare public test Turnstile site key, `TURNSTILE_HOSTNAMES`. No KV, no email binding (`send_email` count 0).
- `POST /api/waitlist`: content-type check, rate limit, parse, email normalise, strict `consent === true`, Turnstile, then a single `INSERT ... ON CONFLICT(email) DO NOTHING`. New and duplicate signups return the identical `200 {"ok":true}`; the server writes `consent_at` and `legal.consentVersion`; nothing logs the address.
- Home page `/` prerenders into `dist/client` with the signup form, site key baked from env at build time, explicit-render Turnstile, own validation with the copy-contract messages, and a success state that replaces the form and takes focus.
- `src/config/site.ts` carries all UI-SPEC brand, route, legal and copy keys; the trademark appears only inside copy values.

## Verification evidence

- `bash scripts/smoke.sh` ended with `SMOKE OK` from a wiped `.wrangler/state` (twice, the second after the final page tweak): home page 200 with email input, Turnstile URL and site key; signup `" Smoke@Example.COM "` gives 200 `{"ok":true}`; repeat identical; exactly one row `smoke@example.com` with a consent_version; missing token gives 403 `{"ok":false,"code":"turnstile_failed"}`; no `Set-Cookie` on any response.
- `npm run check`: 0 errors, 0 warnings, 0 hints.
- Provenance output: `PROVENANCE OK` (all 9 packages: repository.url matched the expected org repo, sha512 integrity, no postinstall). Pin check: `PIN OK`. Types: `TYPES OK`.
- Acceptance greps: `prerender = false` 1, `ON CONFLICT(email) DO NOTHING` 1, `legal.consentVersion` 1, `STRICT` 1, site key in `dist/client/index.html` 1, `cloudflare:workers` 1, `toolify` name 1, `toolify-db` 1, `inlineStylesheets` 1, `send_email` 0; ignore-check loop for `.dev.vars dist .wrangler node_modules .astro worker-configuration.d.ts` exited 0.
- [BLOCKING] local schema push: `npm run db:local` applied `0001_waitlist.sql`; `sqlite_master` lists `waitlist`.
- Orca browser check on `npm run preview -- --port <free port>`: filled `Orca.Test@Example.com`, ticked the box, submitted, the "You're on the list." heading appeared with the remove link; `SELECT count(*) FROM waitlist` returned 1 (`orca.test@example.com`). The preview server was stopped by saved PID.

## Task Commits

1. **Task 1: Toolchain** - `9e5f8fc` (chore)
2. **Task 2: Tracer signup** - `6bd6478` (feat)

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Turnstile "Cannot find Widget" console warning after success**
- **Found during:** Task 2 browser check
- **Issue:** after success the form (and widget slot) is removed, then `turnstile.reset(widgetId)` ran against a missing widget.
- **Fix:** reset only while the form is still present; otherwise call `turnstile.remove(widgetId)`.
- **Files modified:** src/pages/index.astro
- **Commit:** 6bd6478 (fix landed before the task commit)

**2. [Rule 3 - Blocking] `astro check` type error on `HTMLElement.append`**
- **Found during:** Task 2 `npm run check`
- **Issue:** the generated Workers typings shadow `HTMLElement.append`.
- **Fix:** cast the status container to `ParentNode` with a one-line comment.
- **Files modified:** src/pages/index.astro
- **Commit:** 6bd6478

**3. [Process] Skipped optional skill/MCP lookups**
- The `cloudflare:*` skill loads and Repowise `get_change_risk` before each commit were not run; the repo had no prior app code and every pattern came from the verified RESEARCH. `orca-cli` was loaded for the browser check; modern-web-guidance guides (`forms`, `autofill-sign-up-form`, `checkbox`) were retrieved and applied.

**Total deviations:** 2 auto-fixed (1 bug, 1 blocker), 1 process note. **Impact:** none on scope or behaviour.

## Issues Encountered

None blocking.

## Notes for the orchestrator and later plans

- `.gitignore` carries uncommitted user edits (the impeccable block and `.mcp.json`) next to this plan's hunk. Only the Toolify block was committed, by writing a blob built from `HEAD:.gitignore` plus the block into the index. The working copy still holds the user's edits plus the same block, so a later `git diff .gitignore` shows the user's lines only as unstaged additions.
- The home page markup is the tracer form; Plan 03 restyles it and Plan 04 swaps in the full SignupForm component. Inline `<style>` is Astro-scoped and ships as a file (`inlineStylesheets: never`).
- `handleForm` in `src/lib/waitlist.ts` is the reuse point for the removal endpoint (Plan 02): pass `prefix: 'remove'`, `requireConsent: false` and a `DELETE` step.
- Deploy-time owner swaps (not done here): real Turnstile site key and secret, real D1 `database_id`, `{CONTROLLER}`.

## Known Stubs

None. `legal.controller` is the intentional `{CONTROLLER}` placeholder (D-07) resolved by the owner before deploy; `routes.finder` targets a Phase 2 route.

## Threat Flags

None beyond the plan's threat model.

## Self-Check: PASSED

All 13 created files exist on disk; commits `9e5f8fc` and `6bd6478` are ancestors of HEAD; smoke, check, provenance and pin commands passed.
