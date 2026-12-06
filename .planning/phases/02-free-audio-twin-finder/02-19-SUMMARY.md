---
phase: 02-free-audio-twin-finder
plan: 19
subsystem: api
tags: [scoring, haversine, vitest, benchmark, geonames]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-07 src/lib/score.ts (haversineKm, cityAgrees, compareClues, scoreCandidate, compareRanked); 02-16 CITY_RADIUS_KM"
provides:
  - "scripts/bench-score.mjs: 20,000-fixture scorer benchmark on the real score.ts, exits non-zero at or above 250 ms median"
  - "test/score.test.ts: one test per D-08 scoring edge (21 tests)"
  - "score.ts boundary fix: a point exactly on the radius agrees"
affects: [02-14, 02-22]

actuals:
  tokens: 9000
  tasks: 2
  commits: 3
plan_head_before: 52ed73543112ce8b1b9e9905d12b855f5bf95e25
plan_head_after: 144d2be7114647b52bc62669d56e993f7cd63798

tech-stack:
  added: []
  patterns:
    - "score.ts stays import-free erasable TypeScript so Node type stripping runs it; the benchmark proves it on every change"

key-files:
  created:
    - scripts/bench-score.mjs
    - test/score.test.ts
  modified:
    - src/lib/score.ts

key-decisions:
  - "Radius comparison gets a 1e-6 km (1 mm) tolerance: a point constructed exactly 60 km along a meridian measures 60.00000000000007 km in float haversine and was wrongly rejected. 60.1 km still does not agree"
  - "Scoring weights from 02-07 untouched"
  - "The default radius literal 60 stays in score.ts (it cannot import CITY_RADIUS_KM); test/score.test.ts pins that the two agree at 60.0 and 60.1 km"

requirements-completed: [FIND-03]

coverage:
  - id: D1
    description: "City agreement boundary: Barcelona to Badalona 10.0 km agrees; 60.0 km agrees; 60.1 km does not; default radius equals CITY_RADIUS_KM"
    requirement: FIND-03
    verification:
      - kind: unit
        ref: "test/score.test.ts#a point 60.0 km away agrees"
        status: pass
      - kind: unit
        ref: "test/score.test.ts#a point 60.1 km away does not agree"
        status: pass
      - kind: unit
        ref: "test/score.test.ts#the default radius equals CITY_RADIUS_KM"
        status: pass
    human_judgment: false
  - id: D2
    description: "Same geoname id agrees without coordinates; free text agrees only with equal NFKD/accent/case-normalised free text, never with a GeoNames city"
    requirement: FIND-03
    verification:
      - kind: unit
        ref: "test/score.test.ts#free text agrees with equal normalised free text: case, accent, width and spacing"
        status: pass
      - kind: unit
        ref: "test/score.test.ts#free text never agrees with a GeoNames city, even with the same name"
        status: pass
    human_judgment: false
  - id: D3
    description: "Tiers (mutual, one-way, country only), clue statuses, and the total order tier, score, newest, id"
    requirement: FIND-03
    verification:
      - kind: unit
        ref: "test/score.test.ts#sorting any permutation gives one order"
        status: pass
    human_judgment: false
  - id: D4
    description: "Scorer handles 20,000 fixtures with a median far under 250 ms"
    verification:
      - kind: command
        ref: "node scripts/bench-score.mjs"
        status: pass
    human_judgment: false

duration: 8 min
completed: 2026-12-06
status: complete
---

# Phase 2 Plan 19: Scoring edge cases and benchmark Summary

**Every D-08 scoring edge is pinned by a test, one real boundary bug (exactly 60.0 km rejected by float error) is fixed, and the scorer takes about 25 ms for 20,000 candidates.**

## Benchmark

`node scripts/bench-score.mjs` (Node v26.13.1, median of 20 runs after a warm-up, 20,000 seeded fixtures, ceiling 250 ms):

| Run | Median | Min | Max |
| --- | --- | --- | --- |
| Tracer (before the fix) | 27.6 ms | 21.9 ms | 35.7 ms |
| After the fix | 25.1 ms | 20.8 ms | 28.3 ms |

That is roughly ten times under the ceiling for four times the capped 5,000-row pool (T-02-37 mitigated).

## TDD

- **RED** (`a174ef6`): `test/score.test.ts`, 21 tests, 2 failed on the planned assertion. Evidence classified `RED_EVIDENCE_OK` (target `a point 60.0 km away agrees`, TAP, exit 1). Semantic assessment: the target ran and failed on the boundary assertion, not a load or fixture fault. A point built exactly 60 km north measures 60.00000000000007 km in float haversine, so `<= 60` rejected it. The second failure (`the default radius equals CITY_RADIUS_KM`) is the same boundary through `scoreCandidate`.
- **GREEN** (`144d2be`): `cityAgrees` compares against `radiusKm + 1e-6`. 36 tests pass across score and feed; the whole suite is 368 passing; `astro check` has 0 errors.
- **REFACTOR:** none.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Point exactly on the city radius was rejected**
- **Found during:** Task 2 (RED)
- **Issue:** float error made 60.0 km measure 60.00000000000007 km, against the plan's "60.0 km agrees".
- **Fix:** 1 mm tolerance in `cityAgrees`.
- **Files modified:** src/lib/score.ts
- **Commit:** 144d2be

**Total deviations:** 1 auto-fixed (1 bug). **Impact:** none on weights or ordering; only a measure-zero boundary changes.

## Issues Encountered

None.

## Notes for the orchestrator

- **Free-text normaliser limit (flagged, not changed):** the shared normaliser (`normalizeCity` in `src/lib/cities.ts`, mirrored by `scripts/seed-cities.py` and `test/fixtures/city-norm.json`) is NFKD, strip marks, lowercase. That covers accent, case, width and spacing (tested), but not full Unicode case-fold, so `Straße` and `STRASSE` stay different. Changing it means changing the Python seed and the shared fixture, so it is outside this plan.
- **Known 02-10 limit still open (not touched):** a one-way card that matches only in the reverse direction can read "Country only" even when its country differs from the viewer's twin country, because `CardView` has no field to tell these apart. This plan changed neither `CardView` nor `EvidenceCard.astro`, so it is left flagged here for the plan that owns the feed UI.
- No Impeccable reviewer agents were requested by this plan.

## Known Stubs

None.

## Threat Flags

None.

## Self-Check: PASSED

- scripts/bench-score.mjs, test/score.test.ts, this file: present.
- Commits c879562, a174ef6, 144d2be: ancestors of HEAD.
