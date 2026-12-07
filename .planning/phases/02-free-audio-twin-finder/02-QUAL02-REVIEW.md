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

<!-- gsd:write-continue -->
