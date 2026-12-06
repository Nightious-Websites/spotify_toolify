---
phase: 261205-th0-wave-a-motion-pass-fluid-scroll-linked-m
reviewed: 2026-12-05T00:00:00Z
depth: quick
files_reviewed: 1
files_reviewed_list:
  - src/pages/index.astro
findings:
  critical: 0
  warning: 1
  info: 3
  total: 4
status: issues_found
---

# Quick 261205-th0: Code Review Report

**Reviewed:** 2026-12-05
**Depth:** quick (diff `f11a717..aac906f`, plus the surrounding rules the diff relies on)
**Files Reviewed:** 1
**Status:** issues_found

## Summary

No blockers. Every checklist item holds when read against the source:

- **Guards.** All `@property`, `@keyframes`, `view-timeline`, and animation rules sit inside `@media (prefers-reduced-motion: no-preference)` and `@supports ((animation-timeline: view()) and (animation-range: entry))` (index.astro:1134-1135). The hover swell sits in `(hover: hover) and (prefers-reduced-motion: no-preference)` (1376). The only edit outside the guard is the `var(--hf-*, fallback)` rewrite of the hero gradient (308-314). Its fallbacks (22/76, 70/72, 48/90) equal the removed literals, so the rest state is unchanged.
- **Forbidden targets.** None of these is animated: `ev-cover`, `.plate-centre`, the h1, glass surfaces or their ancestors, `.tile`, `.ch`, or any captioned plate. `.tile.card` only gains a `view-timeline`, which is not an animation. `.step > .plate` and `.run > .plate` have no `figcaption` and contain no glass (markup at 84-117 and 176-195).
- **Duration.** The only time-based animation is `field-bloom` at 2.4 s, run once. Nothing loops.
- **`@property`.** All six declarations use a valid `<percentage>` syntax, `inherits: false`, and a valid `initial-value`. Only `.ch-hero::before` consumes them.
- **Banned tokens.** `will-change`, `.drift`, and `field-drift` have zero matches in `index.astro` and `global.css`.
- **Hover `transform`.** It composes with the animated `translate` and `scale`. The CSS order is translate, rotate, scale, transform, so the hover scale is the innermost step. The overscan rule `translate <= (scale-1)/2` still holds with the extra 1.05:
  - swirl: 4% against 6%, 3% against 6%
  - band-sweep: 5% against 7%
  - band-rise: 3% against 5%, 4% against 5%
- **Side-plate parallax.** It moves the whole `.plate` box (frame and image together), vertically only, so no gap can show. It is out of flow. The 2rem and 1.25rem offsets are under the plates' bottom margins (`--space-2xl` is 48px, the right plate has 6rem), and `overflow-x: clip` does not clip the y axis. Both plates are `display: none` under 30rem.
- **Hue.** It stays within ±12° and is on the card and opener swirls only. The bands have no filter.
- **Forced colours.** Every animated target is hidden there: `.ch-hero::before` and `::after`, `.plate`, `.field`, and `.opener-art`. The remaining animated targets (`.card .fig`, `.receipt .row`) are text that stays visible and legible.
- **Untouched files.** `src/scripts/form.ts`, `src/config/legal-text.ts`, and `public/_headers` are not in the diff stat, which lists only `index.astro` and `01.2-UI-SPEC.md`.

## Warnings

### WR-01: Contrast gate never measures the moved poses of the bands and hero field

**File:** `src/pages/index.astro:1292-1301` (band motion); `scripts/glass-contrast.cjs:365,405,412,421,433` (gate context)
**Issue:** The bands and the hero field now move behind text-bearing surfaces. The pearl band sits under the receipt, the ember band under the signup panel, and the hero field under the h1 and deck. `glass-contrast.cjs` opens every context with `reducedMotion: 'reduce'` (lines 365, 412, 421, 433), so it only ever samples the rest pose. With motion on, a brighter part of the band can drift under a text box. The visible pixels are always a subset of the rest crop, so the Contrast section's predicted worst-case floors (receipt `--meta` 4.75, signup `--text-2` 5.85, and so on, taken over the brightest likely art pixel) probably still cover it. But the claim that contrast is "measured on rendered pixels" is not true for the shipped motion state.
**Fix:** Add one gate pass with `reducedMotion: 'no-preference'` that scrolls each surface through `cover 0%`, `cover 50%`, and `cover 100%` (the three keyframe poses) and reads the brightest pixel under each text box. Or record the subset argument and the predicted floors in the Motion Contract as the accepted proof.

## Info

### IN-01: The hero bloom briefly exposes a hard side edge

**File:** `src/pages/index.astro:1197` (`field-bloom` is defined in the `@keyframes` block, applied at `.ch-hero::before`)
**Issue:** `scale: 0.94` on the full-width `::before` insets the field 3% on each side. The mask only fades vertically, and the teal and iris gradients are still about 0.25 alpha at x=0. For the first 2-3 frames of the bloom, while scale is still below 0.99 and opacity is already climbing, a faint vertical edge can show at the viewport sides (a few px at 390, about 14px at 1440). It is very low contrast and fades fast, so it is cosmetic.
**Fix:** Start at `scale: 0.98` instead of 0.94, or animate `opacity` only.

### IN-02: Redundant and duplicated declarations

**File:** `src/pages/index.astro:1251, 1293` (redundant), `1210-1224` (duplicated)
**Issue:** `animation-range: cover 0% cover 100%` is the default (`normal`) for a `view()` timeline, so it does nothing on the swirl and `band-sweep` rules. The `.ch-next` band's `cover 25%` is the only range that differs. `.plate-left` and `.plate-right` also repeat the same four-line rule and differ only in the keyframe name.
**Fix:** Drop the redundant ranges or keep them as documentation. Optionally fold the two plates into one rule with a `--lag` custom property (2rem and 1.25rem) and one keyframe.

### IN-03: Hero field rest coordinates live in three places

**File:** `src/pages/index.astro:308-314` (var fallbacks), `1139-1169` (`@property` initial values), `1180-1190` (keyframes)
**Issue:** The rest values (22/76, 70/72, 48/90) are repeated as `var()` fallbacks and as `initial-value`s. The fallbacks are needed, because outside the `@supports` block the properties are not registered. But a future retune of one set will silently desync the rest state from the animated start state. The `@property` set is currently correct.
**Fix:** Keep the duplication, but add a one-line comment at the fallbacks saying they must match the `initial-value`s.

---

_Not checked: whether any swirl crop crosses hue 125-160 after a ±12° shift (no pixel sampling at this depth; the teal, periwinkle, and amber number colours are well clear of it); runtime behaviour in a browser (no rendering or `glass-scroll` run); main-thread repaint cost of the registered-property field (performance is out of v1 scope). The Repowise MCP tools were not available in this agent, so reading and grep were done directly._

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
