---
phase: 02-free-audio-twin-finder
plan: 05
subsystem: data
tags: [geonames, d1, cities, typeahead, rate-limit, hmac, vitest]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-16 vitest bindings (OTP_IP etc. ratelimits, TOMBSTONE_HMAC_KEY); this plan touches none of its files"
provides:
  - "scripts/seed-cities.py: GeoNames cities15000 download, validation, SQL and countries.ts generator (--write, --check, --self-check)"
  - "migrations/0005_cities.sql: cities STRICT table and (cc, name_norm) index"
  - "src/lib/cities.ts: normalizeCity, searchCities (max 8, by population), lookupCity, handleCities, CITY_ATTRIBUTION"
  - "src/config/countries.ts: generated COUNTRIES, isCountry, countryName (252 countries)"
  - "GET /api/finder/cities?cc=&q= public endpoint"
  - "migrations/0003_limits.sql and src/lib/limits.ts: rate_counter table, hit, count, burst, counterKey, windowStart"
affects: [02-02, 02-04, 02-07, 02-08, 02-09, 02-11]

actuals:
  tokens: 11000
  tasks: 3
  commits: 5
plan_head_before: be123d87629b7a8a289caac403553ad1a6d8267d
plan_head_after: ffd9c2bdf1ef23402afd6f0f17c377702ab17146

tech-stack:
  added: []
  patterns:
    - "Python and TypeScript share one normaliser, pinned by test/fixtures/city-norm.json"
    - "Seed data generated into ignored .wrangler/seed/, only the generator is committed"
    - "Exact hour/day caps are one conditional upsert on rate_counter; the binding is burst only"

key-files:
  created:
    - scripts/seed-cities.py
    - migrations/0005_cities.sql
    - migrations/0003_limits.sql
    - src/config/countries.ts
    - src/lib/cities.ts
    - src/lib/limits.ts
    - src/pages/api/finder/cities.ts
    - test/cities.test.ts
    - test/limits.test.ts
    - test/fixtures/city-norm.json
  modified:
    - README.md

key-decisions:
  - "windowStart returns the plan's no-millisecond form (2026-12-06T13:00:00Z), not toISOString()'s .000Z"
  - "Region labels with the brand mark are set to NULL rather than dropping the city; a city whose own name has it is dropped"
  - "cc=es (lower-case) is accepted because handleCities upper-cases before the allow-list; only unknown codes get 400"

requirements-completed: [FIND-01, ABUSE-01]

coverage:
  - id: D1
    description: "Reproducible GeoNames seed: 34,267 rows load into local D1 and a prefix lookup returns Barcelona"
    requirement: FIND-01
    verification:
      - kind: integration
        ref: "python3 -I scripts/seed-cities.py --self-check && --write && --check; wrangler d1 execute DB --local (CITIES TRACER OK)"
        status: pass
    human_judgment: false
  - id: D2
    description: "Accent- and case-insensitive prefix search capped at 8 by population; Python and TS normalise identically"
    requirement: FIND-01
    verification:
      - kind: unit
        ref: "test/cities.test.ts#searchCities, #normalizeCity (fixture)"
        status: pass
    human_judgment: false
  - id: D3
    description: "Public /api/finder/cities validates cc, returns [] for short q, attribution in README"
    requirement: FIND-01
    verification:
      - kind: unit
        ref: "test/cities.test.ts#handleCities"
        status: pass
    human_judgment: false
  - id: D4
    description: "Exact D1 counters: max calls per window, parallel edge admits exactly one, HMAC-keyed counter keys"
    requirement: ABUSE-01
    verification:
      - kind: unit
        ref: "test/limits.test.ts#hit, #counterKey, #burst"
        status: pass
    human_judgment: false

duration: 40min
completed: 2026-12-06
status: complete
---

# Phase 02 Plan 05: GeoNames city seed, lookup endpoint and shared D1 counters Summary

**Reproducible GeoNames cities15000 seed (34,267 rows, no alternate names) with an accent-insensitive prefix lookup capped at 8, a public `/api/finder/cities` endpoint, and the exact D1 hour/day counters (`limits.ts`) every later limit shares.**

## Performance

- **Duration:** about 40 min
- **Tasks:** 3 (1 tracer, 2 TDD)
- **Files:** 10 created, 1 modified
- **Commits:** 5 (1 tracer feat, 2 RED test, 2 GREEN feat)

## Accomplishments

