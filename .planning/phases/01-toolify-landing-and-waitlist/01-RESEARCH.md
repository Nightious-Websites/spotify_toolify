# Phase 1: Toolify Landing and Waitlist - Research

**Researched:** 2026-12-04
**Domain:** Astro 7 on Cloudflare Workers (static assets + on-demand API endpoints), D1, Turnstile, local-only verification
**Confidence:** HIGH (every stack-level claim was reproduced in a scratch project at `/tmp/probe/app`: build, `wrangler dev`, local D1, Turnstile siteverify, vitest). Doc-only items are tagged.

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
- **D-01:** One email field with one optional, unticked checkbox covering all future Toolify launches (new tools; the finder ships with the site, so no separate finder waitlist). Wording descriptive only, e.g. "Email me when Toolify launches new tools." Supersedes the two-purpose form in HOME-01/01-NOTES.
- **D-02:** Single opt-in. No confirmation email; an address is stored once the box is ticked and Turnstile passes server-side. Supersedes "double opt-in / only confirmed emails stored". Record consent proof per row: timestamp and consent-text version. — **Reversibility:** costly — addresses collected without confirmation can't become "confirmed" later; they'd need a re-permission mail at first send.
- **D-03:** No email sender in Phase 1. Nothing is ever emailed from this phase.
- **D-04:** Cloudflare D1, one table: email (unique, normalised lowercase/trim), consent_at, consent_version. Duplicate signups are a no-op. The row count is the Phase 4 demand signal. — **Reversibility:** reversible.
- **D-05:** Self-serve removal form (email + Turnstile) that hard-deletes the row. Same response whether or not the address existed (no list enumeration). User accepted that anyone can remove any address.
- **D-06:** Phase 1 stays its own build phase; deploy is held and goes live with the Phase 2 finder launch. Launch-time copy presents the finder as live (UI phase decides the exact copy). Deploy blockers unchanged: TOOLIFY trademark search, toolify.services ownership, legal entity.
- **D-07:** Claude drafts a plain-language privacy notice and terms scoped to exactly what Phase 1 collects (email, consent record, Turnstile, Cloudflare hosting). Lawful basis Art 6(1)(a). Controller comes from a single config value (`{CONTROLLER}` placeholder until the entity is decided). Mark sections "needs counsel review". Pages live before the first address is collected.
- **D-08:** Keep Toolify / `toolify.services`; the finder is a product on it. Brand strings (name, domain, OG/meta) live in one config module.

### Claude's Discretion
- Page structure and copy (handed to `/gsd-ui-phase 1` + Impeccable; Refero for layout only, `references/` for look).
- Server-side validation, Turnstile siteverify, rate limiting, error states, consent_version format.

### Deferred Ideas (OUT OF SCOPE)
- Finder sign-in without email OTP (user: "no OTP") — contradicts FIND-01; decide in `/gsd-discuss-phase 2`.
- Unsubscribe links and any re-permission mail — with the first real launch email (whenever a sender exists).
- Counsel review of single opt-in for EU/DE recipients — with the legal entity decision.

Also fixed by the orchestrator for this run: no wrangler login, no deploy; Turnstile test keys only; local D1 only. UI-SPEC (`01-UI-SPEC.md`, approved) is a locked design contract: copy keys, 4 type sizes, spacing tokens, form behaviour, brand-config keys.
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| HOME-01 | Landing page explains the Audio Twin finder; one optional unticked opt-in; D1 storage; self-serve removal; no clue data; legal pages live before first address | Static prerendered pages as Workers assets; `POST /api/waitlist` + `POST /api/remove` on-demand endpoints; D1 migration `0001`; patterns and tests below |
| BRAND-01 | No "Spotify"/"Spot" in any name, domain, identifier, sender, cookie | Naming rules for `package.json`/`wrangler.jsonc`/D1/binding names; `scripts/check-brand.sh`; smoke asserts no `Set-Cookie`; probe paths contain "spotifyhub" only in untracked `dist/` and `.wrangler/` |
| LEGAL-01 (waitlist scope) | Privacy notice + terms live before any email is collected | Pages are prerendered static; build-output and `wrangler dev` smoke assert `/privacy` and `/terms` serve 200 before signup is exercised; server stores `consent_version` from config, never from the client |
</phase_requirements>

## Summary

The stack in CONTEXT is current and works together locally. Astro 7.4.14 + `@astrojs/cloudflare` 14.4.10 build to a Workers project with `output: "static"` (default) so the five pages are prerendered into `dist/client` and served as Workers static assets (no Worker invocation), while two `export const prerender = false` endpoints run in the Worker. `env` bindings come from `import { env } from "cloudflare:workers"`; `Astro.locals.runtime` is gone. `astro dev` runs on workerd and sees the same D1 local state as `wrangler dev` and `wrangler d1 migrations apply --local`. All of it ran in a scratch project without any login.

Testing: Cloudflare now recommends `@cloudflare/vitest-plugin` (successor to `@cloudflare/vitest-pool-workers`, which is capped at vitest ^4). With vitest 5.1.2 it runs tests inside workerd with a real local D1, applies the `migrations/` folder in a setup file, imports Astro endpoint modules directly, and lets `vi.spyOn(globalThis, "fetch")` stub Turnstile siteverify. Smoke tests use bash + curl against `wrangler dev` after `astro build`, with the documented Turnstile test keys.

Two findings change how Turnstile must be coded. (1) The always-pass test secret returns hostname `example.com` and no `action`, and (empirically) accepts any non-empty token, so "invalid token rejected" must be proven with the always-fail secret, an empty token and stubbed failure paths, and the hostname allowlist must be driven by an env var (`example.com` locally, `toolify.services` in `wrangler.jsonc`). (2) `.dev.vars` overrides `wrangler.jsonc` `vars` locally, which gives a clean prod-shaped default with a local test override, with no fail-open path.

