---
phase: quick-261205-th0
plan: 01
subsystem: home-motion
tags: [css, scroll-driven-animation, motion, astro, d-24]
requires:
  - phase: quick-261205-q4k
    provides: approved Wave A home (Wrapped story cards, openers, bands, hero field)
provides:
  - Fluid, mostly scroll-linked motion on the home (D-24)
  - UI-SPEC Motion Contract rewritten, with the final easing record
  - 30 v3m-* motion evidence directories (gitignored), after round 3
affects: [plan-10, wave-b]
tech-stack:
  added: []
  patterns:
    - "Scroll-driven CSS only, inside the no-preference + @supports guard; one registered-property layer"
key-files:
  created: []
  modified:
    - src/pages/index.astro
    - .planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-UI-SPEC.md
decisions:
  - "Hero side plates lag via a translate on the plate box, not on the img (an img translate at scale 1 bares the frame colour)"
  - "Swirl hover uses the transform property so it composes with the scroll-linked translate and scale"
  - "Verify hue count scoped to the swirl-pan keyframes (W1)"
requirements: [HOME-01]
status: complete
duration: ~2 h
completed: 2026-12-05
commits: 6
plan_head_before: f11a717023972b629d0f63f510c8602c595eeea9
plan_head_after: bb9f3c3e26109a14febbab9acf759cf12b0f0fad
actuals:
  tokens: 4400
  tasks: 3
  commits: 6
---

# Phase quick-261205-th0 Plan 01: Wave A motion pass Summary

**Fluid scroll-linked motion for the home in plain CSS: a field that blooms once and breathes on scroll, swirls that pan and shift hue within +-12 degrees, bands that move differently, plates and numbers that settle, a pointer swell on swirls, and the Motion Contract rewritten for D-24. No script, no package, no gate changed.**

## Commits

| Task | Commit | What |
|------|--------|------|
| 1 (tracer) | 6ded91f | `feat(quick-261205-th0): hero field bloom and scroll breathe (D-24)` |
| 2 | aac906f | `feat(quick-261205-th0): swirl pan, band motion, plate and number settles, hero plate lag, swirl hover; Motion Contract for D-24` |
| 3 | none | Gates, smoke, servers, evidence, this SUMMARY (nothing in the repo changed; evidence is gitignored) |
| fix round | dfefa07 | `fix(quick-261205-th0): motion review fixes ...` (see Fix round below) |

Task 3 had no fix to commit, so the evidence was not split into its own commit (orchestrator info 1).

## Motion shipped (values as of the fix round; the first-pass values are in the Fix round table; all in the `src/pages/index.astro` style block, inside `@media (prefers-reduced-motion: no-preference)` + `@supports ((animation-timeline: view()) and (animation-range: entry))` unless noted)

| Motion | Selector | Timeline and range | Amplitude | Curve |
|---|---|---|---|---|
| field-bloom | `.ch-hero::before` | time, 1.8 s, once, no delay | opacity 0 to 1, scale .98 to 1 | cubic-bezier(.33, 1, .68, 1) |
| field-breathe | `.ch-hero::before` (six `@property --hf-*`) | `scroll(root)`, `0px 90vh` | centres (22,76) (70,72) (48,90) to (30,79) (62,75) (56,92); every y moves down | linear |
| strip-lag (`--lag`) | `.plate-left`, `.plate-right` | `scroll(root)`, `0px 100vh` | translate 0 to 5rem (left), 0 to 3rem (right); identity at scroll 0 | linear |
| swirl-pan | `.card picture.field img`, `.opener-art picture.field img` | `view()`, whole cover range | translate -7% 5% to 7% -5%, scale 1.18 (identity at centre), hue -8 to +8 deg | linear, ease-out into the centre pose, ease-in out of it |
| band-sweep | `.ch-exhibit > picture.field.band img` (pearl) | `view()`, whole cover range | translate -8% 0 to 8% 0, scale 1.2, no hue | same centre easing |
| band-rise | `.ch-next > picture.field.band img` (ember) | `view()`, `cover 25%` to `cover 100%` | translate 5% 6% to -5% -6%, scale 1.16, no hue | same centre easing |
| settle | `.step > .plate`, `.run > .plate` | `view()`, `entry 20%` to `cover 40%` | translate 0 1.25rem, scale .975 to rest | cubic-bezier(0, 0, .58, 1) |
| fig-rise | `.card .fig` (its own `view()`) | `entry 0%` to `cover 35%` | translate 0 .75rem, scale .94 to rest, origin left bottom | cubic-bezier(0, 0, .58, 1) |
| print-row (kept) | `.receipt .row` | `--receipt`, `entry 10% cover 30%` ... `entry 22% cover 42%` | unchanged, byte-identical | linear |
| swirl pointer swell | card and opener swirl `img`, inside `@media (hover: hover) and (prefers-reduced-motion: no-preference)` | pointer, 450 ms transition | `transform: scale(1.05)`, no lift | cubic-bezier(.16, 1, .3, 1) |

