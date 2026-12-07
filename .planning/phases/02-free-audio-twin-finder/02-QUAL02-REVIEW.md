# Phase 02: QUAL-02 pre-release review record (finder, slice 1A)

Plan 02-15. Written in two passes: Task 1 (this section, gate results on the tree as it stood after plan 02-22) and Task 2 (the rest, after the Impeccable fix batch and the re-run).

## 1. Gate results

Run on branch `gsd/phase-02-free-audio-twin-finder`, tree at `45b46c7` (`docs(02-14): complete finder rendered gates plan`), 2026-12-06 to 2026-12-07, one chain run with nothing else running (`/tmp/gate15/chain.sh`, one log per gate). The glass suite ran as `--wave B` (the superset of the plain run: static routes plus signed-out and signed-in finder routes).

### Run 1 (before the 02-15 fix batch)

| # | Command | Result | Time | Date |
|---|---|---|---|---|
| 1 | `npm run check` | 0 errors, 0 warnings, 2 hints (148 files) | 13 s | 2026-12-06 |
| 2 | `npx vitest run` | 26 files, 421 tests passed | 18 s | 2026-12-06 |
| 3 | `bash scripts/check-brand.sh` | `BRAND OK (355 source, 238 built)` | 3 s | 2026-12-06 |
| 4 | `bash scripts/smoke.sh` (alone) | `SMOKE OK` (finder smoke, sentinel, sign-in page included) | 36 s | 2026-12-06 |
| 5 | `npx astro build` | complete | 3 s | 2026-12-06 |
| 6 | `python3 -I scripts/copy-freeze.py --check --baseline .planning/phases/02-free-audio-twin-finder/02-copy-baseline.json` | `COPY FROZEN OK (5 pages, 274 items)` | 0 s | 2026-12-06 |
| 7 | `bash scripts/check-glass-css.sh` | `GLASS CSS OK` | 1 s | 2026-12-06 |
| 8 | `node scripts/layout-stripes.cjs --self-check` | `SELF-CHECK OK` | 0 s | 2026-12-06 |
| 9 | `bash scripts/glass-suite.sh --wave B` | `GLASS SUITE OK` (layout, contrast, scroll, stripes; signed-in pass included) | 19 min 31 s | 2026-12-06 |
| 10 | `node scripts/finder-e2e.cjs` | eight flows (admin, connect, editor, feed, preview, settings, signin, a11y), `FINDER E2E OK` | 4 min 48 s | 2026-12-06 |
| 11 | `python3 -I scripts/art-crops.py --check` | `CROPS OK (28 entries, 307 KB largest AVIFs)` | 16 s | 2026-12-06 |
| 12 | `python3 -I scripts/seed-cities.py --check` | `CITIES OK: 34267 rows` | 1 s | 2026-12-06 |
| 13 | `node scripts/bench-score.mjs` | `BENCH OK` (20,000 fixtures, median 31.6 ms, ceiling 250) | 1 s | 2026-12-06 |
| 14 | `bash scripts/check-predeploy.sh` | exits 1 by design (Turnstile test key in deploy config, `MAIL_PRIMARY` and `MAIL_FALLBACK` are `stub`, plus the placeholder, counsel and licence blockers) | 0 s | 2026-12-06 |

No known flake fired in run 1 (glass layout exact-zero CLS line, scroll gate). No gate was loosened.

## 2. VALIDATION row to task binding, as executed

The Per-Requirement Verification Map in `02-VALIDATION.md` is covered by the whole-suite runs above; each row's final run is bound to `02-15-T1` (and `02-15-T2` for the re-run after the fix batch).

| Row | Final run in this plan |
|---|---|
| D-01 / FIND-01, D-02 / SAFE-01, D-03 / OPS-01, D-04, D-06, D-07, D-08, D-09 (unit part), D-10, D-11 (unit part), FIND-06, D-16 | `npx vitest run` (gate 2), all 26 files |
| D-05 / BRAND-01 | `bash scripts/check-brand.sh` (gate 3) |
| D-09 / FIND-02, FIND-03 (rendered) and D-12 | `bash scripts/smoke.sh` (gate 4) |
| D-11 (seed) | `python3 -I scripts/seed-cities.py --check` (gate 12) |
| D-13 / QUAL-01 | gates 4, 7, 8 |
| D-15 / LEGAL-01 | gates 6 and 14 (copy-freeze green; predeploy still fails) |
| QUAL-01 / QUAL-02 (axe, keyboard, reduced motion, contrast) | gates 9 and 10 |
| Manual rows (WebKit device, rendered look and feel, real mail, production Turnstile, D1, WAF, Access) | `02-15-T3` (owner review) and the owner stops below |