**Primary recommendation:** Astro 7 static-by-default + adapter, `wrangler.jsonc` with `DB` (D1) and `FORM_LIMITER` (rate limit) bindings, plain-SQL migrations in `migrations/`, thin `src/pages/api/*.ts` endpoints over pure `src/lib/*` functions, vitest 5 + `@cloudflare/vitest-plugin` for unit/integration, and `scripts/smoke.sh` driving `wrangler dev`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Landing, legal, 404, remove pages | CDN / Static (Workers static assets, prerendered) | — | No per-request data; zero Worker invocations; best CWV |
| Brand/copy/legal config | Build time (TS modules) | — | Interpolated into prerendered HTML; missing key fails the build (UI-SPEC E9) |
| Turnstile widget render + token capture | Browser / Client | CDN (Cloudflare script) | Explicit render of the managed widget on `/` and `/remove` only |
| Form validation UX, status/focus handling | Browser / Client | — | Own validation (`novalidate`); server re-validates everything |
| Turnstile siteverify, email validation, consent check | API / Backend (Worker endpoint) | — | Authoritative; client is untrusted. Fail closed |
| Rate limiting (HTTP 429) | API / Backend (Workers Rate Limiting binding) | CDN/WAF rule at deploy | Binding is per-location, eventually consistent; good enough for abuse damping |
| Email storage, dedupe, delete | Database / Storage (D1) | API | `ON CONFLICT DO NOTHING`; hard `DELETE` |
| Security headers on pages | CDN / Static (`public/_headers`) | API sets own headers | `_headers` applies to static assets only (verified) |
| Consent proof (timestamp + version) | API / Backend | Database | Server writes `consent_at` and `legal.consentVersion`; never trusts client |

## Standard Stack

### Core
| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| astro | 7.4.14 | Static site + on-demand endpoints | Locked by PRODUCT.md; engines `node >=22.23.4` [VERIFIED: npm registry; npm view astro engines] |
| @astrojs/cloudflare | 14.4.10 | Workers adapter (peer `astro ^7.4.0`, `wrangler ^4.125.0`) | Official adapter [VERIFIED: npm registry] |
| wrangler | 4.171.0 | Local dev, D1 migrations, types, (later) deploy | Official CLI; `wrangler types` generates `Env` [VERIFIED: npm registry + run in probe] |
| @fontsource-variable/unbounded | 5.3.0 | Display font (self-hosted) | Pinned by UI-SPEC; license OFL-1.1 [VERIFIED: npm registry] |
| @fontsource-variable/figtree | 5.3.0 | Text font (self-hosted) | Pinned by UI-SPEC [VERIFIED: npm registry] |

### Supporting (dev)
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| vitest | 5.1.2 | Test runner | All unit/integration tests [VERIFIED: npm registry; ran in probe] |
| @cloudflare/vitest-plugin | 1.10.3 (peer `vitest ^4.1.0 \|\| ^5.0.0`) | Runs tests in workerd with D1 | Replaces `@cloudflare/vitest-pool-workers` [CITED: developers.cloudflare.com/workers/testing/vitest-integration/] |
| typescript | 6.0.3 (NOT 7.x) | Type checking | `@astrojs/check` peer is `^5.0.0 \|\| ^6.0.0`; `latest` is 7.0.2 so pin `typescript@6` [VERIFIED: npm view @astrojs/check peerDependencies] |
| @astrojs/check | 0.9.12 | `astro check` (types in .astro + .ts) | `npm run check` [VERIFIED: ran in probe] |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| `@cloudflare/vitest-plugin` | `@cloudflare/vitest-pool-workers` 0.23.0 | Only supports vitest ^4; Cloudflare docs now point to the plugin. Do not use |
| Plain SQL migrations | Drizzle / Kysely | Phase 1 has one table. Wrangler's migration runner works with any Phase 2 choice. Better Auth + D1 adapter details are Phase 2 research [ASSUMED] |
| Astro Actions | Plain `APIRoute` endpoints | UI-SPEC fixes a JSON contract `{ ok, code }` and byte-identical responses; plain endpoints keep full control |
| Rate Limiting binding | D1-counter table | Binding verified locally (204,204,204,429,429 with limit 3). D1 counter adds writes and a table |
| Astro built-in Fonts API | fontsource packages | UI-SPEC locks fontsource; keep |

**Installation:**
```bash
npm init -y   # then set "name": "toolify", "private": true, "type": "module"
npm i astro@7.4.14 @astrojs/cloudflare@14.4.10 @fontsource-variable/unbounded@5.3.0 @fontsource-variable/figtree@5.3.0
npm i -D wrangler@4.171.0 vitest@5.1.2 @cloudflare/vitest-plugin@1.10.3 typescript@6 @astrojs/check@0.9.12
```
npm 11.20 prints "install scripts not yet covered by allowScripts" for `workerd` and `esbuild`. Do not approve them: everything (build, `wrangler dev`, vitest) ran with the postinstalls unapproved [VERIFIED: probe].

**Version verification:** `npm view` run 2026-12-04 for every package above; publish dates in the audit table.

## Package Legitimacy Audit

Seam: `gsd-tools query package-legitimacy check --ecosystem npm ...`. Postinstall: none for any package (`npm view <pkg> scripts.postinstall` empty).

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| astro | npm | 2021-03 (5+ yrs) | 12.7M/wk | github.com/withastro/astro | SUS (reason `too-new`: latest version published 2026-12-01) | Flagged. False positive on a heuristic; package is long-established |
| @astrojs/cloudflare | npm | 2022-06 | 2.1M/wk | github.com/withastro/astro | SUS (`too-new`, latest 2026-12-01) | Flagged, same reason |
| wrangler | npm | multi-year | 51M/wk | github.com/cloudflare/workers-sdk | SUS (`too-new`, latest 2026-12-03) | Flagged, same reason |
| vitest | npm | multi-year | 192M/wk | github.com/vitest-dev/vitest | SUS (`too-new`, latest 2026-11-25) | Flagged, same reason |
| @cloudflare/vitest-plugin | npm | 2026-08-20 (3.5 mo) | 3.3M/wk | github.com/cloudflare/workers-sdk | SUS (`too-new`, latest 2026-12-03) | Flagged. Named in official Cloudflare docs; same monorepo as wrangler |
| typescript | npm | multi-year | 448M/wk | github.com/microsoft/TypeScript | OK | Approved (pin major 6) |
| @astrojs/check | npm | multi-year | 6.4M/wk | github.com/withastro/astro | OK | Approved |
| @fontsource-variable/unbounded | npm | 2023-05 | 178k/wk | github.com/fontsource/font-files | OK | Approved |
| @fontsource-variable/figtree | npm | multi-year | 1.4M/wk | github.com/fontsource/font-files | OK | Approved |