**Final easing record** (also in the UI-SPEC; owner may revisit, RESEARCH A4 [ASSUMED]): linear overall for every scroll-positioned pan, sweep, rise, breathe, lag and the receipt print, with ease-out `cubic-bezier(0, 0, 0.58, 1)` into and ease-in `cubic-bezier(0.42, 0, 1, 1)` out of the centre pose inside the pan, sweep and rise keyframes; ease-out `cubic-bezier(0, 0, 0.58, 1)` for settles and the number rise; `cubic-bezier(0.33, 1, 0.68, 1)` for the 1.8 s bloom; `cubic-bezier(0.16, 1, 0.3, 1)` for the hover transition.

## Deviations from Plan

### Orchestrator-directed changes

**1. [W1] Verify hue check made accurate, not looser.** The plan's `grep -c 'hue-rotate('` counts lines. It was replaced by an occurrence count over the `swirl-pan` keyframes block only (`grep -o 'hue-rotate([^)]*)'` on the block, extracted with awk). Result: 3 occurrences in the block and 3 in the whole file (so no band carries hue), 0 outside +-12 deg. One hue stop per line is kept and the literal never appears in a comment.

**2. [Info 2a] Hero side-plate parallax added**, with one judgement call: it is a `translate` on the `.plate-left` and `.plate-right` boxes, not on their `<img>` children. A translated image at scale at most 1 would bare the plate's frame colour at its edge (the overscan rule needs scale above 1), and the plan already settles the step and bento plate boxes. The cover (`ev-cover`, `.plate-centre`) and the h1 never animate; at scroll 0 both plates are exactly at rest, so the stripes and LCP gates see rest. Scale stays at 1.

**3. [Info 2b] Swirl pointer hover added** on story cards and opener cards, swirl image only, 450 ms decelerating, no lift. Judgement call: it uses the `transform` property (`scale(1.05)`), because a transition on `translate` or `scale` would lose to the running scroll animation. It composes with the pan.

**4. [Info 3]** Verify call 2 ran last, after smoke, the final build and the captures.

### Verify adjusted to match the added effect

**5. Evidence assert for the hero sets.** The plan's check required every hero anim target to start with `SECTION`. The side-plate lag now (intentionally) animates the two side plates, so the assert allows `SECTION` or `.plate-left`/`.plate-right` targets and adds an explicit "never IMG, `plate-centre` or H1". It is stricter in what it forbids and is a consequence of deviation 2, not a gate change.

### Auto-fixed Issues

None. No fallback from Task 1 step 4 (the six `@property` rules survived the build nested, 6 unique in the built CSS; glass-scroll had no long frame) and none from Task 2's drop order.

## Gate results

- Task 1: `npm run check`, glass-suite `--checks layout,scroll` (LAYOUT OK, SCROLL OK, 0 long frames at 4x), 6 built `@property` rules.
- Task 2: `npm run check`, glass-suite `--checks layout,scroll,stripes`:
  - **Run 1:** LAYOUT FAIL (1), only `/ 2560x900: layout shift 0.00011379343668619792`, the known exact-zero CLS flake. Nothing else failed.
  - **Run 2 (re-run once, per the brief):** LAYOUT OK, SCROLL OK, STRIPES OK.
  - Stripes self-check OK. Five keyframes in the build. Receipt block untouched (`git diff` shows no change to print-row or its ranges).