### Run 2 (after the 02-15 fix batch, same commands, same order)

| # | Command | Result | Date |
|---|---|---|---|
| 1 | `npm run check` | 0 errors, 0 warnings, 2 hints | 2026-12-06 |
| 2 | `npx vitest run` | 26 files, 422 tests passed (one new test) | 2026-12-06 |
| 3 | `bash scripts/check-brand.sh` | `BRAND OK (355 source, 238 built)` | 2026-12-06 |
| 4 | `bash scripts/smoke.sh` (alone) | `SMOKE OK` | 2026-12-06 |
| 5 | `npx astro build` | complete | 2026-12-06 |
| 6 | `copy-freeze.py --check` | `COPY FROZEN OK (5 pages, 274 items)` | 2026-12-06 |
| 7 | `bash scripts/check-glass-css.sh` | `GLASS CSS OK` | 2026-12-06 |
| 8 | `node scripts/layout-stripes.cjs --self-check` | `SELF-CHECK OK` | 2026-12-06 |
| 9 | `bash scripts/glass-suite.sh --wave B` | First run: `LAYOUT FAIL (2)`, signed-in `/finder/post` at 320x844 (0.016) and 768x900 (0.001), the known load flake; the layout check alone re-run once passed (`LAYOUT OK`, signed-out and signed-in), then the full suite re-run passed: `GLASS SUITE OK` | 2026-12-06 |
| 10 | `node scripts/finder-e2e.cjs` | eight flows, `FINDER E2E OK`; the a11y sweep now holds layout shift to exactly 0 (`CLS_MAX = 0`); the connect flow asserts the dialog scroll guard at 320x568, 320x300 and 1280x900 | 2026-12-06 |
| 11 | `art-crops.py --check` | `CROPS OK (28 entries, 307 KB largest AVIFs)` | 2026-12-06 |
| 12 | `seed-cities.py --check` | `CITIES OK: 34267 rows` | 2026-12-06 |
| 13 | `node scripts/bench-score.mjs` | `BENCH OK` (median 25.2 ms, ceiling 250) | 2026-12-06 |
| 14 | `bash scripts/check-predeploy.sh` | exits 1 by design | 2026-12-06 |

The one known flake that fired (glass layout CLS under load on a signed-in finder route) is recorded above rather than hidden. No gate script was loosened: the only gate edit is `scripts/e2e/a11y.cjs`, whose layout-shift ceiling went from 0.0005 back to 0, and `scripts/e2e/connect.cjs`, which gained assertions.

## 3. Licences, versions and integrity

Recorded at install by plan 02-01 (`npm view <pkg>@<version> dist.integrity`, `npm audit signatures`: 382 verified signatures, 150 attestations, none invalid; `npm audit`: 0 vulnerabilities) and re-read from `package.json`, `package-lock.json` and each package's own metadata in this plan. 02-15 installed nothing.

| Package | Version | Licence | Where it ships | Integrity (lockfile) |
|---|---|---|---|---|
| better-auth | 1.7.29 | MIT | runtime (Worker, email-OTP sign-in) | `sha512-UuLwvDBfg3dNMNfV8lubu13LNLhLtHMZbUVAn9nkTQ/a2pk+Keto+U7ZXbiP3k98GZ+fYWc/HX8Rv81iA+wGvg==` (matches RESEARCH; released 2026-11-28; no postinstall) |
| axe-core | 4.14.1 | MPL-2.0 | dev only (a11y sweep in `scripts/finder-e2e.cjs`); never bundled or served | `sha512-FHfa+lmNjQZfJz1q8wKqIDwC6DExcHt/pkjNQb09a3NPjCKg2rhu5qb2S4r76ASyFNNtuFooJpZe37OgudVGtQ==` (no postinstall) |
| astro / @astrojs/cloudflare / @astrojs/check | 7.4.14 / 14.4.10 / 0.9.12 | MIT | build and runtime adapter | in `package-lock.json` |
| @fontsource/league-gothic, @fontsource-variable/inter-tight, @fontsource-variable/source-serif-4 | 5.3.0 / 5.3.0 / 5.3.1 | OFL-1.1 | self-hosted font files | in `package-lock.json` |
| wrangler / vitest / @cloudflare/vitest-plugin / typescript | 4.171.0 / 5.1.2 / 1.10.3 / 6.0.3 | MIT OR Apache-2.0 / MIT / MIT / Apache-2.0 | dev only | in `package-lock.json` |