**Packages removed due to [SLOP] verdict:** none
**Packages flagged as suspicious [SUS]:** astro, @astrojs/cloudflare, wrangler, vitest, @cloudflare/vitest-plugin. All five have an official-docs source and a known org repo; the only reason is "latest version published within days". Planner: add ONE batched `checkpoint:human-verify` before `npm install` showing this table (verdicts, repos, exact pinned versions); in autonomous mode the recommended option is approve. Pin exact versions and commit `package-lock.json`. Mitigation if the owner prefers: pin each to its previous patch release.

## Architecture Patterns

### System Architecture Diagram

```
 Browser (mobile, in-app browsers)
   |
   | GET / , /remove , /privacy , /terms , /nope
   v
 Cloudflare edge --> Workers Static Assets (dist/client: prerendered HTML, /_astro/*, fonts, _headers)
                      (no Worker run; 404 -> dist/client/404.html via not_found_handling "404-page")
   |
   | page loads Turnstile script (challenges.cloudflare.com, explicit render) -> widget issues token
   |
   | POST /api/waitlist  or  POST /api/remove      JSON { email, consent?, "cf-turnstile-response" }
   v
 Worker (Astro endpoint, prerender=false)
   1. content-type JSON + parse (try/catch)        -> 400 email_invalid
   2. FORM_LIMITER.limit({key: route+ip})          -> 429 rate_limited
   3. normalizeEmail / consent === true            -> 400 email_invalid | consent_required
   4. verifyTurnstile (siteverify, 10s timeout)  --> challenges.cloudflare.com  -> 403 turnstile_failed (fail closed)
   5. D1:  INSERT ... ON CONFLICT(email) DO NOTHING   |   DELETE ... WHERE email = ?
      (same 200 { ok:true } for new/duplicate, existing/missing)
   6. any throw                                    -> 500 server_error
   v
 D1 binding DB (table waitlist; migrations/ applied by wrangler)
```

### Recommended Project Structure
```
astro.config.mjs        # adapter + site + session:false
wrangler.jsonc          # name "toolify"; DB, FORM_LIMITER, vars
.dev.vars.example       # committed; .dev.vars is gitignored (test secret, hostnames=example.com)
migrations/0001_waitlist.sql
public/_headers         # security headers for static pages
public/robots.txt
scripts/smoke.sh  scripts/check-brand.sh
src/config/brand.ts     # brand.*, routes.*, legal.* (UI-SPEC "Brand Config Keys")
src/config/copy.ts      # every string; only place besides legal text allowed to contain "Spotify"
src/lib/{email,turnstile,waitlist,ratelimit}.ts   # pure, injectable, unit-tested
src/pages/{index,remove,privacy,terms,404}.astro
src/pages/api/{waitlist,remove}.ts
src/components/*.astro  src/layouts/Base.astro  src/scripts/form.ts  src/styles/global.css
test/*.test.ts  test/apply-migrations.ts  test/env.d.ts  vitest.config.ts  tsconfig.json
```
Phase 2 reuses `src/config`, `src/lib/turnstile.ts`, the `DB` binding and `migrations/` (add `0002_*.sql`).