- Task 3, call 1a: `npm run check`, vitest, check-brand, art-crops (CROPS OK), check-glass-css: all pass.
- Task 3, call 1b: `glass-suite.sh --wave A` (LAYOUT OK, CONTRAST OK, SCROLL OK, STRIPES OK, GLASS SUITE OK, first try, no CLS flake), stripes self-check OK, copy-freeze `COPY FROZEN OK (5 pages, 244 items)`.
- Smoke, run alone with 8790 stopped: `SMOKE OK`.
- Verify call 2 (run last): EVIDENCE OK 18; 18 filmstrips newer than the final build; served CSS contains `swirl-pan`; relay serves `ch-hero`; 3 listeners; commits since f11a717 touch only `src/pages/index.astro` and the UI-SPEC; frozen files unchanged.
- Depth glow note: weakest glow values moved a little with the plate lag in the depth shots (tier c 0.0145 to 0.0124, tier b 0.0225 to 0.0196) and stay far above their floors (0.005, 0.008). No `DEPTH` value was touched.

**No gate threshold, budget or exception changed. No gate script was edited.**

## Choices under Claude's Discretion and skips

- Skipped: the research's settle on `.exhibit-plate` (receipt glass backdrop; Exhibit already has band, opener swirl and print).
- The plan's two earlier skips (no pointer hover, no hero side-plate parallax) were reversed by the orchestrator: hover is deviation 3, the side-plate lag is deviation 2.
- No script, no package, no copy, layout or art change. `src/styles/global.css` untouched.

## Evidence (all gitignored, under `.impeccable/review/motion/`, each with PNG frames, `filmstrip.png`, `report.json`, `index.html`)

20 directories (recaptured after the fix round and the final build; first-pass count was 18): normal and reduced pairs for `v3m-hero`, `v3m-hero-bloom` (time-based, throwaway `/tmp/th0/bloom.cjs`), `v3m-card`, `v3m-opener`, `v3m-pearl`, `v3m-ember`, `v3m-receipt`, `v3m-390-card`, `v3m-390-ember` and the new `v3m-settle` (1440 step-plate settle). Every reduced set has zero animations, every normal set moves, no frame offset repeats inside a set, and nothing time-based runs at settle.

`v3m-hero` and `v3m-receipt` still use `scripts/motion-capture.cjs`. The card, opener, pearl, ember, 390 and settle sets use a throwaway `/tmp/th0/capture2.cjs` (same report shape): instant scrolls across the region's whole cover range, which removes the wheel-drift duplicates the first pass had. Card, opener, pearl and settle run cover 0 to 1 with animation progress 0 to 1. The ember band cannot reach the end of its range because the page ends first: cover 0 to 0.51 at 1440 (`band-rise` progress 0 to 0.39) and 0 to 0.61 at 390 (progress 0 to 0.53).

## Fix round (motion reviewer verdict `fix` plus the code-review items)

One code commit, `dfefa07`, `src/pages/index.astro` only. The UI-SPEC Motion Contract was updated to match and is left uncommitted for the orchestrator (per "don't commit docs"). Reviewer files: `.impeccable/review/v3/a/motion-d24.md` and the quick `261205-th0-REVIEW.md`.