MPL-2.0 (axe-core) is file-level copyleft and only applies on distribution; the package is a dev dependency, so nothing of it is distributed with the site. No GPL or AGPL licence appears among the installed top-level packages (checked from each `package.json`).

**GeoNames (CC BY 4.0).** City data is GeoNames `cities15000` (34,267 rows, no alternate names), downloaded 2026-12-06 from `download.geonames.org` (hashes in 02-05-SUMMARY, recorded not pinned because GeoNames updates daily). Attribution: "City data © GeoNames, CC BY 4.0." with a link to geonames.org, shown on the first city field of the editor (`CityField.astro`, first field of the page), in the privacy page's source list (`src/config/site.ts`), in `src/config/countries.ts` and `scripts/seed-cities.py` headers, and in the README "City data" section. (02-15 removed an unused duplicate constant, `CITY_ATTRIBUTION`; the visible credit is unchanged.) CC BY 4.0 allows commercial use with attribution and an indication of changes: the seed keeps primary names only and adds a normalised name column. The README says "primary names only"; the on-page credit does not say the data was modified. Whether that needs one more sentence is for counsel (owner item 8); the credit text and attribution link are otherwise in place.

## 4. Platform terms

- No Spotify API, SDK, OAuth, embed, widget or Spotify-hosted content anywhere in the finder. A playlist link (FIND-04 amended) is a plain validated link only. Checked by `bash scripts/check-brand.sh` (no mark in a source file, built output, migration, table, cookie name, identifier, sender or package). The CSP in `public/_headers` allows scripts and frames only from the site and `challenges.cloudflare.com` (Turnstile); images, fonts and connections are same-origin only, so no third-party embed can load.
- Descriptive use only: "for" a thing that exists, never as a name. Every surface carries the non-affiliation line "Not affiliated with or endorsed by Spotify AB. All product names are trademarks of their respective owners." in the shared footer; smoke asserts the footer line on every finder route.
- The cookie is `toolify.session_token` (`__Secure-` prefix on https); no mark in any identifier. No Spotify login, no data read from a Spotify account; users type what Wrapped showed them.
- Remaining owner step: the trademark knockout search and the domain decision (see section 9). Nothing in the finder depends on either.

## 5. Content rights

- The art on the finder (the plates, the card tops, the bands) are crops in `public/art/*` cut by `scripts/art-crops.py` from third-party campaign artwork in `references/`. The sources stay in `references/`, which is gitignored and never committed; only the logo-free crops (28 entries, largest AVIF 307 KB) ship. Gate 11 (`art-crops.py --check`) verifies the crop set, the no-green rule and the logo-free rule.
- Shipping the crops is an accepted pre-launch risk recorded 2026-12-04 and listed as a launch blocker in the README (item 6: license the art or replace it with original art from the same pipeline). Not resolved here. This is an owner stop.
- Fonts are OFL-1.1 and self-hosted. City names are GeoNames data. No user-uploaded images exist in slice 1A.

## 6. Privacy

The legal set (`src/config/legal-text.ts`, `docs/finder-dpia.md`, the privacy and terms pages) was drafted in 02-06 and is **pending counsel**: `{CONTROLLER}` and `{GOVERNING_LAW}` placeholders remain, `legal.reviewed` is false, and `LEGAL_SHA256` is pinned in `scripts/check-glass-css.sh` (unchanged in 02-15; no legal copy was edited here). `scripts/check-predeploy.sh` exits non-zero on all of them by design.

**Where the shipped behaviour and the drafted text disagree.** 02-15 does not edit `legal-text.ts`; each item below is for counsel and the owner to settle by changing the text or the behaviour.

