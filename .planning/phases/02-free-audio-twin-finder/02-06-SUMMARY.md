---
phase: 02-free-audio-twin-finder
plan: 06
subsystem: legal
tags: [privacy, terms, dpia, gdpr, copy-freeze, check-glass-css]

requires:
  - phase: 02-free-audio-twin-finder
    provides: finder constants (02-01, 02-04), copy deck (02-17)
provides:
  - finder privacy notice and terms drafts rendered from finder.ts constants
  - consentVersion 2026-12-v2 and updatedAt 2026-12-06
  - rule 9 sha256 pin of legal-text.ts (LEGAL_SHA256)
  - docs/finder-dpia.md draft with owner and counsel items
  - DATA-01 amended to 30-day backups
  - 02-copy-baseline.json, the phase 02 copy-freeze baseline
affects: [02-11 retention jobs, 02-15 phase-close gates, 02-22 static page gate]

plan_head_before: 622ed44ceb603b7fcf6a6c94ffaddf152abc288f
plan_head_after: b694c108361c08dfa09723ac94a61e349d026f95

actuals:
  tokens: 14000
  tasks: 3
  commits: 3

tech-stack:
  added: []
  patterns:
    - "Legal text interpolates retention numbers from src/config/finder.ts, asserted by test/legal.test.ts"
    - "legal-text.ts is pinned by sha256 in check-glass-css rule 9; any edit re-pins deliberately"

key-files:
  created:
    - test/legal.test.ts
    - docs/finder-dpia.md
    - .planning/phases/02-free-audio-twin-finder/02-copy-baseline.json
  modified:
    - src/config/legal-text.ts
    - src/config/site.ts
    - src/config/finder.ts
    - test/copy-frozen.test.ts
    - test/waitlist.test.ts
    - scripts/check-glass-css.sh
    - .planning/REQUIREMENTS.md

key-decisions:
  - "Compared against the 01.2 copy baseline, not 01.1, for the pre-record check, because 01.2 redesigned the home page and the 01.1 baseline is stale for /"
  - "Added RATE_COUNTER_DAYS, CARD_VIEW_DAYS, OUTBOX_SENT_DAYS and BACKUP_DAYS to finder.ts so every retention number in the text has one source"

requirements-completed: [LEGAL-01, DATA-01]

coverage:
  - id: D1
    description: "Built /privacy and /terms describe the finder (data, bases, processors, transfers, retention, rights, cookie, terms) with numbers taken from finder.ts"
    requirement: LEGAL-01
    verification:
      - kind: unit
        ref: "test/legal.test.ts"
        status: pass
      - kind: automated_ui
        ref: "grep toolify.session_token and 2026-12-v2 in dist/client/privacy/index.html"
        status: pass
    human_judgment: true
    rationale: "Legal adequacy of the drafts is counsel's call (owner stop)"
  - id: D2
    description: "Consent version bumped, waitlist consent and error wording unchanged, drafts stay drafts"
    requirement: LEGAL-01
    verification:
      - kind: unit
        ref: "test/copy-frozen.test.ts, test/legal.test.ts#stays a draft"
        status: pass
      - kind: other
        ref: "bash scripts/check-predeploy.sh exits 1 naming {CONTROLLER} and {GOVERNING_LAW}"
        status: pass
    human_judgment: false
  - id: D3
    description: "Rule 9 keeps form.ts and _headers frozen and pins legal-text.ts by sha256"
    requirement: LEGAL-01
    verification:
      - kind: other
        ref: "bash scripts/check-glass-css.sh prints GLASS CSS OK"
        status: pass
    human_judgment: false
  - id: D4
    description: "DPIA draft with owner and counsel items; DATA-01 says 30 days"
    requirement: DATA-01
    verification:
      - kind: other
        ref: "grep checks from the task 2 verify command (DPIA OK)"
        status: pass
    human_judgment: true
    rationale: "DPIA content needs counsel review"
  - id: D5
    description: "Phase 02 copy-freeze baseline recorded; the previous baseline differs only on /privacy and /terms"
    verification:
      - kind: other
        ref: "copy-freeze --check with 01.2 baseline on /,/remove,/404, then with the 02 baseline on all five pages"
        status: pass
    human_judgment: false

duration: 9min
completed: 2026-12-06
status: complete
---

# Phase 02 Plan 06: Finder legal drafts, DPIA and re-recorded copy baseline Summary

**Finder privacy and terms drafts rendered from finder.ts retention constants, consent v2, a sha256 pin on legal-text.ts, a DPIA draft, DATA-01 at 30 days and a new phase 02 copy-freeze baseline.**

## Performance

- **Duration:** about 9 min
- **Completed:** 2026-12-06
- **Tasks:** 3
- **Files modified:** 10

## Accomplishments