| Item | Before | After |
|---|---|---|
| 1 number rise | `entry 15%` to `entry 80%` on the card's `view-timeline: --card` (finished off-screen at 1440) | the number's own `view()`, `entry 0%` to `cover 35%`; `view-timeline: --card` removed. `fig-rise` reaches progress 1 at region cover 0.5 at 1440 (number fully on screen) and by cover 0.4 at 390 |
| 1 settle | `entry 0%` to `entry 80%` | `entry 20%` to `cover 40%`. It passes the glass-layout depth shots as asked, so no later fallback was needed. At 1440 progress is 0.28 at cover .2, 0.67 at .3 and 1 at .4 |
| 2 bloom | 2.4 s, `cubic-bezier(.16, 1, .3, 1)`, scale .94 | 1.8 s, `cubic-bezier(.33, 1, .68, 1)`, scale .98 (IN-01) |
| 3 swirl-pan | +-4% 3% at scale 1.12 | +-7% 5% at scale 1.18 (allowance 9%) |
| 3 band-sweep | +-5% 0 at 1.14 | +-8% 0 at 1.2 (allowance 10%) |
| 3 band-rise | 3% 4% to -3% -4% at 1.1 | 5% 6% to -5% -6% at 1.16 (allowance 8%) |
| 3 side-plate lag | 2rem left, 1.25rem right, two keyframe sets | 5rem left, 3rem right, one `strip-lag` keyframe set with `--lag` (merged, review IN-02) |
| 4 centre easing | linear, with a velocity flip at the centre | `swirl-pan`, `band-sweep` and `band-rise`: `animation-timing-function: cubic-bezier(0, 0, 0.58, 1)` in `from` and `cubic-bezier(0.42, 0, 1, 1)` at `50%` |
| 5 hue | +-12 deg | +-8 deg |
| 6 code review | redundant `cover 0% cover 100%` on the swirl and `band-sweep` rules; rest centres undocumented | redundant ranges removed (`band-rise` keeps its `cover 25%` start); one-line comment ties the rest centres (var fallbacks, `@property` initial values, `field-breathe`) together; WR-01 note added to the UI-SPEC Motion Contract (contrast is measured at rest; the moving pixels are a subset of the rest crop under the brightest-pixel floors) |

**Layout checks for the larger lag** (`/tmp/th0/overlap.cjs`, scroll 0, 50% and 100% of the viewport, plate translate 80px left and 48px right at the end): no horizontal overflow at 480, 960, 1440 and 2560; the left plate's bottom edge ends 81px (480), 145px (960), 199px (1440) and 220px (2560) above the next section's heading; the right plate ends 161 to 300px above it. No overlap with content.

**Stripes gate at 320 and 390** (and 960, 1440, 2560): passes with swirl images at scale 1.18 and bands at 1.2 in their start pose at scroll 0. No amplitude had to be reduced.

**Hue measurement** (`/tmp/th0/hue.cjs` detaches each swirl animation onto a manual clock and screenshots the picture at progress 0, .1, .25, .4, .5, .6, .75, .9 and 1, with the computed pose confirmed as exactly the keyframe extremes, e.g. `-7% 5% / 1.18 / hue-rotate(-8deg)`; `/tmp/th0/green.py` measures the share, 240 px thumbnails, 1440 wide, motion on, against the same crop at rest under reduced motion):

| Crop | rest | worst moving frame (S > .25, V > .2) | at | gate definition (S > .45, V > .35) |
|---|---|---|---|---|
| card sw-ink | 0.00% | 0.00% | any | 0.00% |
| card sw-iris-top | 0.00% | 0.00% | any | 0.00% |
| card sw-dusk | 1.59% | 1.67% | p .9 | 0.00% |
| opener sw-reverb | 2.14% | 3.11% | p 1 | 0.00% |
| opener sw-echo | 1.46% | 2.16% | p 1 | 0.00% |
| band sw-pearl | 0.15% | 0.34% | p .9 | 0.00% |
| band sw-ember | 0.00% | 0.00% | any | 0.00% |

The requested check (hue 125-160, S > .25, V > .2, at most 1.5% per frame) is **not met, and it cannot be met by any motion**: three approved crops (reverb 2.14%, dusk 1.59%) are already over it at rest, because they contain olive and yellow-green pixels at low saturation. The hue shift adds at most +0.97 points (reverb), +0.7 (echo) and +0.08 (dusk) over rest at the +8 deg end. Under the gate's own definition (S > .45, V > .35, D-07, 1.5%) every frame, extremes included, is 0.00%. The sw-iris-top olive band the reviewer worried about measures 0.00% under both. The 12 to 8 deg cap was applied as asked; a lower cap would shrink the loose-threshold increase proportionally (not measured).