1. **The keyed hash is kept in more places than the text says.** The text says one keyed hash of the email is kept for 30 days "and nothing else". The same hash (`tombstoneHash`, HMAC-SHA256 over `tomb:` plus the normalised address) also survives up to 30 days in scrubbed `reports` rows (`reported_email_hmac`) and in `moderation_audit` rows; the tombstone is the only one the text names. The Settings page's delete notice (`copy.finder.settings`) already says more than the privacy text (it also lists blocks and report references kept for 30 days), so the two surfaces disagree with each other as well.
2. **Audit retention is the tombstone window.** `AUDIT_DAYS = TOMBSTONE_DAYS = 30` (`src/config/finder.ts`): no separate audit window was ever set; the privacy text gives no figure for moderation audit rows.
3. **`expires_at` is create time plus 60 days.** The text says a post is visible "for 60 days after you publish it". Posts are published about 10 minutes after creation (`PUBLICATION_DELAY_MIN`), so the stored expiry is 10 minutes before 60 days after publication. Editing does not extend it (the editor says so).
4. **Outbox rows that run out of retries are never purged.** `drainOutbox` stops at 5 attempts (`MAX_ATTEMPTS`); `purgeOutbox` removes sent rows after `OUTBOX_SENT_DAYS = 7`, so a row that never sends stays indefinitely. It holds a role, a recipient reference (set to NULL when that account is deleted) and a reference id, never an address.
5. **A sign-in code sent before a ban is not deleted at ban time.** New sends to a banned address are suppressed with an answer identical to a normal send (`src/lib/auth-gate.ts`, T-02-61), but a code already issued sits in a `verification` row (it holds the address) that the ban does not remove; the row goes when it expires (`purgeEphemera`, daily cron) or when the account is deleted (`deleteAccount`).
6. **Free-text city matching is NFKD plus lowercase, not a full case fold** (`Straße` and `STRASSE` do not match; `normalizeCity` in `src/lib/cities.ts` and `norm()` in `scripts/seed-cities.py` share one fixture). Recorded only; a user whose free text differs by case folding sees a country-only match, never a wrong disclosure.

Other privacy controls verified green in this plan's gates: the email is never in a card, a request, a report or a Discord or mail payload (smoke sentinel probe, 02-12 and 02-20 tests); contact details are snapshotted and revealed only on acceptance; the finder routes are `Cache-Control: private, no-store` and `noindex`; account deletion leaves only the tombstone (`test/account.test.ts`); backups age out in 30 days (D1 Time Travel on Workers Paid, owner stop).

## 7. Abuse controls (ABUSE-01) and where each lives

| Control | Where |
|---|---|
| Turnstile on sign-in and post creation, fail closed | `src/lib/auth-gate.ts`, `src/lib/turnstile.ts`, `src/pages/api/finder/post.ts` |
| 18+ confirmation required on send and verify, server-set timestamp | `src/lib/auth-gate.ts` |
| Per-account card view quota (300 a day) and filter quota (60 an hour), repeat-offender flag | `src/lib/quota.ts`, `src/lib/dal/feed.ts`, `src/config/finder.ts` |
| Capped, signed, per-viewer cursor paging, no totals | `src/lib/cursor.ts`, `src/lib/dal/feed.ts` (`PAGE_SIZE = 20`) |
| Evidence-only disclosure: a differing or missing clue has no value key anywhere | `src/lib/disclose.ts` (`toCard`), proved by `test/disclose.test.ts` and the smoke sentinel probe |
| New posts are delayed before they appear (10 minutes) | `src/config/finder.ts` (`PUBLICATION_DELAY_MIN`), `src/lib/dal/live.ts` |
| Gated routes `noindex`, private, no-store; no list or export endpoint | `src/layouts/FinderLayout.astro`, `src/lib/headers.ts`, smoke no-export probes (`/api/finder/{feed,posts,export,preview}` answer 404 or 405) |
| Per-IP and per-email bursts (OTP, requests, reports, cities) | `wrangler.jsonc` `ratelimits`, `src/lib/limits.ts` (D1 counters) |
| Requests, notes, blocks, reports caps and one decline is final | `src/lib/dal/connections.ts`, `src/lib/dal/safety.ts` |
| Moderator review, audit rows, Discord and email notices with no PII | `src/lib/dal/admin.ts`, `src/lib/alerts.ts`, `src/pages/admin/reports.astro` (404 for non-moderators, smoke-asserted) |
| Per-IP WAF rules, Cloudflare Access on `/admin/*` | not code: owner stops (section 9) |
| Partner APIs: no list endpoint, capped per key | not in slice 1A (phase 3) |

