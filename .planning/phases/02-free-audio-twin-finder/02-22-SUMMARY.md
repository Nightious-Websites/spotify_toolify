---
phase: 02-free-audio-twin-finder
plan: 22
subsystem: ui
tags: [astro, ssr, preview, gate, concealed-cards, scroll-driven-motion, playwright, axe-core, art-crops]

requires:
  - phase: 02-free-audio-twin-finder
    provides: "02-07 getPreview and getFinderState; 02-10 Sprite, feed page, seedPosts; 02-03 FinderLayout and the runner; 02-18 livePreviewWhere"
provides:
  - "Signed-out /finder: the Persuade preview (four chapters, ev-cover header plate, three concealed cards, legend tile, gate chapter on the sw-ember band), indexable with a canonical link"
  - "Signed-in without a live post: the gate (no-post and expired variants) with the post CTA and the same concealed cards, static; the feed is never rendered"
  - "ConcealedCard.astro (props: handle, postedHoursAgo, swirl)"
  - "ROUTE_ART['/finder'] (108 KB of the 150 KB route budget)"
  - "The home page on the shared <Sprite /> and every keyframe it scoped now in global.css"
  - "scripts/e2e/preview.cjs: sentinel leak probe, axe, 0-3 post states, gate, reduced-motion, still-element and no-loop checks, home copy-freeze"
affects: [02-23, phase-02 verification, impeccable review]

actuals:
  tokens: 60000
  tasks: 2
  commits: 2
plan_head_before: ff1d9c19b829b6286a1d0018b8ded0140245933b
plan_head_after: 4a261131de8024c28c5da2402a29a036eee2a879

tech-stack:
  added: []
  patterns:
    - "Preview and gate render only PreviewCard (handle, hour); the four rows of a concealed card are identical static aria-hidden markup"
    - "Page motion lives in global.css under the reduced-motion and animation-timeline guards, scoped by a .pv root so the signed-in gate stays static"

key-files:
  created:
    - src/components/finder/ConcealedCard.astro
    - scripts/e2e/preview.cjs
  modified:
    - src/pages/finder/index.astro
    - src/pages/index.astro
    - src/styles/global.css
    - scripts/art-crops.py

key-decisions:
  - "The ember band on the preview is 20rem tall, not the home's 28rem: at 28rem it reached up behind the deck line above the panel and cut its contrast"
  - "Concealed card swirls carry data-art-palette (ink, iris, dusk): stacked full-width on phones they count as full-bleed art in the stripes gate"
  - "The signed-in gate heads its cards with the preview h2 ('Recent posts, clues hidden') so the card h3s do not skip a level"
  - "Only @keyframes moved to global.css; the @property registrations for the hero field stay in the home page, which is their only user"

patterns-established:
  - "preview.cjs parks live posts by shifting published_at +100 years and restores them in a finally, so one flow can control the preview population on the runner's shared D1"

requirements-completed: [FIND-02, FIND-03, QUAL-01]

coverage:
  - id: D1
    description: "Signed-out /finder shows exactly three concealed cards (or fewer, or the empty tile) holding only a handle, a posted line, fixed labels and the lock line"
    requirement: FIND-02
    verification:
      - kind: e2e
        ref: "node scripts/finder-e2e.cjs --only signin,preview (FLOW OK preview: checkCards at 3, 2, 1, 0 posts)"
        status: pass
    human_judgment: false
  - id: D2
    description: "No seeded city, genre, song, artist or contact value reaches the HTML, any attribute or the visible text of the preview or the gate (D-09)"
    requirement: FIND-02
    verification:
      - kind: e2e
        ref: "scripts/e2e/preview.cjs noSentinel (preview 1280/390/320, 2/1/0 posts, gate no-post and expired)"
        status: pass
    human_judgment: false
  - id: D3
    description: "The preview is indexable (canonical link, no noindex meta or header); the gate is noindex and no-store"
    requirement: FIND-03
    verification:
      - kind: e2e
        ref: "scripts/e2e/preview.cjs signedOut and gate"
        status: pass
    human_judgment: false
  - id: D4
    description: "Signed in without a live post, /finder is the gate (no-post and expired) with the post CTA, four sub-nav links, the same concealed cards and no feed"
    requirement: FIND-03
    verification:
      - kind: e2e
        ref: "scripts/e2e/preview.cjs gate"
        status: pass
    human_judgment: false
  - id: D5
    description: "D-24 motion: nothing runs under reduced motion; with motion on the h1, header plate, LCP image, glass panel and their ancestors never animate and nothing loops"
    requirement: QUAL-01
    verification:
      - kind: e2e
        ref: "scripts/e2e/preview.cjs motion"
        status: pass
    human_judgment: false
  - id: D6
    description: "Home page on <Sprite />, keyframes in global.css, visible text unchanged, static pages unharmed"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "python3 -I scripts/copy-freeze.py --check --baseline 02-copy-baseline.json (COPY FROZEN OK); bash scripts/check-glass-css.sh (GLASS CSS OK); bash scripts/glass-suite.sh --wave B (GLASS SUITE OK)"
        status: pass
    human_judgment: false
  - id: D7
    description: "Planned crops: six, each once, six families, 108 KB of the 150 KB route budget; layout-stripes (families 3) and glass-layout on /finder"
    requirement: QUAL-01
    verification:
      - kind: other
        ref: "python3 -I scripts/art-crops.py --check; layout-stripes.cjs --routes /finder --families 3 (STRIPES OK); glass-layout.cjs --routes /finder (LAYOUT OK)"
        status: pass
    human_judgment: false
  - id: D8
    description: "Look and persuasion of the preview and gate (hierarchy, card art, ember band, tone) at 1440, 390 and 320"
    requirement: QUAL-01
    verification: []
    human_judgment: true
    rationale: "Visual quality is the owner's impeccable shot review; the executor only inspected full-page screenshots at 1440 and 390"