**Gates after the fix** (same rules, run last): `npm run check`, vitest, check-brand, art-crops, check-glass-css; `glass-suite.sh --wave A` (LAYOUT, CONTRAST, SCROLL, STRIPES OK; the 1440 exact-zero CLS line passed first time); stripes self-check; copy-freeze `COPY FROZEN OK (5 pages, 244 items)`; smoke alone `SMOKE OK`. Weakest depth glow at 1440 moved to tier a 0.0308, b 0.0163, c 0.0115 (floors .008 and .005). **No gate script, threshold, budget or exception changed.**

## Owner items (open)

- **First-impression feel and amplitude taste:** the first screen moves only on scroll (side-plate lag, field breathe) plus the load bloom. The bloom was front-loaded in the first pass and is now 1.8 s with a gentler curve (see Fix round). Amplitudes are taste, not safety margins, since the fix round: the owner judges them at the `impeccable shot` stop (RESEARCH open question).
- WCAG 2.2.2 reading (A3): scroll-linked motion has no duration of its own, so the 5 s clause is not engaged [ASSUMED].
- **Hue measurement threshold:** the coordinator's check (hue 125-160, S > .25, V > .2) is above 1.5% at rest on three approved crops (see Fix round), so it cannot be met by any motion. The gate's own definition (S > .45, V > .35, D-07) is 0.00% on every frame. The owner or coordinator should say which counts, or cap the hue lower.
- Safari 26 and Firefox 159 not run (A1, A5); both are progressive enhancement and fall back to the rest page. The iOS/WebKit check is still pending.
- The glass-layout exact-zero CLS line flaked once (0.00011 at 2560x900); it passed on the re-run and in the full suite.

## Servers (left running)

- astro dev: 127.0.0.1:4321 (unchanged).
- socat relay: 10.0.10.212:4322 to 4321 (unchanged); serves the new motion CSS through dev.
- wrangler dev: 127.0.0.1:8790, restarted in its Orca terminal (`term_bbaf7768`) after smoke (twice: first pass and fix round) with `npx wrangler dev --port 8790 --var TURNSTILE_SECRET_KEY:1x0000000000000000000000000000000AA --var TURNSTILE_HOSTNAMES:example.com`, serving the final build (`index.xzUB90t-.css`, contains `swirl-pan`).

## Self-Check: PASSED

- `src/pages/index.astro` and the UI-SPEC are modified and committed; commits 6ded91f and aac906f are on the branch (`git rev-list --count` from the ledger base is 2).
- All 18 evidence directories exist; the pre-existing uncommitted files were not touched or staged.

## Next

The orchestrator runs `impeccable-motion-reviewer` on the v3m-* sets, then the owner `impeccable shot` stop, then Plan 10.

## Motion re-check fix A (orchestrator, after verification)

The motion re-check (`.impeccable/review/v3/a/motion-d24-recheck.md`) found that the centre slow-down cancelled the bigger amplitude while a card is fully in view. To fix it, the card and opener swirls now use two animations: `swirl-pan` (linear translate plus hue) and `swirl-swell` (scale 1.18 to 1.04 to 1.18, eased at the centre). When centred, the crop is the approved art at 1.04x. The bands are unchanged.

Re-run after the change, all passing: `npm run check`, `check-glass-css`, vitest, the full Wave A glass suite, and an edge probe (853 samples at 390 and 1440, minimum overscan 1.14 px). The VERIFICATION report predates this change. Evidence sets were not recaptured.

## Round 3 (owner: "only the bottom sections have animation")

One code commit, `bb9f3c3` (`src/pages/index.astro` only). The UI-SPEC Motion Contract is updated to match and left uncommitted for the orchestrator. Diagnosis from the coordinator's probe held: nothing was broken, the upper motion was too small or sat at the bottom edge of the screen. The fix is a larger, section-wide set whose motion runs through mid-screen (cover 45% to 50%) in one language: rise, unmask, depth.