## 8. Fixes made in 02-15 (carried items)

| Item | Disposition |
|---|---|
| Dialog scroll chaining | Fixed: `guardScroll` in `src/scripts/finder/dialogs.ts` cancels a `wheel` or `touchmove` the dialog or backdrop cannot take. Headless Chromium here already honours `overscroll-behavior: contain` on a dialog that fits (the page did not move with the guard off), so the e2e asserts the guard itself (a cancelled wheel event at 320x568, 320x300 and 1280x900) as well as the page position; with the guard disabled that assertion failed. WebKit ignores `overscroll-behavior` on a non-scrollable container, which is the case the guard exists for; the owner's iPhone check covers it. |
| Signed-in gate layout shift | Fixed at the root: `FinderLayout` preloads the italic Source Serif 4 face (`<slot name="head">` added to `Base.astro`), so the italic `.locked` line no longer re-wraps when the face arrives. The a11y ceiling is back to exactly 0. |
| "Country only" label | Fixed: `CardView.location.sameCountry`; a one-way card matched only in reverse in another country now reads "Different country" (`copy.finder.card.otherCountry`), "Country only" stays for the same country. Test in `test/disclose.test.ts`. |
| Dead code | Removed the unused `CITY_ATTRIBUTION` export. `tombstoneHash` is defined once (`src/lib/dal/account.ts`) and reused by 02-12 and 02-16; no duplicate remains. Exports used only by tests (the `handle*` handlers and their `*Deps` types, `stubSent`, `JOBS`, `searchCities`, score helpers) are the test seams the DAL and handler design depends on and stay. Repowise `get_dead_code` was not callable (MCP tools are not exposed to this agent; the CLI index is stale at `370fccd` and lists the GSD tooling), so a symbol-by-symbol grep over `src`, `test` and `scripts` replaced it. |
| Duplicate sign-in logic | Merged: `signin.ts` now uses `mountTurnstile` from `forms.ts` (same widget options, token lifecycle and 12 s wait); about 45 lines removed. |
| Privacy-text mismatches, city case folding | Recorded in section 6; no wording edited. |

## 9. Owner stops (still open)

Nothing below was done or attempted in this plan; none can be done without the owner's accounts or decisions.

1. **Mail provider and capacity:** choose the primary sender, create and set its token (`wrangler secret put QBOX_SEND_TOKEN` or the Cloudflare Email equivalent), verify SPF, DKIM and DMARC, request the Cloudflare Email daily quota; `MAIL_PRIMARY` and `MAIL_FALLBACK` are `stub` in `wrangler.jsonc`.
2. **Workers Paid** plan (cron, D1 limits and D1 Time Travel for the 30-day backup promise).
3. **Production Turnstile keys** (site key in the deploy config, secret via `wrangler secret put`); the test key is in `wrangler.jsonc` and the built pages.
4. **`wrangler login`, `d1 create`, migrations on the production D1, and the production city seed load** (README "City data").
5. **Secrets:** `BETTER_AUTH_SECRET`, `CURSOR_HMAC_KEY`, `TOMBSTONE_HMAC_KEY`, `BETTER_AUTH_URL` on https, `DISCORD_WEBHOOK_URL`, `MODERATOR_EMAILS`.
6. **WAF per-IP rules and budget alerts** (cost model in the README).
7. **Named moderators, the 24-hour review commitment, and Cloudflare Access in front of `/admin/*`.**
8. **Counsel:** replace `{CONTROLLER}` and `{GOVERNING_LAW}`, decide the Art 27 representatives, sign the Cloudflare and mail DPAs, settle the section 6 mismatches, set `legal.reviewed` and re-pin `LEGAL_SHA256`.
9. **Trademark** knockout search, **domain**, **legal entity**, and **art licences** (section 5).
10. **Deploy.** Never run in this phase.