- `scripts/seed-cities.py` (stdlib, `python3 -I`) downloads `cities15000.zip`, `countryInfo.txt` and `admin1CodesASCII.txt` from `download.geonames.org` into a fresh `.wrangler/seed/download/`, reads only the `cities15000.txt` zip member in memory, never reads column 3 (alternate names), drops rows with the brand mark (NFKC and case folded) or an unknown country, and writes `.wrangler/seed/cities.sql` (200-row INSERTs, quotes doubled) plus `src/config/countries.ts`. `--check` re-parses the SQL (country, coordinate range, mark, `name_norm` equals `norm(name)`, statement count, at least 30,000 rows). `--self-check` plants a quote, a mark in plain and fullwidth spelling, an unknown country, a 29,999-row set, a bad latitude, and round-trips the shared fixture.
- Local D1 holds the seed; the tracer query for prefix `barc` in ES returns Barcelona.
- `searchCities` normalises q like the seed does, returns `[]` under 2 code points, and runs one bound range query with `LIMIT 8` ordered by population.
- `handleCities` allow-lists `cc` through `isCountry`, answers 400 `bad_request` otherwise, 200 `{ ok, cities: [{ id, name, region }] }` with `application/json` and `nosniff`, and 500 `server_error` logging only `e.name`.
- `limits.ts`: `hit` is the single conditional upsert from Pattern 6 (`meta.changes === 1`), `count`, `windowStart`, `burst` (binding success flag, key unchanged), `counterKey` (`kind:` plus 32 hex of HMAC-SHA256 over `rl:` + raw). The parallel-edge test admits exactly one of two calls.

## Provenance (T-02-22)

Downloaded 2026-12-06 from https://download.geonames.org/export/dump/:

| File | Bytes | sha256 |
| ---- | ----- | ------ |
| cities15000.zip | 3,370,295 | a5ba722403370455529583fb7c92444cb53a033a2355cb43c491731b2bcb3cea |
| countryInfo.txt | 32,112 | 79f8f59ea01cbb40438bf1856dd6c2ff201f03f8fc72d0530b2646aaf603ef04 |
| admin1CodesASCII.txt | 151,571 | 2e4867f5397acb056ea26377601b57af37cb4c81399770225018e9e439e91ad3 |

Result: 34,267 city rows (nothing dropped by the mark or country filters), 252 countries. GeoNames updates daily, so these hashes are recorded, not pinned.

## Task Commits

1. Task 1 (tracer): `bcdb1b2` feat, seed, migration 0005, cities.ts, countries.ts, fixture, tests. Tracer re-verified end to end before expansion (CITIES TRACER OK, `BRAND OK`).
2. Task 2: `70e541a` test (RED), `07e9143` feat (GREEN).
3. Task 3: `26fcbdf` test (RED), `ffd9c2b` feat (GREEN).

## TDD notes

- Task 2 RED: 8 `handleCities` tests failed with `TypeError: handleCities is not a function` (the function did not exist yet); GREEN: 21/21 pass.
- Task 3 RED: the RED commit carries the migration and a wrong-on-purpose stub of `limits.ts`, so all 6 tests failed on assertions (for example `[false,false,false,false]` against `[true,true,true,false]`); GREEN: 6/6 pass.
- `workflow.tdd_mode` is not enabled in `.planning/config.json` and the plan type is `execute`, so the `tdd-red-evidence` classifier was not run; RED evidence is the failing vitest output above.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Test fixtures collided with the query under test**
- **Found during:** Task 2 GREEN
- **Issue:** My `Bar{a..j}town` fixtures also match the prefix `barc` (Barctown), so the "one city for barc" assertion saw two.
- **Fix:** The assertion queries `barce`; a mistaken `cc=es` rejection case became `cc=zz` (the plan says lower-case unknown, and a valid lower-case code is upper-cased).
- **Files modified:** test/cities.test.ts
- **Commit:** 07e9143

**Total deviations:** 1 auto-fixed (1 test bug). **Impact:** none on shipped code.

### Notes

- The plan lists `windowStart` example output without milliseconds; implemented that way.
- Repowise MCP tools were not callable in this executor, so `get_risk` and `get_change_risk` were not run (all touched files were new except README and the cities test, which only this plan edits). The Repowise index was already stale (370fccd).
- The plan names no Impeccable reviewer agent for this plan; nothing to hand the orchestrator.

## Authentication Gates

None. The remote city load (`wrangler d1 execute DB --remote --file .wrangler/seed/cities.sql`) is an owner step after `wrangler login` and `d1 create`; it is in the README and in `user_setup`.

## User Setup Required

Cloudflare D1 production seed load (owner stop): see README "City data". No file written (no secrets involved).

## Verification

- `python3 -I scripts/seed-cities.py --self-check`, `--write`, `--check`: `CITIES OK` each.
- `npx vitest run`: 9 files, 116 tests pass (cities 21, limits 6).
- `npx astro check`: 0 errors, 0 warnings.
- `bash scripts/check-brand.sh`: `BRAND OK`.
- `git ls-files .wrangler` and `git status --porcelain .wrangler`: empty (generated files stay ignored); `grep -c alternatenames scripts/seed-cities.py` is 0.

## Known Stubs

None.

## Threat Flags

None beyond the plan's register: the new public read-only endpoint is T-02-20/T-02-21 (bound parameters, allow-listed cc, capped at 8 rows).

## Next Phase Readiness

Ready for the next plan. 02-02, 02-04, 02-07 and 02-08 can import `hit`, `count`, `burst`, `counterKey`, `windowStart`; 02-07 and 02-09 can import `lookupCity`, `searchCities`, `normalizeCity`, `countryName`, `isCountry`. The cities table is empty in test (fixtures insert their own rows) and remote until the owner loads the seed.

## Self-Check: PASSED

All ten created files exist; commits bcdb1b2, 70e541a, 07e9143, 26fcbdf, ffd9c2b are ancestors of HEAD.