duration: 45min
completed: 2026-12-07
status: complete
---

# Phase 2 Plan 22: Signed-out preview and the post-less gate Summary

**Persuade preview at /finder (three concealed cards, legend, ember gate panel) and the static gate for viewers without a live post, leak-free by construction (a handle and an hour are the only post data), with the home page moved onto the shared sprite and keyframes.**

## Performance

- **Duration:** about 45 min
- **Completed:** 2026-12-07T00:39Z
- **Tasks:** 2
- **Files modified:** 6 (2 created)

## Accomplishments
- `ConcealedCard.astro` takes only `handle`, `postedHoursAgo` and `swirl`; its four rows share one drawn bar and are `aria-hidden`, so no clue, even its existence, can reach the page.
- `/finder` signed out: four chapters on `.wrap` (opener with the LCP `ev-cover` plate, recent posts with the `sw-reverb` art card and three cards, how-to-read legend tile, gate chapter with a glass-2 panel over the `sw-ember` band). It has one h1, a canonical link and no noindex; zero posts gives the empty tile with the CTA, a thrown load the error tile with a reload link.
- Signed in without a post: the gate (no-post and expired variants) with `Write your post` or `Post again`, all four sub-nav links, the same three concealed cards static, no feed.
- Home page renders `<Sprite />` and its twelve scoped keyframes now live in `global.css` unchanged; preview motion (cards settle, swirls pan and swell, handle and rows rise, legend rows rise, ember band rises, gate panel children rise) sits in the same guards under a `.pv` root.
- `preview.cjs` runs the sentinel probe over the page, every attribute and visible text, axe at 1280, 390 and 320, the 3/2/1/0 post states, both gate variants, reduced motion (`document.getAnimations()` empty), still-element and no-loop checks, then the home copy-freeze.

## Task Commits

1. **Task 1: Tracer, three concealed cards and nothing identifiable** - `fb99324` (feat). It also carries the gate render, because both states share the page; Task 2 added the e2e for it.
2. **Task 2: Gate states, shared sprite, motion consolidation** - `4a26113` (feat)

**Plan metadata:** the docs commit that follows this file.

## Files Created/Modified
- `src/components/finder/ConcealedCard.astro` - the concealed story card
- `src/pages/finder/index.astro` - preview and gate states beside the feed
- `src/pages/index.astro` - `<Sprite />` in place of the inline svg; keyframes removed
- `src/styles/global.css` - the moved keyframes and the preview motion
- `scripts/art-crops.py` - `ROUTE_ART['/finder']`
- `scripts/e2e/preview.cjs` - the rendered flow

## Decisions Made
See key-decisions. The art manifest needed no change (all six crops already exist); `--manifest` produced an identical file.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 1 - Bug] Gate deck text sat on the ember band**
- **Found during:** Task 1 (full-page screenshot review)
- **Issue:** at the home's 28rem the band reached behind the deck above the panel, cutting its contrast
- **Fix:** band height 20rem on the preview
- **Files modified:** `src/pages/finder/index.astro`
- **Committed in:** `fb99324`

**2. [Rule 1 - Bug] Stripes gate failed at 320 and 390 for the card swirls**
- **Found during:** Task 2 (layout-stripes on /finder)
- **Issue:** stacked full-width swirls counted as full-bleed art without a palette
- **Fix:** `palette` on the card swirls
- **Files modified:** `src/components/finder/ConcealedCard.astro`
- **Committed in:** `4a26113`

---

**Total deviations:** 2 auto-fixed (2 bugs). **Impact:** none on scope.

## Issues Encountered
- `seedPosts` takes `artists` as a JSON array (CHECK constraint); the sentinel fixture passes a JSON string.
- Repowise MCP tools were not callable in this session, so `get_risk` and `get_change_risk` were not run. `global.css` and `index.astro` were covered by copy-freeze, check-glass-css and the full wave B glass suite instead.

## Review Notes for the Orchestrator
- **Impeccable:** the plan calls for `shape` (Persuade for the preview, Operate for the gate) before building, `critique` and `audit` after, and `impeccable shot` at 1440, 390 and 320 for the preview and the gate. I have no Agent tool and `scripts/impeccable` is absent, so none of these ran. They are for the orchestrator and the owner's shot review.
- **Copy-freeze:** no copy was added to the five static pages, so the 02 baseline needed no re-record.
- **Not run:** Refero research; the preview composes the shipped V3 components.

## Known Stubs
None.

## Threat Flags
None. T-02-78 (leak) is probed by the sentinel checks; T-02-79 (community size) by the no-count text check and the 3-card cap in `getPreview`.

## User Setup Required
None - no external service configuration required.

## Next Phase Readiness
The finder's public face is complete. Remaining phase work is outside this plan.

## Self-Check: PASSED
- Files: `ConcealedCard.astro`, `preview.cjs`, `index.astro` (both), `global.css` exist.
- Commits `fb99324` and `4a26113` are ancestors of HEAD.

---
*Phase: 02-free-audio-twin-finder*
*Completed: 2026-12-07*