## 10. Unresolved UI rows handed to the owner

- **WebKit device check:** `<datalist>` city typeahead, `showModal()` dialogs (including the new scroll guard on iOS), `:has()`, and OTP autofill on an iPhone over the LAN (no WebKit device in the sandbox).
- **The "Usually listens" label set** (`Usually listens` with the option labels in `src/config/site.ts`) and the D-14 amendment (the post-created message no longer promises an expiry reminder email; `test/finder-copy.test.ts` pins it).
- **Rendered look and feel** of every finder surface (the `impeccable shot` set, Task 3).
- 400% zoom wrap quality of the sub-nav and card footers (320 px is machine-checked; 400% is a backstop, not machine-checked).

## 11. Impeccable critique, audit, polish and harden (02-15)

**Method: single-context. This executor has no sub-agent tool, so Assessment A (design review) and B (detector) were run by one agent, A first, B after (`⚠️ DEGRADED: single-context (no sub-agent tool exposed)`). The orchestrator runs the isolated `impeccable-finish-reviewer` over the shots; treat its verdict as the independent one.** Surfaces seen rendered (the built site, a seeded states scenario, 390x844 and 1440x900): signed-out `/finder` (Persuade), `/finder/sign-in` (both steps), the gate (signed in, no post), the feed, `/finder/post` (create and edit), the request dialog, `/finder/requests` (pending and accepted), `/finder/settings` (Operate) and `/admin/reports` (Operate). `impeccable context` was run once; modes per the brief (preview and gate Persuade, the rest Operate).

**Detector (Assessment B), `impeccable detect --json` over `src/pages/finder`, `src/pages/admin`, `src/components/finder`, `src/layouts/FinderLayout.astro`:** 5 findings, all advisory, none a banned pattern.

| Finding | Where | Disposition |
|---|---|---|
| `border-radius: 2px` outside the radius scale (x2) | `.redact` in `EvidenceCard.astro`, `.bar` in `ConcealedCard.astro` | Fixed: `var(--radius-inner)` |
| `#000` outside the palette (x2) | `mask-image` gradients in `index.astro` and `ConcealedCard.astro` | False positive: an alpha mask, no colour is painted |
| `rgb(255 255 255 / 0.12)` outside the palette | inset 1px highlight in `index.astro` (line 439) | Left: DESIGN.md documents `.08` (tile) and `.22` (glass edge); `.12` is a one-off. P3, a DESIGN.md sidecar decision for the owner |

**Findings (Assessment A and the audit), by severity.** No P0. The P1s were fixed.

| ID | P | Where | Finding | Disposition |
|---|---|---|---|---|
| F1 | P1 | `EvidenceCard.astro`, `disclose.ts` | A one-way card matched only in reverse, in another country, read "Country only": a misleading state on the screen that decides whom to contact | Fixed (`location.sameCountry`, "Different country", unit test) |
| F2 | P1 | `dialogs.ts` (all dialogs) | A wheel or touch scroll over a dialog that fits, or its backdrop, can chain to the page behind (WebKit ignores `overscroll-behavior` on a non-scrollable container) | Fixed (`guardScroll`; e2e asserts the cancelled event; fails with the guard off) |
| F3 | P2 | gate, `ConcealedCard.astro` | Deterministic 9.8e-6 layout shift: the italic `.locked` line wrapped differently before the face loaded | Fixed at the root (italic serif preload on finder pages); the a11y ceiling is exactly 0 again |
| F4 | P2 | feed, 390x844 | The location filter panel (four options plus a button) sits above the results; the first card starts at the fold on a phone | Recorded, not changed: collapsing the filters into a disclosure changes markup the feed e2e and a11y flows drive; reasonable follow-up |
| F5 | P2 | `/finder/requests`, `/finder/settings`, `/admin/reports` | A centred reading column (36 to 56 rem) while the sub-nav sits on the 70 rem frame, so the h1 and the nav have different left edges at 1440 | Recorded: deliberate column widths per page in 02-13; owner can rule at the shot review |
| F6 | P2 | `/admin/reports` | "Report <id> <date>" runs together on one caption line | Fixed later by the finish-review batch (R7): id and time on two lines |
| F7 | P3 | `/finder/post` at 1440 | The two editor columns' "More clues" rows are 21 px apart because the left column carries the GeoNames credit | Recorded |
| F8 | P3 | `/finder/sign-in` step 2 | The 6-digit field (16 rem max, centred) is narrower than the button below it | Intentional (one input, never six boxes); recorded |
| F9 | P3 | feed card | The clue pips (filled, dashed) have no legend on the card itself; the legend lives in the signed-out "How to read a match" strip | Fixed later by the finish-review batch (R3): every pip now carries a visible label |