**Bug fixed on the way (Rule 1).** Commit `6e55ab5` (the swirl-swell split) left an orphaned `50% { ... } to { ... } }` block after `@keyframes swirl-swell`. Its extra closing brace ended the `@supports` guard early, so every rule after it (swirl application, bands, settles, numbers, print rows) sat outside the guard. In a browser without scroll-driven animation that would have left those elements pinned at their final keyframe pose. The stray block is removed; checked on the built CSS: one `@supports` block contains every keyframe and every `animation-timeline`, and there is none outside it.

**What moves now** (all inside the same no-preference + `@supports` guard; start states only there):

| Section | Motion | Timeline and range |
|---|---|---|
| Hero | `hero-exit` on `.deck`, `.actions`, `.note`: rise ahead of the page (-3, -5, -7rem) and soften to opacity .15. Side plates fan out: translate -3rem 6rem and tilt -3deg (left), 3rem 4rem and +3deg (right). Field breathes further, still downward only: (36%, 83%), (58%, 80%), (62%, 96%) from (22%, 76%), (70%, 72%), (48%, 90%). `ev-cover`, `.plate-centre` and the h1 stay still | `scroll(root)`, `0px 55vh` (text), `0px 100vh` (plates), `0px 90vh` (field) |
| All four openers | `enter` on each `.opener h2` and the closing `.ch-next .deck`: opacity 0 to 1 plus a 2.75rem rise. Varied: Fine from the left (-2.5rem, 1.5rem), Exhibit a deeper 3.5rem rise, the closing heading from scale .92 | own `view()`, `entry 0%` to `cover 45%` (Exhibit `cover 50%`, deck `entry 8%` to `cover 52%`), linear |
| How | `step-rise` on each `.step` (opacity and a 4rem rise), staggered; from 60rem each plate image pans (`plate-pan`, translate +-5% at scale 1.12) | `entry 0%` to `cover 38%`, `entry 4%` to `cover 42%`, `entry 8%` to `cover 46%` |
| Fine | meter children rise in reading order (`.meter-top`, `.score`, `.pips`, `.hint`, `.chips`); the four pip swatches fill from the inline start (`pip-fill`, `scale` 0 1 to 1); card numbers rise later and further (opacity, 1.75rem, scale .82, `entry 10%` to `cover 45%`) and their lines follow; the quote and its caption rise; bento plates settle (3rem, scale .96, `entry 5%` to `cover 45%`) | meter on `view-timeline: --meter` (pips `entry 26%` to `cover 50%`), others on their own `view()` |
| Exhibit | heading entrance, exhibit plate settles (same `settle` as the bento plates), swirl and pearl band as before, receipt print unchanged | as above |
| Updates | heading and deck enter; the ember band's range is now `cover 0%` to `cover 55%` (it never reached the end of its 25% to 100% range before the page ended); the signup form's fields and button rise 3rem (translate only, no opacity) on `view-timeline: --panel` | `entry 0%` to `cover 28%`, `entry 8%` to `cover 36%`, `entry 16%` to `cover 44%` |

