---
phase: quick-261205-th0
verified: 2026-12-05T23:10:00Z
status: human_needed
score: 8/8 must-haves verified
covered_files:
  - ".planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-UI-SPEC.md"
  - ".planning/quick/261205-th0-wave-a-motion-pass-fluid-scroll-linked-m/261205-th0-PLAN.md"
  - ".planning/quick/261205-th0-wave-a-motion-pass-fluid-scroll-linked-m/261205-th0-SUMMARY.md"
  - "src/pages/index.astro"
covered_digest: "v4:sha256:929e3da4191a7e573b5b12af94537ea1adcdeb73c0e9a16e8bcc1877c7f123f5"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Scroll the home at 1440 and 390 on the served build (http://127.0.0.1:8790/) and judge whether the page feels fluid enough"
    expected: "Swirls, bands, plates and numbers read as continuous liquid motion matching the Wrapped vibe, not static and not busy"
    why_human: "Feel is taste; the probe proves the animations exist, run on the right timelines and move, not that they feel fluid"
  - test: "Judge the motion amplitude: swirl pan (+-7% 5%, scale 1.18), bands (pearl +-8% at 1.2, ember 5% 6% at 1.16), side-plate lag (5rem and 3rem), settles, number rise"
    expected: "Visible but calm. Amplitudes were raised in the fix round (taste, not safety margins)"
    why_human: "Amplitude taste is the owner's call (RESEARCH open question)"
  - test: "Reload at 1440 and watch the hero field bloom (1.8 s) and its scroll breathe"
    expected: "A soft, decelerating fade and grow-in, then a gentle drift as you scroll the first 90vh, with no flash and no text contrast loss"
    why_human: "Bloom feel and first impression cannot be graded from computed styles"
  - test: "Check on real iOS/WebKit, Safari 26 and Firefox"
    expected: "Rest page, nothing broken where scroll-driven animation is unsupported or partly supported"
    why_human: "Only Chromium was available (SUMMARY A1, A5; iOS/WebKit check pending)"
---

# Quick 261205-th0: Wave A motion pass Verification Report

**Goal:** Fluid, mostly scroll-linked motion on the home matching the Wrapped swirl vibe, per 01.2-CONTEXT D-24. It covers hero field bloom and breathe, swirl pan and hue, two different bands, plate and number settles, side-plate lag, hover swell, receipt print unchanged, rest under reduced motion, LCP never animated, all gates green, motion evidence captured and the Motion Contract rewritten.
**Verified:** 2026-12-05 (HEAD dfefa07, built page on 8790)
**Status:** human_needed
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | Hero field blooms once on load (under 5 s) and its three centres move down only on `scroll(root)` 0 to 90vh, colours unchanged. | VERIFIED | `src/pages/index.astro` 1174-1199: `field-bloom 1.8s` (`animation-timeline: auto`), `field-breathe` on `scroll(root)`, `0px 90vh`. Probe: `--hf-y1/2/3` stayed 76 to 79, 72 to 75 and 90 to 92 (rest 76/72/90, never lower). Rest var fallbacks equal the old literals (git diff). 6 `@property` rules survive in the built CSS. Bloom is `finished` at 5.5 s. |
| 2 | Swirl pan inside clipped frames with hue within +-8 deg. Bands move differently (axis, rate, range) with no hue. | VERIFIED | `swirl-pan` -7% 5% to 7% -5%, scale 1.18, `hue-rotate(-8deg)` to `(8deg)`, identity at the 50% centre. `band-sweep` (x only, whole cover range) and `band-rise` (diagonal, `cover 25%`), no filter. Probe: max `|hue|` seen while scrolling was 8; both band `img` computed filter is `none`. The overscan rule holds (7 <= 9, 8 <= 10, 6 <= 8). |
| 3 | Binding hue gate: no moving crop reaches platform green (S>.45, V>.35, hue 125-160, 1.5%). | VERIFIED | My own measurement, using `art-crops.py` `green_share` and the CSS hue-rotate matrix at -8, 0, +8, +-12 deg and nine 1.2x subset windows, on the largest WebP of all 7 crops: 0.000% everywhere (limit 1.5%). |
| 4 | Plate and number settles; hero side-plate lag; receipt print unchanged. | VERIFIED | `settle` (`entry 20%` to `cover 40%`, scale <= 1) on 5 plates. `fig-rise` on the 3 card numbers (own `view()`). `strip-lag` on `.plate-left` (5rem) and `.plate-right` (3rem) only. Probe lists exactly these targets. Print-row block: `git diff f11a717..HEAD` has no `-` line in it, and the four ranges are intact (`entry 10% cover 30%` to `entry 22% cover 42%`). |
| 5 | Hover swell. | VERIFIED | `@media (hover: hover) and (prefers-reduced-motion: no-preference)`. Probe: swirl img computed transform `none` before hover and `matrix(1.05,0,0,1.05,0,0)` after. The card transform stays `none`. |
| 6 | Everything at rest under reduced motion. | VERIFIED | Probe, `reducedMotion: 'reduce'` at 1440, scrolled the whole page in 300px steps: `document.getAnimations().length` was 0 at all 21 samples. glass-layout also reports `getAnimations() empty (0)` at 390 and 1440. |
| 7 | No time-based animation at 5.5 s, CLS 0, and the LCP element and the h1 are never animated. | VERIFIED | Probe at 1440 and 390: 0 running DocumentTimeline animations at 5.5 s (bloom `finished`). CLS 0 before and after the full scroll. LCP was the h1 at 1440 and the `ev-cover` img at 390. The animated target list across the full scroll never includes the `ev-cover` img, the h1, `.plate-centre`, a glass surface, `.tile`, `.plate-caption`, or any ancestor of them. The only direct animation hits are plates, `.fig`, images and `.row`, none with glass descendants or backdrop-filter. |
| 8 | Motion Contract rewritten for D-24; evidence captured after the final build; gates green with none changed. | VERIFIED | UI-SPEC `## Motion Contract` is tagged `Amended 2026-12-05 (quick 261205-th0, D-24)`. It has the thesis, guard, a per-motion table, the easing record and the gate guards. Values match the shipped CSS (1.8 s, +-7%/1.18, +-8 deg, 5rem/3rem, `entry 20%` to `cover 40%`). 20 `v3m-*` sets (18 planned plus `v3m-settle` normal and reduced), each with >= 9 frames, a filmstrip and an index. Reduced sets have 0 animations. Normal sets move. `timeBasedAnimationsRunningAtSettled` is 0 everywhere. Filmstrips are newer than `dist/client/index.html`. `git diff f11a717..HEAD --name-only` lists only `src/pages/index.astro` and the UI-SPEC, so no gate script, threshold or frozen file changed. |

**Score:** 8/8 truths verified (0 behavior-unverified)

### Required Artifacts

| Artifact | Expected | Status | Details |
|----------|----------|--------|---------|
| `src/pages/index.astro` | Motion block inside the no-preference + `@supports` guard | VERIFIED | `@keyframes` field-bloom, field-breathe, strip-lag, swirl-pan, band-sweep, band-rise, settle, fig-rise and print-row all in the guard (1135-1372). The hover block sits outside it in its own media query. Served CSS (`index.xzUB90t-.css`, the same hash as `dist/`) contains the HEAD values. |
| UI-SPEC Motion Contract | Rewritten, amended tag | VERIFIED | Present, matches the code. The fix-round edits are still uncommitted in the working tree (`git diff HEAD` shows 13 insertions, 12 deletions); the orchestrator commits them. |
| `.impeccable/review/motion/v3m-*` | Evidence sets | VERIFIED | 20 dirs, see truth 8. |

### Key Link Verification

| From | To | Via | Status | Details |
|------|----|-----|--------|---------|
| `index.astro` motion block | global reduced-motion backstop | opt-in guard plus `src/styles/global.css` | WIRED | Zero animations under reduce, probed. |
| swirl and band `img` | `picture.field` (overflow clip) | `view()` resolves to the root scroller | WIRED | `swirl-pan` and `band-*` report `ViewTimeline`. The stripes gate passes with scale 1.18 and 1.2 at scroll 0. |
| motion | `glass-layout.cjs` / `glass-scroll.cjs` / `layout-stripes.cjs` | gates read getAnimations, structure, depth and rects | WIRED | All three re-run green, see below. |

### Data-Flow Trace (Level 4)

Not applicable (CSS-only, no dynamic data). The animated values flow from real scroll and view timelines: probe-read `--hf-y*` and hue values changed with scroll position.

### Behavioral Spot-Checks

| Behavior | Command | Result | Status |
|----------|---------|--------|--------|
| Reduced: `getAnimations()` empty over the whole scroll | `/tmp/ver/probe.cjs` (Playwright via `scripts/lib/browser.cjs`) | 0 at 21 samples | PASS |
| No running time-based animation at 5.5 s (1440, 390) | same | 0 running; bloom finished | PASS |
| Nothing animates `ev-cover` or the h1 | same, target enumeration over the full scroll | none | PASS |
| Hue stays within +-8, bands have no filter | same | max 8; bands `none` | PASS |
| Field centres move down only | same | y1 76 to 79, y2 72 to 75, y3 90 to 92 | PASS |
| Hover swell | same | `matrix(1.05,...)` | PASS |
| Binding hue gate (S>.45, V>.35) | PIL, gate `green_share` plus the hue matrix | 0.000% worst | PASS |

### Gates (re-run by me against the built page on 8790, exit codes checked)

| Gate | Result |
|------|--------|
| `node scripts/layout-stripes.cjs --self-check` | exit 0, SELF-CHECK OK |
| `bash scripts/check-glass-css.sh` | exit 0, GLASS CSS OK |
| `python3 -I scripts/copy-freeze.py --check --baseline ...01.2-copy-baseline.json` | exit 0, COPY FROZEN OK (5 pages, 244 items) |
| `node scripts/glass-scroll.cjs --base http://127.0.0.1:8790 --routes /` | exit 0, SCROLL OK, 0 long frames at 4x |
| `node scripts/glass-layout.cjs --base http://127.0.0.1:8790 --routes /` | exit 0, LAYOUT OK on the first run (CLS 0 at all 8 widths, no CLS flake, no rerun needed) |
| `node scripts/layout-stripes.cjs --base http://127.0.0.1:8790 --routes / --families 6` | exit 0, STRIPES OK |

Not re-run by me: smoke, vitest, check-brand, art-crops `--check`, glass-contrast and `npm run check`. They are the SUMMARY's claims only, so I relied on the re-run gates above. A rebuild or smoke would have disturbed the 8790 server.

### Probe Execution

No `probe-*.sh` declared. Step 7c does not apply.

### Requirements Coverage

| Requirement | Source Plan | Description | Status | Evidence |
|-------------|-------------|-------------|--------|----------|
| HOME-01 | 261205-th0-PLAN | Landing page | SATISFIED | The motion layer is in place on the home, and the served page behaves as above. |

### Anti-Patterns Found

| File | Line | Pattern | Severity | Impact |
|------|------|---------|----------|--------|
| `src/pages/index.astro` | 1132 | The header comment says "2.4 s load bloom", but the bloom is 1.8 s (changed in the fix round). The UI-SPEC says 1.8 s. | Warning (comment drift, no behaviour) | A reader is misled. A one-word fix, `2.4 s` to `1.8 s`; it fits the next commit. |
| `src/pages/index.astro` | n/a | No TBD, FIXME, XXX, TODO or HACK markers. No `will-change`, `drift` or `object-position` animation. | none | Clean. |

### Deviations from the PLAN must_haves (recorded, not gaps)

These are orchestrator-directed or fix-round changes, documented in the SUMMARY, and the task goal for this verification lists them as intended.
- The PLAN says the three hero plates never animate, scale is at most 1.12 and hue at most 12 deg. Shipped: side plates lag (`strip-lag`), swirl scale 1.18, band scale 1.2 and 1.16, hue +-8. The hue is tighter than the PLAN. The scale cap is exceeded after a motion-reviewer `fix` verdict. The stripes gate passes at those scales.
- Settles now run `entry 20%` to `cover 40%`, not "by entry 80%". The number rise uses its own `view()` instead of `--card`. Both are fix-round changes, justified in the SUMMARY.
- The verify hue check in the PLAN (line count) was replaced by an occurrence count, which is stricter. The coordinator's looser check (S>.25, V>.2) is exceeded at rest by three approved crops, so it cannot be met. The binding gate definition passes at 0.000%.

### Human Verification Required

1. **Fluidity.** Scroll the home on 8790 at 1440 and 390. Expected: continuous, liquid and calm. Why human: taste.
2. **Amplitude.** Swirl pan, bands, side-plate lag, settles and number rise were raised in the fix round. Expected: visible but not busy. Why human: owner's call.
3. **Bloom feel.** The 1.8 s load bloom and the field breathe. Expected: soft, no flash. Why human: feel and first impression.
4. **Other engines.** iOS/WebKit, Safari 26 and Firefox were not run (A1, A5). Expected: rest page where unsupported. Why human: no such engine here.

### Gaps Summary

No blocking gaps. Every automated and probe-able truth holds at HEAD dfefa07 on the served final build. The remaining items are the owner's taste calls, plus a stale "2.4 s" source comment.

Servers left running: astro dev 127.0.0.1:4321, socat relay 10.0.10.212:4322 and wrangler dev 127.0.0.1:8790 (final build).

---

_Verified: 2026-12-05_
_Verifier: Claude (gsd-verifier)_