**Audit health (self-scored, 20 max): 16, Good.** Accessibility 4 (axe 0 serious or critical in four modes on 13 route-states, 48 px targets, Tab reach and focus indicators, reduced motion, eight widths 320 to 2560 with no sideways scroll and layout shift exactly 0). Performance 3 (487.67 KiB gzip bundle tripwire, layout shift 0; the italic preload adds one request on finder pages). Theming 3 (tokens throughout; one off-palette literal). Responsive 3 (F4 and F5; 400% zoom is not machine-checked). Implementation integrity 3 (coherent V3 system, detector advisories only).

**Polish and harden applied:** the P1 and P2 fixes above; the signin Turnstile logic merged into the shared helper (one implementation of the single-use token lifecycle); the unused export removed; the redaction bar radii on the token; the a11y gate tightened rather than loosened. Hardening checked, not changed: long values wrap at 320 (a11y clipping check), 500-character details (admin flow), errors keep focus and `aria-describedby` (signin and editor flows), no storage and no inline script or style (smoke). No new font, colour token, type size or glass level was added.


**Isolated finish review (the `impeccable-finish-reviewer`, run over the 39 shots before the owner saw them).** It found eight items worth fixing, all inside the V3 system. They were fixed in commit `253036c`; the gate chain and all 12 surfaces at both viewports were re-run on the fixed tree (the earlier shot set is kept under `.impeccable/review/02-15/prefix2/`).

| ID | P | Where | Finding | Fix |
|---|---|---|---|---|
| R1 | P1 | every `.label` in the finder and `/admin/reports` | `global.css` sets labels at 500, 12px; UI-SPEC wants Caption 600, 14px, tracked 0.12em | `main .label` in `finder.css` (`font: 600 var(--fs-caption)/1.5`); `global.css` untouched, so the home and `/remove` keep their labels |
| R2 | P1 | `.btn`, `.chip`, `.textlink` in the finder | 1rem at 500 or 600; UI-SPEC wants Body size at 600 for controls | `main :is(.btn, .chip, .textlink)` at `--fs-body`, 600; inline links in running text are plain `<a>` and stay 400 |
| R3 | P1 | clue pips on the card | The label was screen-reader only, so a lone dashed square read as an unchecked checkbox (UI-SPEC and DESIGN.md: each pip has a text label) | The row label is visible (Caption 600, tracked); only `: {word}` stays `sr-only`; the label sets the pip width, the swatch stays 30px |
| R4 | P2 | `/finder/sign-in` code step | The email step's lede stayed under the "Check your email" h1 | `signin.ts` hides `[data-lede]` with the h1 swap and restores it on "Use a different email" |
| R5 | P2 | editor "More clues" | The summary had no chevron | The evidence-card chevron rules moved to one shared rule in `finder.css`, applied to `.clues` too |
| R6 | P2 | `/finder/post` at 1440 | Two unequal panels (`align-items: start`) and full-width contact inputs | Grid `align-items: stretch`; contact fields capped at 32rem from 60rem |
| R7 | P3 | `/admin/reports` tile | id and time run together; country shown as a code; status and count as loose sentences | Id and time on two lines; full country names (`Intl.DisplayNames`, as the card does); status and count as `dt`/`dd` pairs in the label style (`countLabel` replaces the `count` function) |
| R8 | P3 | card evidence, editor | "1 agree with you" did not agree with the count; the draft note sat beside the submit button | Verbs follow the count (`agrees`, `differs`); the draft note moved to the form head next to the publish note |

**Left as the owner's taste calls (not changed, listed for the shot review):** the 390 hero plate alignment; the dot icons shared across card states; Settings repeating the footer links; the filter legend set in Title size.