### Pattern 1: Adapter + wrangler config (verified build, dev, preview)
**What:** Keep Astro's default `output: "static"`; opt endpoints into on-demand with `export const prerender = false`. `session: false` removes the auto-added `SESSION` KV binding (verified: generated `kv_namespaces` becomes `[]`); Phase 2 can re-enable or use D1.
```js
// astro.config.mjs  [VERIFIED: probe build; adapter doc docs.astro.build/en/guides/integrations-guide/cloudflare/]
import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
export default defineConfig({
  site: 'https://toolify.services',          // must equal brand.url
  adapter: cloudflare({ imageService: 'compile' }),  // no Images binding needed; page has no <img>
  session: false,
});
```
```jsonc
// wrangler.jsonc  [VERIFIED: probe; shape from CF Astro guide, main per adapter v14 doc]
{
  "name": "toolify",                                   // never "spotifyhub"
  "main": "@astrojs/cloudflare/entrypoints/server",
  "compatibility_date": "2026-12-04",
  "assets": { "binding": "ASSETS", "directory": "./dist", "not_found_handling": "404-page" },
  "d1_databases": [{
    "binding": "DB", "database_name": "toolify-db",
    "database_id": "00000000-0000-0000-0000-000000000000",   // local-only placeholder; real id at deploy (owner)
    "migrations_dir": "migrations"
  }],
  "ratelimits": [{ "name": "FORM_LIMITER", "namespace_id": "1001", "simple": { "limit": 10, "period": 60 } }],
  "vars": { "TURNSTILE_SITE_KEY": "1x00000000000000000000AA", "TURNSTILE_HOSTNAMES": "toolify.services" },
  "observability": { "enabled": true }
}
```
Facts verified in the probe: build writes `dist/client` + `dist/server` and a generated `dist/server/wrangler.json` with `assets.directory` rewritten to `../client` and `migrations_dir` rewritten; `.wrangler/deploy/config.json` redirects `wrangler dev` to it; `dist/client/.assetsignore` is generated automatically (the CF guide's manual `public/.assetsignore` is not needed with adapter v14). `not_found_handling: "404-page"` served `404.html` with status 404.

### Pattern 2: Bindings and secrets
```ts
import { env } from 'cloudflare:workers';   // [VERIFIED: probe; CITED: docs.astro.build adapter page]
// env.DB, env.FORM_LIMITER, env.TURNSTILE_SECRET_KEY, env.TURNSTILE_SITE_KEY, env.TURNSTILE_HOSTNAMES
```
- Types: `npx wrangler types` writes `worker-configuration.d.ts` (includes `.dev.vars` keys; the site key var is typed as a string literal). Add `"types": ["./worker-configuration.d.ts"]` in tsconfig. `@cloudflare/workers-types` is not needed. Gitignore the generated file and run `wrangler types` in `precheck`/`pretest`.
- Local secret: `.dev.vars` (gitignored). Precedence verified: `.dev.vars` overrides `wrangler.jsonc` `vars` locally, and `wrangler dev --var NAME:value` overrides both (used to flip to the always-fail secret).
- The static pages read `env.TURNSTILE_SITE_KEY` at **build time** in frontmatter (verified: baked into `dist/client/index.html`). `astro build` also reads `.dev.vars`, and copies it to `dist/server/.dev.vars`. A production build must run without `.dev.vars` (CI) and the real site key must be in `wrangler.jsonc` vars at that time.

### Pattern 3: D1 migration (plain SQL, wrangler-managed)
```sql
-- migrations/0001_waitlist.sql  [VERIFIED: applied with `wrangler d1 migrations apply DB --local` in probe (STRICT table form)]
CREATE TABLE waitlist (
  email           TEXT PRIMARY KEY NOT NULL CHECK (length(email) <= 254 AND email = lower(email)),
  consent_at      TEXT NOT NULL,   -- ISO-8601 UTC, written by the server
  consent_version TEXT NOT NULL    -- legal.consentVersion at signup, written by the server
) STRICT;
```
Probe used the same columns without the CHECK; the CHECK is standard SQLite, but run it once in the Wave 0 smoke. Demand signal: `SELECT count(*) FROM waitlist`.
Commands: `npx wrangler d1 migrations apply DB --local` (verified; prompts are auto-accepted non-interactively). Local state lives in `.wrangler/state/v3/d1/` (gitignore `.wrangler/`). Reset for a clean smoke: `rm -rf .wrangler/state`.

### Pattern 4: Endpoint (thin) + pure lib. Verified end to end
```ts
// src/pages/api/remove.ts  [VERIFIED: probe via curl: no token 403, bad email 400, existing and missing both 200 {ok:true}]
import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { normalizeEmail } from '../../lib/email';
import { verifyTurnstile } from '../../lib/turnstile';
export const prerender = false;
const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

export const POST: APIRoute = async ({ request }) => {
  if (!request.headers.get('content-type')?.includes('application/json')) return json({ ok: false, code: 'email_invalid' }, 400);
  let b: Record<string, unknown>;
  try { b = (await request.json()) as Record<string, unknown>; } catch { return json({ ok: false, code: 'email_invalid' }, 400); }
  const email = normalizeEmail(b.email);
  if (!email) return json({ ok: false, code: 'email_invalid' }, 400);
  const ip = request.headers.get('cf-connecting-ip');
  const ok = await verifyTurnstile({ token: b['cf-turnstile-response'], secret: env.TURNSTILE_SECRET_KEY, ip, expectedHostnames: env.TURNSTILE_HOSTNAMES });
  if (!ok) return json({ ok: false, code: 'turnstile_failed' }, 403);
  await env.DB.prepare('DELETE FROM waitlist WHERE email = ?1').bind(email).run();
  return json({ ok: true });
};
```
The planner adds, in this order, the rate-limit step (before parsing work and before siteverify), a top-level `try/catch` returning `server_error` 500, and for signup the `consent === true` check (`consent_required`) and:
```ts
await env.DB.prepare('INSERT INTO waitlist (email, consent_at, consent_version) VALUES (?1, ?2, ?3) ON CONFLICT(email) DO NOTHING')
  .bind(email, new Date().toISOString(), legal.consentVersion).run();   // duplicate => meta.changes 0 (verified: 1 then 0); still return {ok:true}
```
Never return `meta.changes` or any membership signal. Duplicate signup must not overwrite the first `consent_at`.

### Pattern 5: Turnstile server verification (fail closed)
```ts
// src/lib/turnstile.ts  [VERIFIED: probe unit tests (4 cases) + curl against real siteverify]
const URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
export async function verifyTurnstile(o: { token: unknown; secret: string; ip?: string | null; expectedHostnames?: string }): Promise<boolean> {
  if (typeof o.token !== 'string' || o.token.length === 0 || o.token.length > 2048) return false;
  try {
    const body = new URLSearchParams({ secret: o.secret, response: o.token });
    if (o.ip) body.set('remoteip', o.ip);
    const r = await fetch(URL, { method: 'POST', body, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return false;
    const res = (await r.json()) as { success: boolean; hostname?: string };
    if (!res.success) return false;
    const hosts = (o.expectedHostnames ?? '').split(',').map((h) => h.trim()).filter(Boolean);
    return !!res.hostname && hosts.includes(res.hostname); // empty allowlist => always false
  } catch { return false; }
}
```
Local config: `.dev.vars` sets `TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA` and `TURNSTILE_HOSTNAMES=example.com` (the test secret returns that hostname). Production `wrangler.jsonc` carries `toolify.services`. No `action` check: the test secret omits `action`, so it cannot be exercised locally, and each endpoint has its own widget flow (see Assumptions A3).

### Pattern 6: Testing setup (verified)
```ts
// vitest.config.ts  [VERIFIED: probe, 3 tests green; shape CITED from CF configuration docs]
import path from 'node:path';
import { cloudflareTest, readD1Migrations } from '@cloudflare/vitest-plugin';
import { defineConfig } from 'vitest/config';
export default defineConfig({
  plugins: [cloudflareTest(async () => {
    const migrations = await readD1Migrations(path.join(import.meta.dirname, 'migrations'));
    return { miniflare: {
      compatibilityDate: '2026-12-04',
      d1Databases: ['DB'],
      bindings: { TEST_MIGRATIONS: migrations, TURNSTILE_SECRET_KEY: '1x0000000000000000000000000000000AA', TURNSTILE_HOSTNAMES: 'example.com' },
    } };
  })],
  test: { setupFiles: ['./test/apply-migrations.ts'], include: ['test/**/*.test.ts'] },
});
```
```ts
// test/apply-migrations.ts
import { applyD1Migrations } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
await applyD1Migrations(env.DB, env.TEST_MIGRATIONS);
```
`test/env.d.ts` must declare `TEST_MIGRATIONS` or `astro check` errors (verified error `Property 'TEST_MIGRATIONS' does not exist on type 'Env'`): `declare namespace Cloudflare { interface Env { TEST_MIGRATIONS: D1Migration[] } }`; add `"@cloudflare/vitest-plugin/types"` to tsconfig `types`.
- Call endpoint modules directly: `import { POST } from '../src/pages/api/join'; await POST({ request } as any)` works (probe). Storage is isolated per test file.
- Stub siteverify: `vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ success: true, hostname: 'example.com' }))` + `afterEach(vi.restoreAllMocks)` [VERIFIED: probe].
- Inject the rate limiter as a parameter (`{ limit(): Promise<{success:boolean}> }`) in the lib so tests pass a fake; a real-binding test is optional.
- workerd has no `node:fs`: build-output assertions belong in `scripts/smoke.sh`, not in vitest.

### Pattern 7: Smoke test under `wrangler dev` (verified manually; script is a Wave task)
```bash
# scripts/smoke.sh (shape). Run from repo root. Every command below ran in the probe.
rm -rf .wrangler/state && npx wrangler d1 migrations apply DB --local
npx astro build
test -f dist/client/privacy/index.html && test -f dist/client/terms/index.html   # LEGAL-01: pages exist before any signup
npx wrangler dev --port 8787 & PID=$!            # wait: curl -sf localhost:8787/ until 200
# assert: GET / /privacy /terms /remove -> 200; unknown path -> 404; no Set-Cookie header anywhere
# POST /api/waitlist  {"email":"A@B.co ","consent":true,"cf-turnstile-response":"XXXX.DUMMY.TOKEN.XXXX"} -> 200 {"ok":true}
# repeat -> 200 {"ok":true} and `wrangler d1 execute DB --local --command "select count(*) c from waitlist"` -> 1
# no token -> 403 turnstile_failed;  consent false -> 400 consent_required;  bad body -> 400
# POST /api/remove same email -> 200 {"ok":true}; again (missing) -> byte-identical body+status; count -> 0
kill $PID
# second run: npx wrangler dev --port 8788 --var TURNSTILE_SECRET_KEY:2x0000000000000000000000000000000AA
#   valid-looking token -> 403 turnstile_failed   [VERIFIED: probe]
# third run: --var TURNSTILE_HOSTNAMES:toolify.services -> 403 (hostname mismatch) [VERIFIED: probe]
```
Operational notes: stop servers by saved PID (`nohup ... & echo $! > pid`); killing with `pkill -f`/`pgrep -f` patterns that match your own command line kills the calling shell (hit twice in research). `astro dev` daemonises in this Astro version (`astro dev stop` / `status` exist). Rate-limit smoke: send 11 requests with the same key; the 11th returns 429 (binding verified with limit 3: `204 204 204 429 429`); locally `cf-connecting-ip` is absent so use a constant fallback key.

### Pattern 8: Static security headers
`public/_headers` is merged by the adapter (it appends its `/_astro/*` immutable rule) and applied to prerendered pages only (verified with curl: CSP, nosniff, referrer-policy present on `/`, absent on the API response). API responses set their own headers in code (`cache-control: no-store`). A CSP must allow `https://challenges.cloudflare.com` in `script-src` and `frame-src`. Whether Astro's small inlined scripts/styles break `script-src 'self'` is unverified (Assumption A5): the executor must load the built page in Orca's browser with the CSP applied and check the console before keeping a strict CSP.

### Anti-Patterns to Avoid
- **`Astro.locals.runtime.env`**: removed in adapter v13 [CITED: docs.astro.build adapter page]. Use `cloudflare:workers`.
- **Setting `output: "server"`**: every page would run in the Worker. Keep static default + per-endpoint `prerender = false`.
- **Reading `consent_version` from the request body**: untrusted; take it from `legal.consentVersion`.
- **Empty `TURNSTILE_HOSTNAMES` meaning "skip the check"**: the verified implementation fails closed instead.
- **`typescript@latest`** (7.0.2): breaks `@astrojs/check` peer range. **`@cloudflare/vitest-pool-workers`**: caps vitest at ^4.
- **Putting "spotify" in `name`, D1 name, binding, cookie, class name**: the repo directory is `spotifyhub`, so never derive names from it (BRAND-01).
- **`disabled` on submit / hidden-until-valid controls / placeholder-as-label** (UI-SPEC).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Bot check | Own CAPTCHA / honeypot-only | Turnstile managed widget + server siteverify | Spec-locked; handles challenge escalation and a11y (WCAG 3.3.8) |
| D1 schema versioning | Ad-hoc `CREATE IF NOT EXISTS` in code | `wrangler d1 migrations` + `migrations/` | Tracked in `d1_migrations`; test helper `applyD1Migrations` reads the same folder |
| Dedupe | Select-then-insert | `INSERT ... ON CONFLICT(email) DO NOTHING` | Atomic; race-free |
| Rate limiting | Counter table | Workers Rate Limiting binding | Verified locally; no writes |
| Env/binding access | Custom global | `cloudflare:workers` `env` + `wrangler types` | Typed, same in dev, build, tests |
| Font delivery | Google Fonts CDN | fontsource packages (UI-SPEC) | No third-party call before consent; verified preload hash matches |
| Email address validation | RFC 5322 regex | Length ≤254 + `^[^\s@]+@[^\s@]+\.[^\s@]+$` after trim/lowercase | No sender exists; deliverability is not verified in Phase 1. Don't chase RFC edge cases |
| CSRF | Token scheme | JSON-only content-type check + Turnstile hostname binding + Astro `security.checkOrigin` (default true) | See Pitfall 6 |

**Key insight:** every hard part (bot check, migrations, rate limit, bindings, test runtime) has a first-party Cloudflare/Astro mechanism that was verified locally; custom code should be limited to normalisation, response shaping and copy.

## Runtime State Inventory

Not a rename/refactor/migration phase (greenfield). Omitted per template.

## Common Pitfalls

### Pitfall 1: Test secret does not prove rejection
**What goes wrong:** Tests with `1x…AA` accept any non-empty token (empirically `response=garbage` returned `success:true`, hostname `example.com`), so "invalid token rejected" appears untestable or passes vacuously.
**How to avoid:** Prove rejection with (a) missing/empty token (server rejects before calling siteverify), (b) `2x0000000000000000000000000000000AA` via `--var` (returns `invalid-input-response`), (c) `3x…AA` (`timeout-or-duplicate`), (d) stubbed `success:false`, throw, non-2xx, hostname mismatch.
**Warning signs:** a test named "rejects invalid token" that only uses the pass secret.

### Pitfall 2: Hostname check vs test keys
**What goes wrong:** Production-style hostname check fails locally because the test secret returns `example.com`; "fixing" it by skipping the check when the list is empty creates a fail-open production bug.
**How to avoid:** `.dev.vars` sets `TURNSTILE_HOSTNAMES=example.com`; `wrangler.jsonc` sets `toolify.services`; code fails closed on an empty list. Real-key `action`/`cdata` cannot be verified locally (docs: test secret omits them).

### Pitfall 3: Non-JSON or malformed POST body throws a 500 HTML error page
**What goes wrong:** `request.json()` on `email=x` threw in `astro dev` and produced the dev error overlay HTML.
**How to avoid:** Check content-type, wrap parse in `try/catch`, return `{ ok:false, code }` JSON. UI-SPEC lists only five codes; map malformed bodies to `email_invalid`.

### Pitfall 4: Anti-enumeration drift
**What goes wrong:** returning `meta.changes`, a different status, or different timing for duplicate/missing addresses leaks membership. The probe's throwaway endpoint returned `changes`; production code must not.
**How to avoid:** one `json({ ok: true })` for every success branch; one statement per branch (single INSERT, single DELETE) so latency is similar; never log the address (`console` or observability logs). Add a test that asserts byte-equality of the two responses.

### Pitfall 5: `.dev.vars` leaks into build and the site key gets baked in
**What goes wrong:** `astro build` reads `.dev.vars` and copies it to `dist/server/.dev.vars`; the prerendered HTML contains whatever `TURNSTILE_SITE_KEY` the build saw.
**How to avoid:** `.dev.vars`, `dist/`, `.wrangler/`, `.astro/`, `node_modules/` in `.gitignore` (current `.gitignore` has none of these; it only ignores `references/`, impeccable paths and `.mcp.json`). Only test secrets in `.dev.vars`. Real secrets only via `wrangler secret put` at deploy (owner action).

### Pitfall 6: CSRF scope of `checkOrigin`
**What goes wrong:** `security.checkOrigin` (default true) only protects form-type content types (`application/x-www-form-urlencoded`, `multipart/form-data`, `text/plain`) [CITED: docs.astro.build configuration reference]. Verified: a cross-origin form POST returned 403. A `application/json` POST is not covered but cannot be sent cross-site without a CORS preflight (no CORS headers are served) and still needs a hostname-bound Turnstile token.
**How to avoid:** require `content-type: application/json` on both endpoints; do not add CORS headers.

### Pitfall 7: Node/TypeScript drift
Local Node is 26.13.1; astro requires `>=22.23.4`. Add `"engines": {"node": ">=22.23.4"}`. Do not install TypeScript 7.

### Pitfall 8: Display font at 320px
UI-SPEC already flags "Audio" at 48px; verify with `impeccable shot` at 320px and apply the stated fallback (`overflow-wrap: anywhere` on H1 only).

### Pitfall 9: Brand grep false results
`dist/server/wrangler.json` and `.wrangler/` contain absolute paths with the repo directory name `spotifyhub`. Run `check-brand.sh` on tracked source and `dist/client` only, never on `dist/server` or `.wrangler`.

### Pitfall 10: Turnstile token lifecycle
Single-use, 300 s validity, max 2048 chars [CITED: developers.cloudflare.com/turnstile/get-started/server-side-validation/]. Reset the widget after every submit result (UI-SPEC). Don't retry a failed siteverify with the same token unless using `idempotency_key`.

## Code Examples

See Patterns 1 to 7 (all executed). Additional load-bearing snippets:

### Font preload that matches the CSS (verified: hash `unbounded-latin-wght-normal.D5afBTBx.woff2` identical in `<link>` and CSS)
```astro
---
import unb from '@fontsource-variable/unbounded/files/unbounded-latin-wght-normal.woff2?url';
import fig from '@fontsource-variable/figtree/files/figtree-latin-wght-normal.woff2?url';
import '@fontsource-variable/unbounded/wght.css';
import '@fontsource-variable/figtree/wght.css';
---
<link rel="preload" as="font" type="font/woff2" href={unb} crossorigin />
<link rel="preload" as="font" type="font/woff2" href={fig} crossorigin />
```
(package `exports` map includes `./files/*.woff2` and `./*.css` [VERIFIED: package.json read]; figtree file name confirmed in tarball listing.)

### Explicit Turnstile render (client)
Script: `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit` with `defer`, only on `/` and `/remove`. `turnstile.render(container, { sitekey, theme: 'dark', size: 'flexible', appearance: 'interaction-only', callback, 'error-callback' })` returns a widget id; `turnstile.reset(widgetId)` after each submit. `theme`, `size`, `appearance`, `callback`, `error-callback`, `reset`, `getResponse`, `remove` are documented for explicit render [CITED: developers.cloudflare.com/turnstile/get-started/client-side-rendering/]. `expired-callback` and `timeout-callback` for explicit render are not on that page (Assumption A2); the UI-SPEC needs them.

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `Astro.locals.runtime.env` | `import { env } from 'cloudflare:workers'` | adapter v13 (Astro 6) | All binding access |
| Cloudflare Pages + `_routes.json`/`_worker.js` | Workers + static assets, `main: @astrojs/cloudflare/entrypoints/server` | adapter v13 removed Pages support | Do not use Pages templates |
| `@cloudflare/vitest-pool-workers` (`/config` subpath, `defineWorkersConfig`) | `@cloudflare/vitest-plugin` (`cloudflareTest`, `readD1Migrations` from package root) | plugin published 2026-08 | New test config |
| Astro `platformProxy` | `astro dev` runs on workerd | adapter v13 | Dev equals prod runtime |
| Manual `public/.assetsignore` | generated automatically | adapter v14 (observed) | One less file |

**Deprecated/outdated:** `.planning/research/pre-workers/*` (Next.js/Supabase); `@cloudflare/vitest-pool-workers`.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | Workers Rate Limiting binding is available on the plan the owner will deploy on | Pattern 1 | Deploy fails on binding; fallback is a Cloudflare WAF rate-limit rule (needed at deploy anyway) |
| A2 | Explicit-render option names `expired-callback` and `timeout-callback` exist (docs fetched only covered `callback`, `error-callback`) | Code Examples | UI-SPEC expired/timeout copy never shows; executor must check against the live widget with test sitekey `1x00000000000000000000AA` / `3x00000000000000000000FF` |
| A3 | Skipping a Turnstile `action` check is acceptable (test secret omits `action`, so unverifiable locally) | Pattern 5 | Token minted on one form could be replayed on the other; low impact (both are low-value, tokens single-use, hostname-bound) |
| A4 | Better Auth supports D1 (Kysely/Drizzle) and can extend plain-SQL migrations | Alternatives | Phase 2 needs its own migration approach; Phase 1 data unaffected. Re-research in Phase 2 |
| A5 | A strict CSP (`script-src 'self' https://challenges.cloudflare.com`) may break Astro inlined scripts | Pattern 8 | Executor must test in browser; fall back to hash-based CSP or a looser `script-src` |
| A6 | Wrangler can provision a D1 database at deploy when `database_id` is a real id supplied by the owner | Pattern 1 | Owner-run deploy step; out of scope for this build |
| A7 | Turnstile's own browser storage may need privacy-notice wording | UI-SPEC deferred item | Counsel question already deferred; privacy page says "no analytics or advertising cookies" only if true at build |

## Open Questions

1. **Rate-limit limit and key**
   - Known: binding verified; per-location, eventually consistent; 10/60 s per IP is a guess.
   - Unclear: carrier-grade NAT and in-app browsers share IPs.
   - Recommendation: key `route:cf-connecting-ip` (fallback constant), 10 per 60 s per route; tune at launch. Mention IP use for siteverify and rate limiting in the privacy notice.
2. **Client token field name**
   - UI-SPEC fixes `cf-turnstile-response` as the token field name; endpoints should read that JSON key (as in Pattern 4).
3. **`legal.consentVersion` format**
   - Discretion. Use the UI-SPEC example form `2026-12-v1`. Keep a test that fails if `updates.consent` text changes without a version bump (snapshot the consent string next to the version).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | build, tests | ✓ | v26.13.1 (astro needs >=22.23.4) | — |
| npm | install | ✓ | 11.20.0 | — |
| wrangler | dev, D1, types | ✓ via npm (not global) | 4.171.0 (installed in probe) | — |
| workerd (via wrangler/plugin) | dev, tests | ✓ | 1.20261201.1 | — |
| Network to challenges.cloudflare.com | siteverify smoke | ✓ (curl returned JSON) | — | stubbed `fetch` in unit tests; smoke "pass" cases need network |
| Cloudflare login / remote D1 | deploy only | ✗ by design | — | Not needed; local D1 only |
| curl, bash, python3 | smoke script | ✓ | — | — |
| `npx modern-web-guidance` | front-end work | ✓ (CLI answered) | latest | — |
| Orca browser (`orca-cli`) / `impeccable shot` | visual checks | not probed | — | Executor loads `orca-cli` skill |

**Missing dependencies with no fallback:** none. **Missing with fallback:** none.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | vitest 5.1.2 + @cloudflare/vitest-plugin 1.10.3 (workerd, local D1) |
| Config file | `vitest.config.ts` (Wave 0) |
| Quick run command | `npx vitest run` (~1 s in probe) |
| Full suite command | `npm run check && npx vitest run && bash scripts/check-brand.sh && bash scripts/smoke.sh` |

### Phase Requirements to Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| HOME-01 | Signup stores normalised email once; duplicate is a no-op and identical response | unit/integration (D1) | `npx vitest run test/waitlist.test.ts` | ❌ Wave 0 |
| HOME-01 | Consent unticked/missing -> `consent_required`, nothing stored; row has `consent_at` + config `consent_version` | integration | `npx vitest run test/waitlist.test.ts` | ❌ Wave 0 |
| HOME-01 | Removal deletes row; existing vs missing address responses byte-identical (status + body) | integration | `npx vitest run test/remove.test.ts` | ❌ Wave 0 |
| HOME-01 | Rate limit -> 429 `rate_limited` (fake limiter) | unit | `npx vitest run test/ratelimit.test.ts` | ❌ Wave 0 |
| HOME-01 | Page explains the finder: built `/` contains `hero.h1`, 3 steps, example card, one H1; no clue-data inputs on any form | smoke (grep built HTML) | `bash scripts/smoke.sh` | ❌ Wave 0 |
| HOME-01 | Submission without valid Turnstile token rejected: empty/missing token, fail secret `2x…`, stubbed `success:false`, siteverify throw/non-2xx, hostname mismatch | unit + smoke (`--var` secret) | `npx vitest run test/turnstile.test.ts`; `bash scripts/smoke.sh` | ❌ Wave 0 |
| HOME-01 | `/api/*` rejects non-JSON and malformed bodies with JSON `email_invalid` 400, never an HTML 500 | integration | `npx vitest run test/waitlist.test.ts` | ❌ Wave 0 |
| LEGAL-01 | `/privacy` and `/terms` exist in build output and return 200 under `wrangler dev` before any signup call; `legal.consentVersion` used for storage | smoke + integration | `bash scripts/smoke.sh` | ❌ Wave 0 |
| LEGAL-01 | Draft state: while `legal.reviewed` is false every legal section has `DraftNote` | smoke (grep built HTML) | `bash scripts/smoke.sh` | ❌ Wave 0 |
| BRAND-01 | No "spotify" or `spot*` identifier in tracked source/config (allowlist: `src/config/copy.ts` and legal copy); `package.json` name, wrangler name, D1 name, bindings clean | static | `bash scripts/check-brand.sh` | ❌ Wave 0 |
| BRAND-01 | No `Set-Cookie` header on any page or API response; footer non-affiliation line present on `/`, `/remove`, `/privacy`, `/terms`, 404 | smoke | `bash scripts/smoke.sh` | ❌ Wave 0 |
| UI-SPEC | Visual: 320px, 400% zoom, focus ring, widget slot (backstop items) | manual-only via `impeccable shot`; owner review at phase end per CLAUDE.md | `scripts/impeccable shot <page>` | n/a |

### Sampling Rate
- **Per task commit:** `npx vitest run` and `npm run check`
- **Per wave merge:** full suite command above
- **Phase gate:** full suite green plus `impeccable shot` review, before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `vitest.config.ts`, `test/apply-migrations.ts`, `test/env.d.ts` (TEST_MIGRATIONS), tsconfig `types`
- [ ] `test/{waitlist,remove,turnstile,ratelimit}.test.ts`
- [ ] `scripts/smoke.sh`, `scripts/check-brand.sh`
- [ ] `package.json` scripts: `typegen` (`wrangler types`), `check` (typegen + `astro check`), `test`, `build`, `db:local` (`wrangler d1 migrations apply DB --local`), `smoke`
- [ ] Framework install: see Installation block

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | no | No accounts in Phase 1 (Turnstile is an anti-automation control, not authentication) |
| V3 Session Management | no | No sessions, no cookies; `session: false` |
| V4 Access Control | yes (light) | Only two write endpoints; no list/read endpoint; DB never read by the app except via count in ops |
| V5 Input Validation | yes | Server-side `normalizeEmail`, content-type check, body parse guard, 254 cap, `consent === true`; parameterised D1 `.bind()` only |
| V6 Cryptography | no | None hand-rolled; TLS by Cloudflare |
| V7 Error handling/logging | yes | Generic JSON errors; never log email addresses |
| V8 Data protection | yes | Minimum data (email, timestamp, version); hard delete; no sender; privacy notice before first collection |
| V13 API | yes | JSON-only, `no-store`, no CORS, rate limit |

### Known Threat Patterns for Astro + Workers + D1
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| SQL injection | Tampering | Prepared statements with `.bind()`; schema CHECKs |
| Scripted signups / form spam | DoS, Spoofing | Turnstile server-side verify (fail closed, hostname-bound) + Rate Limiting binding |
| List enumeration via signup/removal | Information disclosure | Identical status/body/timing-shape for all branches; no `changes` in output |
| Third-party removal of addresses | Tampering | Accepted by user in D-05 (no mitigation beyond Turnstile + rate limit) |
| Cross-site POST (CSRF) | Tampering | JSON-only content-type, no CORS, Astro `checkOrigin` for form types (verified 403), hostname-bound token |
| Host header injection | Spoofing | Leave `security.allowedDomains` unset (X-Forwarded-Host ignored by default) [CITED: Astro config reference] |
| Secret exposure | Information disclosure | Test secret only in gitignored `.dev.vars`; real secret via `wrangler secret put` (owner) |
| XSS via reflected email | Tampering | Never render the submitted address back (UI-SPEC bans it); Astro escapes by default |
| Token replay | Spoofing | Single-use tokens; reset widget after each submit; `timeout-or-duplicate` handled as failure |

## Project Constraints (from CLAUDE.md)

- Run all browser, worktree and agent work through Orca (`orca-cli` skill for browser checks).
- Read `.planning/STATE.md` at session start; end with `/gsd-pause-work` if mid-phase. Config is autonomous (`mode: yolo`); stop for logins/secrets (wrangler, Turnstile keys, D1), deploys, decisions without a default, deploy blockers, and `impeccable shot` review at UI phase end.
- Design: aesthetic from `references/` only; Refero for layout/structure only (skip `refero_search_styles` / `refero_get_style`); Impeccable `shape` before new surfaces, `critique`/`audit` after, `polish`/`harden` before shipping; check with `impeccable shot <page>`; run `scripts/impeccable context` once per session. Landing = Persuade mode.
- Code: before writing any HTML/CSS/client JS run `npx -y modern-web-guidance@latest search "<2-5 word pattern>"` then `retrieve <id>`; baseline `newly` (`.mwgrc` = `{"baseline": "newly"}`). Not needed for backend/Workers/config. Verified CLI works. Ids returned in research to retrieve: `forms`, `validate-input-after-interaction`, `required-field-feedback`, `accessible-error-announcement`, `autofill-sign-up-form`, `accessibility` (skip link, focus), `checkbox`, `brand-consistent-forms` (accent-color), `motion` (reduced motion), `typography` / `improve-text-layout-and-legibility` (text-wrap), `performance`, `optimize-preload-priority`, `visually-stable-font-fallbacks`, `color` (forced colors, contrast), `privacy`, `secure-external-subresources` (Turnstile script cannot use SRI; note why), `dark-mode`/`browser-ui-theming`, `spinner` (busy state).
- Cloudflare work: use `cloudflare:*` skills (wrangler, workers-best-practices, turnstile-spin, frameworks-on-cloudflare) and docs. The `turnstile-spin` wizard creates widgets via API/login: do NOT run it in this build (no login); only its integration guidance (siteverify hostname allowlist, token single use, explicit widget reset) was applied.
- Repowise: `get_risk`/`get_change_risk` around edits, `get_dead_code`/`get_health` at phase end. No app code exists yet, so repowise had nothing to answer for this research.
- Don'ts: no "Spotify" in any product or surface name; no Spotify embeds/API; never commit `.mcp.json` (already gitignored) or `references/` media (already gitignored).
- Project skills present: `.claude/skills/{impeccable,modern-web-guidance,refero-design}`; `.agents/skills` has the same three. All relate to the front-end build step, not to stack research; the executor loads them per CLAUDE.md.

## Sources

### Primary (HIGH confidence)
- Local reproduction in `/tmp/probe/app` (build, `wrangler dev`, `astro dev`, local D1, vitest, siteverify via curl), 2026-12-04
- developers.cloudflare.com/workers/framework-guides/web-apps/astro/ (setup, wrangler.jsonc, `cloudflare:workers` import, prerender note)
- docs.astro.build/en/guides/integrations-guide/cloudflare/ (v14.4.10 options, removed `Astro.locals.runtime`, sessions, `.dev.vars`)
- developers.cloudflare.com/turnstile/get-started/server-side-validation/ and /turnstile/troubleshooting/testing/ (test keys, dummy token, caveats, token rules)
- developers.cloudflare.com/turnstile/get-started/client-side-rendering/ (explicit render API)
- developers.cloudflare.com/d1/reference/migrations/ and /d1/worker-api/d1-database/
- developers.cloudflare.com/workers/testing/vitest-integration/ (+ configuration, test-apis, migrate-to-vitest-plugin)
- developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/
- docs.astro.build/en/reference/configuration-reference/ (`security.checkOrigin`, `allowedDomains`) and /en/guides/endpoints/
- npm registry (`npm view`) for all versions, engines, peerDependencies, postinstall

### Secondary (MEDIUM confidence)
- `gsd-tools query package-legitimacy check` output (heuristic; see audit)
- better-auth.com/docs/adapters/sqlite (does not mention D1; hence A4)

### Tertiary (LOW confidence)
- Training knowledge for A1, A2, A4, A5, A6 (tagged above)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH - versions from registry, combination built and tested locally.
- Architecture: HIGH - endpoints, D1, rate limit, headers, assets, 404 all exercised.
- Pitfalls: HIGH - most were hit during research (test-secret behaviour, pkill, hostname, body parse, dev.vars precedence).
- Client-side Turnstile callbacks and CSP interaction: MEDIUM/LOW - not exercised without a browser (A2, A5).

**Research date:** 2026-12-04
**Valid until:** 2026-12-18 (Astro, wrangler and the vitest plugin all published within the last days; re-run `npm view` before install)