Rules kept: no `.tile`, `.r-quote`, `.ch`, glass surface or any ancestor of one takes opacity or a filter (only their children do; the signup panel's children move, the panel never does); compositor properties only (opacity, translate, scale, rotate); the plate images scale above 1 only from 60rem; no `will-change` or `drift` token; the 1.8 s bloom is still the only time-based effect; the print block is byte-identical.

**Acceptance probe** (`/tmp/th0/probe.cjs` and `probe.py`, throwaway, not committed). At 1440x900 and 390x844 it steps the scroll every 150 px, screenshots a no-preference and a reduce context at the same offset after a 220 ms settle, and takes the mean absolute grey difference over each `main > section`'s visible part. Pass rule: peak at least 4.0 in at least 2 steps where the section covers the middle of the viewport. "Before" is HEAD `09419c4` (code of `6e55ab5`), on astro dev (4321); "after" is the final build on 8790.

| Section | 1440 before: mid-peak, mid steps >= 4 | 1440 after | 390 before | 390 after |
|---|---|---|---|---|
| hero | 16.01, 4 | 21.31, 4 | 0.84, 0 FAIL | 10.19, 2 |
| How | 6.35, 2 | 11.86, 7 | 8.94, 6 | 18.32, 8 |
| Fine | 6.11, 2 | 13.18, 9 | 7.57, 4 | 13.48, 7 |
| Exhibit | 2.87, 0 FAIL | 12.43, 4 | 2.14, 0 FAIL | 17.25, 3 |
| Updates | 4.27, 2 | 11.37, 4 | 1.78, 0 FAIL | 10.89, 2 |

All ten cells pass after. Before, three of ten failed (Exhibit at both sizes and Updates and hero at 390), and the passing ones were near the floor (6.1 to 6.4 for How and Fine at 1440, close to the bands' 6). Hero at 390 and Updates at 390 qualify on exactly two steps each: the hero text has left the screen by about 450 px of scroll, and at 390 the Updates section is a thousand pixels tall with its entrance in the lower half and the page ending soon after. They are above the floor with margin on the values (9.4 to 10.2 and 5.9 to 10.9), not on the count. The probe measures how much changes, not how it feels.

**Gates** (the full set, run last; no gate script, threshold, budget or exception changed): `npm run check`, vitest, check-brand, art-crops, check-glass-css; `glass-suite.sh --wave A` (LAYOUT, CONTRAST, SCROLL, STRIPES OK, first try, the exact-zero CLS line did not flake; 0 long frames at 4x); stripes self-check; copy-freeze `COPY FROZEN OK (5 pages, 244 items)`; smoke alone `SMOKE OK`. The new opacity entrances did not need the fallback ranges: settles and entrances end at cover 45% to 50% and the depth shots pass. Weakest depth glow moved: 1440 tier b 0.0163 to 0.0129, tier c 0.0115 to 0.0096 (floors .008 and .005); 390 tier a 0.0234 to 0.0238, b 0.0215.

**Layout checks for the fan** (`/tmp/th0/overlap.cjs`, at scroll 0, half and full viewport): no horizontal overflow at 480, 960, 1440 or 2560; at the end of the range the left plate ends 61 px (480), 123 (960), 179 (1440) and 203 (2560) above the next heading, the right plate 141 to 283 px. Nothing overlaps content.

**Evidence** (30 directories under `.impeccable/review/motion/`, recaptured after the final build; all duplicate frame offsets removed): `v3m-hero`, `v3m-how`, `v3m-fine`, `v3m-enter` (a heading's entrance on `#fine .opener`), `v3m-card`, `v3m-opener`, `v3m-pearl`, `v3m-ember`, `v3m-receipt`, `v3m-settle` (step rise at 1440), `v3m-390-hero`, `v3m-390-fine`, `v3m-390-card`, `v3m-390-ember` and `v3m-hero-bloom`, each normal and reduced. Hero sets allow only the section pseudo-element, the two side plates, `.deck`, `.actions` and `.note` as animated targets (never an image, `.plate-centre` or the h1).

**Risks to flag**
- **Full-page screenshots.** The new entrances start at opacity 0, so a screenshot that does not scroll (a Playwright full-page capture, a print-to-PDF, possibly `impeccable shot` full-page mode) shows the below-fold headings, step columns and card text in their start state, that is blank or half-faded. Real visitors, scroll-through captures and the gates are unaffected. If the owner's review tooling takes full-page shots, scroll through first or use the `v3m-*` evidence.
- **Taste.** Travel (2.5 to 4rem), the fan tilt (3 deg) and the hero fade to .15 are chosen to be seen, not conservative. The owner judges them at the `impeccable shot` stop.
- **Meter bars.** The meter fill uses a physical `left` origin (the page is LTR English).
- **Hero 390** is the thinnest pass (two qualifying steps), see above.
