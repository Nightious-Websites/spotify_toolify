---
phase: quick-261205-q4k
reviewed: 2026-12-05T00:00:00Z
depth: quick
files_reviewed: 6
files_reviewed_list:
  - scripts/art-crops.py
  - scripts/layout-stripes.cjs
  - src/components/Field.astro
  - src/config/art-manifest.json
  - src/pages/index.astro
  - src/styles/global.css
findings:
  critical: 0
  warning: 3
  info: 4
  total: 7
status: issues_found
---

# Quick 261205-q4k: Code Review Report

**Reviewed:** 2026-12-05
**Depth:** quick (diff `e037aba..472a69a`; pattern checks plus live runs of the gates)
**Files Reviewed:** 6
**Status:** issues_found

## Summary

No critical issues. The stripes gate, the crop script and the Field/palette plumbing hold up under execution. The three warnings are an overlay-order bug in the hero, a forced-colors hole in the new opener cards, and a vacuous-pass path in the new opener check.

What I ran (all read-only):

- `python3 -I scripts/art-crops.py --check`: `CROPS OK (22 entries, 307 KB largest AVIFs)`. Green is 0% on every new crop.
- `python3 -I scripts/art-crops.py --self-check`: OK.
- `node scripts/layout-stripes.cjs --self-check`: OK.
- The gate against the running dev server at 320, 390, 960, 1440 and 2560: `STRIPES OK`. I also ran a temp copy of the gate in `/tmp` (source untouched) at 768, 820, 1024 and 1100: all pass, so there is no tablet-width blind spot in adjacency or the opener check.

Requested confirmations:

- **Frozen files untouched.** `git diff --stat`, `git log` over `e037aba..472a69a` and `git status` are all empty for `src/scripts/form.ts`, `src/config/legal-text.ts` and `public/_headers`.
- **Sidecars match the manifest.** For all 7 `sw-*` crops, every width exists as webp and avif plus a `.json`. The webp pixel sizes match the manifest `width` and `height` (the 480w variants scale proportionally). Each sidecar's recorded box equals the `CROPS` box.
- **No `ev-close` or `ev-tile-c` leftovers.**
  - No `src`, `scripts` or `public/art` file references them, and no binaries remain.
  - The only hits are two retirement comments in `scripts/art-crops.py` (lines 49 and 100).
- **CSP.**
  - `index.astro` and `Field.astro` contain no `style=` attributes.
  - `astro.config.mjs` has `inlineStylesheets: 'never'` and `assetsInlineLimit: 0`.
  - The `data:` SVG grain is covered by `img-src 'self' data:`.
  - The `SELF_BAD` and `SELF_GOOD` inline styles are test strings that are never served.
- **Accessibility.**
  - Every `Field` renders `alt=""`, which is correct for decorative art.
  - The two opener cards are additionally wrapped in `aria-hidden="true"`. That is redundant but harmless.
  - The story cards have no art-derived text, and the `--num` colours are high contrast on `--surface-2`.
  - One gap: forced-colors mode (WR-02).

## Warnings

### WR-01: Hero grain overlay paints above the hero content, contradicting its own comment

**File:** `src/pages/index.astro:297-324`
**Issue:**
- The comment says the field "sits behind .wrap by DOM order". That is true only for `::before`.
- `.ch-hero::after` is the last child of the section. It is `position: absolute` with `z-index: auto`, and `.ch-hero .wrap` is `position: relative` with `z-index: auto`. Positioned boxes at the same level paint in tree order, so the `::after` grain (`opacity .35`, `mix-blend-mode: overlay`) is drawn over the h1, deck, CTA and the three plates.
- The overlay is masked to the lower 26-100% of the hero, which is exactly where the plate strip sits. Field's own grain is turned off on those plates (`grain={false}`: "the plate carries its own rim") and the same noise is then applied on top anyway.
- The result is noise over the CTA and caption text and a blend-mode compositing layer over the LCP image. `pointer-events: none` hides this from clicks and from the gate, since the data-URI SVG is excluded from art detection and it is not a band.

**Fix:** put the grain below the content, either by making `.wrap` a stacking layer or by dropping the second pseudo-element.
```css
.ch-hero .wrap { position: relative; z-index: 1; }
/* ::before and ::after stay at z-index auto, so both paint under .wrap */
```
Alternatively, layer the noise into `::before` as a second `background` entry.

### WR-02: `.opener-art` leaves an empty bordered frame in forced-colors mode

**File:** `src/pages/index.astro:595-624` (with `src/components/Field.astro:67-71`, `src/pages/index.astro:1169-1201`)
**Issue:**
- Under `forced-colors: active`, Field hides `.field` with `display: none`.
- The new `.opener-art` wrapper keeps its `border`, `border-radius` and `block-size: clamp(11rem, 15vw, 15rem)` at 60rem and up. Nothing in the page's forced-colors block hides it.
- High-contrast users therefore get an empty rectangle beside the "How" and "Exhibit" headings. That is the "opener beside an empty column" defect the new gate was written to prevent.
- The gate cannot see it, because it never runs under forced colors.
- The other hidden art (`.exhibit-plate`, `.plate-left`, `.plate-right`) was handled in that block. `.opener-art` was not.