- Privacy text covers the finder: data collected, lawful bases (contract, legitimate interests, legal obligation), processors (Cloudflare, Qboxmail, Discord with no personal data), US transfers under DPF and SCCs, retention (60 days visible, 30 days to deletion, 12 months inactivity, 30-day tombstone, counters eight days, card views two days, backups 30 days), the one session cookie and rights (self-serve deletion, data request within one month). Terms add the finder, conduct and moderation sections.
- `{CONTROLLER}`, `{GOVERNING_LAW}`, the draft-for-counsel note and `legal.reviewed: false` are untouched, and `check-predeploy.sh` still exits 1.
- Rule 9 now freezes `form.ts` and `_headers` against the phase base and pins `legal-text.ts` to `LEGAL_SHA256` (047bf22f...b68e9e9 at commit 0f1a05b).
- `docs/finder-dpia.md` lists the data inventory, risks mapped to controls and plans, and the owner and counsel items.

## Task Commits

1. **Task 1: privacy and terms text, consent v2, rule 9 re-pin** - `0f1a05b` (feat)
2. **Task 2: DPIA draft and DATA-01 amendment** - `13a2df0` (docs)
3. **Task 3: phase 02 copy-freeze baseline** - `b694c10` (test)

## Decisions Made

- The privacy text claims retention jobs that plan 02-11 builds (cron jobs are empty today). The text matches the plan, so 02-11 must enforce every number or the text must change.
- The privacy text names Cloudflare Email Sending and Qboxmail as senders, per the plan's flagged assumption; it changes if the owner picks another provider.

## Deviations from Plan

**1. [Rule 3 - Blocking] Pre-record copy check used the 01.2 baseline**
- **Found during:** Task 3
- **Issue:** the plan's `--check --routes /,/remove,/404` against the default 01.1 baseline fails on `/`. The 01.2 phase redesigned the home page, so the 01.1 baseline has been stale for `/` since then. The failure is not caused by this plan.
- **Fix:** ran the same check against `01.2-copy-baseline.json`. `/`, `/remove` and `/404` pass, and `/privacy` and `/terms` differ only on legal text, as the plan intends. Then recorded the 02 baseline.
- **Files modified:** none beyond the plan
- **Verification:** `COPY FROZEN OK (3 pages, 139 items)` then `COPY FROZEN OK (5 pages, 274 items)` against the 02 baseline
- **Committed in:** b694c10

**2. [Rule 2 - Missing critical] Retention constants added to finder.ts**
- **Found during:** Task 1
- **Issue:** the plan wants every retention number produced from finder.ts constants, but eight days, two days, seven days and the 30-day backup window had no constant.
- **Fix:** added `RATE_COUNTER_DAYS`, `CARD_VIEW_DAYS`, `OUTBOX_SENT_DAYS`, `BACKUP_DAYS`.
- **Files modified:** src/config/finder.ts
- **Committed in:** 0f1a05b

**3. [Rule 3 - Blocking] test/waitlist.test.ts pinned the old consent version**
- **Found during:** Task 1
- **Fix:** updated the literal to `2026-12-v2` (the file says to do so on a bump).
- **Files modified:** test/waitlist.test.ts
- **Committed in:** 0f1a05b

**Total deviations:** 3 auto-fixed (1 Rule 2, 2 Rule 3). **Impact:** none on scope.

## Issues Encountered

- The 02 baseline was recorded now, as the plan specifies, but later plans that add copy to the five static pages must re-record it. Plan 02-22 states the home text stays unchanged.
- Repowise MCP tools were not callable here, so `get_risk` was not run on `site.ts` and `check-glass-css.sh`. Every importer of `legal` was checked by grep instead (only `waitlist.ts` writes the version).
- Impeccable reviewer agents are not part of this plan; no agent run is needed.

## Known Stubs

None.

## Threat Flags

None.

## User Setup Required

Owner stop, counsel: replace `{CONTROLLER}` and `{GOVERNING_LAW}`, decide Art 27 representatives, sign the Cloudflare and Qboxmail DPAs, then set `legal.reviewed` true and re-pin `LEGAL_SHA256`. Listed in `docs/finder-dpia.md` section 6.

## Next Phase Readiness

Ready for the remaining wave 3 plans. 02-11 must enforce the retention windows quoted in the text, and 02-15 must re-pin `LEGAL_SHA256` if its fix batch touches `legal-text.ts`.

## Self-Check: PASSED

Created files exist (test/legal.test.ts, docs/finder-dpia.md, 02-copy-baseline.json), commits 0f1a05b, 13a2df0 and b694c10 are on the branch, `npx vitest run` passes (244 tests), `npm run check` shows 0 errors, `check-glass-css.sh` prints GLASS CSS OK, `check-brand.sh` prints BRAND OK, and `check-predeploy.sh` exits 1.

---
*Phase: 02-free-audio-twin-finder*
*Completed: 2026-12-06*