**Fix:**
```css
@media (forced-colors: active) {
  .opener-art { display: none; }
}
```
The `.opener` grid then collapses to the heading alone. Check the layout, since `.opener` is still `1fr 1fr`.

### WR-03: Opener check can pass vacuously and treats any `.tile` as art

**File:** `scripts/layout-stripes.cjs:69-73, 101-105`
**Issue:**
- `openers` is built from `.opener h2` minus `.ch-next`. If that selector matches nothing (a class rename, a route without openers, or `--routes /remove`), `lone` is empty and the gate prints `PASS: every opener h2 has art beside it (0)`. A zero count is a pass, so the gate silently stops guarding.
- `beside` also accepts any `.tile`, including text-only tiles such as the meter or a story card whose `Field` was removed. It also accepts a `picture.field` that is invisible (`opacity: 0`, `visibility: hidden`, clipped). It only requires width and height above 2px, so a faded or hidden picture still counts as "visible art".
- The check is therefore weaker than its description ("a visible picture.field or .tile").

**Fix:** fail on zero openers for routes that are expected to have them, and require real painted art.
```js
if (!openers.length) res.push([false, 'opener check found no .opener h2 (selector drifted?)']);
// in scan(): filter beside by getComputedStyle(c).visibility === 'visible' && Number(getComputedStyle(c).opacity) > 0
```
Add a self-check case for the zero-opener path.

## Info

### IN-01: Self-check has dead assertions and an untested nesting path

**File:** `scripts/layout-stripes.cjs:189, 36-37, 35`
**Issue:**
- `msgs.includes('#paired')` and `msgs.includes('#exempt')` are asserted false against the bad page, but `#paired` and `#exempt` exist only in `SELF_GOOD`. Those two clauses can never fail. The `.ch-next` exemption and the grid-paired pass are only proven indirectly, by `SELF_GOOD` having no failures.
- `topOf` and `tops` handle a section nested inside a section. No fixture contains one, so that branch is unexercised.
- The comment on line 35 says "the receipt `<article>` inside a section must not count". An `<article>` is not a `<section>`, so the comment describes behaviour the code does not implement or need.

**Fix:** drop the two dead clauses or move `#paired` and `#exempt` into `SELF_BAD` beside a failing opener. Add a nested-section fixture. Correct the comment to say "a nested `<section>`".

### IN-02: `ev-tile-d` is newly orphaned but still built and shipped

**File:** `scripts/art-crops.py:75, 99`, `src/config/art-manifest.json`, `public/art/ev-tile-d-480.*`
**Issue:**
- `sw-echo`'s comment says it "replaced ev-tile-d", and `ev-tile-d` was dropped from `HOME`.
- Its `CROPS` entry, manifest entry and four binaries remain, and nothing in `src` references them.
- The same is true of the other spares (`ev-tile-a`, `ev-tile-b`, `ev-tile-e`, `ev-step3`, `ev-spare`). Those are declared as spares, and `ev-tile-d` is the only one orphaned by this diff.

**Fix:** retire `ev-tile-d` the way `ev-close` and `ev-tile-c` were retired, or label it a spare in the `CROPS` comment.

### IN-03: Some crops are under-sized for their slot

**File:** `scripts/art-crops.py:93, 96-97`, `src/pages/index.astro:161, 200, 254`
**Issue:**
- `sw-iris-top` ships only a 480w crop, but its `sizes` declares 24rem (about 384 CSS px) at 60rem and up. A DPR-2 screen needs 768px, so it is upscaled about 1.6x. The source crop is 912px wide, so 776w would be possible within budget (`sw-ink` ships 776w).
- `sw-pearl` and `sw-ember` ship only 1600w for `sizes="100vw"` bands. At a 2560px viewport or DPR 2 they are stretched 1.6-1.8x. The feather mask hides much of it, so this is cosmetic.

**Fix:** add a 776w `sw-iris-top` (the `--check` budget has about 43 KB of headroom). Treat the 1600w cap on the bands as an accepted shortcut, and note it beside the existing `shortcut:` line.

### IN-04: Turnstile slot keeps a dashed outline after the widget renders

**File:** `src/styles/global.css:821-826`
**Issue:** `[data-turnstile]` always draws `outline: 1px dashed`, so the "reserved space" marker stays around the loaded widget. The slot is wider than the 300px widget, so a dashed frame surrounds the iframe permanently. The comment frames the outline as a loading cue only.

**Fix:** scope it to the empty state, for example `[data-turnstile]:empty { outline: ... }`. Check that the widget iframe is the slot's only child and that `:empty` still holds before the widget mounts.

---

_Reviewed: 2026-12-05_
_Reviewer: Claude (gsd-code-reviewer)_
_Depth: quick_
