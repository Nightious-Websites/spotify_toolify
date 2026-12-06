---
phase: quick-261205-q4k
plan: 01
subsystem: ui
tags: [astro, css, art-crops, layout-stripes, story-cards, swirl-bands]
requires:
  - phase: 01.2-site-revamp-owner-chosen-direction
    provides: Wave A home, V3 contract (D-02 amended, D-03 re-scoped, D-14 opened, D-23, F12/O1-A)
provides:
  - Home with three coloured full-bleed moments (CSS hero field, Exhibit swirl band, signup swirl band) alternating with void sections
  - Three Wrapped-style story cards (60, 18+, 0) on real swirl crops, copy unchanged
  - Recomposed openers: no opener h2 beside an empty column at 960px and up
  - Re-scoped anti-stripe gate (palette, section adjacency, band report-only, opener check) with a self-check
  - Fresh Wave A evidence, relay shots and card renders for the owner re-review before Plan 10
affects: [01.2-plan-10, wave-b, owner-review]
status: complete
plan_head_before: e037aba2369e07c6cc7e80be6d4577a4b1b7152a
plan_head_after: 472a69aa9846b31beebe533e0d38af0ff0002173
commits: 3
actuals:
  tokens: 21900   # chars/4 over the source and spec diff (scripts, src, UI-SPEC); binaries excluded
  tasks: 3
  commits: 3
tech-stack:
  added: []
  patterns:
    - "Full-bleed bands are picture.field.band siblings painted before the glass, feathered by mask-image (never a gradient background-image)"
    - "Story cards: in-flow swirl block above or below the lines, per-card colour from a class custom property (--num), never style="
    - "Field palette prop (data-art-palette) read by the stripes gate"
key-files:
  created:
    - public/art/sw-ink-*, sw-iris-top-*, sw-dusk-*, sw-reverb-*, sw-echo-*, sw-pearl-*, sw-ember-* (avif, webp, provenance json)
  modified:
    - scripts/art-crops.py
    - scripts/layout-stripes.cjs
    - src/components/Field.astro
    - src/config/art-manifest.json
    - src/pages/index.astro
    - src/styles/global.css
    - .planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-UI-SPEC.md
  deleted:
    - public/art/ev-close-*, public/art/ev-tile-c-* (16 files)
key-decisions:
  - "Exhibit band sits lower-mid on desktop (60% of the section) and pools under the receipt on phones, because the depth gate's half-viewport windows needed lit pixels there; DEPTH thresholds untouched"
  - "ev-tile-d (violet) rejected for the Exhibit opener on render (flat, muddy); replaced by a new sw-echo crop"
  - "Hero field is pure CSS (radial gradients plus a noise ::after), so it is never an LCP candidate"
requirements-completed: []  # HOME-01 and BRAND-01 are addressed, deliberately not marked complete (quick task)
---

# Quick 261205-q4k: Wave A home rework Summary

Wave A home reworked so the owner can re-review it before Plan 10: coloured full-bleed moments alternating with void, Wrapped-style story cards on real swirl art, openers recomposed, stripes gate re-scoped, small re-check fixes in, every Wave A gate green and evidence recaptured.

## Commits

| Task | Commit | What |
|------|--------|------|
| 1 (tracer) | `8a3d9e3` | six `sw-*` crops, `ev-close` retired, Field `palette` prop, re-scoped stripes gate, CSS hero field, `sw-pearl` and `sw-ember` bands, UI-SPEC passages |
| 2 | `a1d5da2` | story cards, recomposed openers, opener gate, `sw-echo`, `ev-tile-c` retired, UI-SPEC passages |
| 3 | `472a69a` | N1, N3, N5, Finish A and C |

W2 asked for sub-steps if useful. I kept Task 1 as one commit: the crop and manifest change retires `ev-close`, which the page still imported, so a crops-only commit would not have built.

## What the page does now

- **Hero:** `.ch-hero::before` is three radial gradients (teal, periwinkle, coral, sampled from `sw-ink` and `sw-iris-top`, nothing in hue 125 to 160), masked to fade into the void above and below, plus a noise `::after` (opacity .35, overlay) so it dithers instead of banding. Palette `aurora`. LCP stays `ev-cover` (390) and the h1 (1440).
- **Exhibit:** `sw-pearl` band, first child of the section, behind the plate and receipt. The `.exhibit-case` panel is gone (N2 and the warm cast). From 52rem it sits at 60% of the section, 31vw capped at 28rem high, feathered by two intersected masks (top and bottom, left and right), so it is a centred field. On phones it is a 26rem pool anchored 5rem below the receipt's foot with a vertical feather only.
- **Signup:** `ev-close` plate retired; `sw-ember` band anchored to the section foot, 28rem, vertical feather. The panel is in normal flow (no negative margins). Glass spill retinted from `#8d9bc5` to `#d98a78` (kept the class `spill-close`).
- **Story cards:** 60 on `sw-ink` (teal `#51c4cc`, top edge), 18+ on `sw-iris-top` (periwinkle `#9a9bfd`, bottom edge), 0 on `sw-dusk` (amber `#fdcc6f`, top edge). Dark `--surface-2` cards, swirl in flow, masked into the card, number coloured from the swirl.
- **Openers:** from 60rem the Fine opener joins the bento grid (`.run` is `display: contents`) and the 60 and 18+ cards rise beside the h2. How gets an art-only `sw-reverb` card, Exhibit an art-only `sw-echo` card. Phones are unchanged.

### W1: Exhibit versus signup composition

Checked on the 1440 and 390 renders (`.impeccable/review/v3/a/cards/section-exhibit-*`, `section-updates-*`, and the full-page shots).

- **1440:** different composition and not a repeated bottom stripe. The Exhibit band is a centred field, feathered on all four sides, behind the plate and receipt, and visible left and right of them. The signup band is full width and anchored to the foot. Heights differ (26 to 28rem against 28rem), and a void opener and deck zone of about 480px separates them.
- **390:** weaker. The depth gate forced the Exhibit band to a bottom pool under the receipt (see Deviations), so both bands are bottom pools there. They differ in height (26rem versus 28rem), the Exhibit one is mostly hidden behind the receipt glass, and the void opener and deck sit between them, so it does not read as one stripe. I would call it acceptable but not a strong differentiation. The owner should look at it on the relay.

## Gate changes (before and after)

| Gate | Before | After |
|------|--------|-------|
| `layout-stripes.cjs` failure categories | page-level art fields, full-bleed section art, gradient or solid band, art without data-art-family, image shown twice, same family in one window, art families | removed: **full-bleed section art**, **gradient or solid band**. Added: **art without data-art-palette**, **adjacent full-bleed same family or palette**, **opener without art beside it** (a tightening). Kept: the other five. |
| CSS bands | failed | one passing `report:` row listing them; still feed adjacency as family `band` |
| Stripes widths | 320, 390, 1440, 2560 | 320, 390, **960**, 1440, 2560 |
| Stripes self-check viewport | 800x600 | **1000x700** (the opener check starts at 960) |
| Stripes self-check bad-page `minFamilies` | 6 | **99** (the bad page now has more than 6 families, so the family-count failure needed a higher bar to still trip) |
| `ADJ_OK` | `[['ev-step1','ev2-step3']]` | unchanged |
| `HOME` | 11 crops, 290,083 B | **16 crops, 315,044 B** (measured largest-width AVIFs) |
| `BUDGET_HOME` / `BUDGET` / `BUDGET_LCP` | 350,000 / 120,000 / 200,000 | unchanged |
| `GREEN_MAX` | .015 | unchanged (every new crop 0.00% green) |
| `DEPTH` thresholds in `glass-layout.cjs` | frozen | unchanged; the chapters were changed instead (below) |
| `CATS`/self-check proofs | n/a | the self-check now proves family, palette and CSS-band adjacency messages, the missing-palette case, the report row, and the opener branch (including the `.ch-next` exemption) |

HOME is now: `ev-cover, ev2-tile-b, ev2-tile-a, ev-step1, ev-step2, ev2-step3, ev2-tile-e, ev2-tile-d, ev-exhibit, sw-pearl, sw-ember, sw-ink, sw-iris-top, sw-dusk, sw-reverb, sw-echo`.

## Crops: provenance, re-boxes and swaps

All made by `scripts/art-crops.py`, each carrying the embedded sanitised source id and a `.json` sidecar. Every one is Wrapped campaign art, so **each inherits the O15 blocker, "license or replace before deploy"**.

| Crop | Source (folder/picture) | Box | Widths | Use |
|------|------|------|------|------|
| `sw-ink` | listener_experience / 26W_MinsListened_01 | (0,1300,776,1672) | 480, 776 | 60 card |
| `sw-iris-top` | listener_experience / 26W_Audiobooks_01 | (0,170,912,740) | 480 | 18+ card |
| `sw-dusk` | other / Blue_2026Wrapped_ | **(480,0,1120,330)** | 480, 640 | 0 card |
| `sw-reverb` | other / 1.Reverb-P_ | (0,0,640,330) | 480, 640 | How opener card |
| `sw-echo` | other / 4.Echo-P_ | **(1200,0,1840,330)** | 480, 640 | Exhibit opener card |
| `sw-pearl` | other / 3.Bass-P_ | BOTTOM | 1600 | Exhibit band |
| `sw-ember` | other / Pink_2026Wrapped_ | BOTTOM | 1600 | signup band |

- **Re-boxes:** `sw-dusk` from the planned (0,0,640,330) to (480,0,1120,330), because the first box was 22% olive and showed no amber; `sw-echo` went from (560,0,1200,330) (15.6% olive, reads green) to (1200,0,1840,330) (7.4%).
- **Swap:** the Exhibit opener planned for `ev-tile-d` (violet, Genre_04) rendered dark, flat and muddy, and the fallback `ev-tile-a` read as one flat amber blob. I added `sw-echo` instead. `ev-tile-d` stays in `CROPS` as a spare, out of HOME. Beat-P's top is the same swirl as Blue_2026Wrapped's, so it was not used.
- **Retired:** `ev-close` (Task 1) and `ev-tile-c` (Task 2), CROPS entries and 16 files; the orphan check passes.
- `sw-reverb` and `sw-pearl` share the -P palette, two chapters apart. Allowed and recorded.
- Distinct swirl stems on `/`: 7, each from its own reference picture. Families on `/`: 13.

## Deviations from Plan

**1. [Rule 1 - Bug, depth gate] Exhibit and signup geometry tuned to the unchanged depth gate.**
Several half-viewport depth windows failed on the first renders (390 at y=5064 to 5908, 1440 at y=4500) because the new sections left long void stretches or the page height moved the step grid. I changed the chapters, never the numbers. Final values, all in `index.astro`:
- Exhibit band: desktop `inset-block-start: 60%`, `block-size: clamp(16rem, 31vw, 28rem)` (the plan said "middle or top", which did not light the y=4500 window); phones `inset-block-end: -5rem`, 26rem; mask peaks at 24% and 84%.
- Signup band: 28rem, mask peak at 14% and 86%.
- `.ch-next`: `padding-block-start` `clamp(4.5rem, 8vw, 7rem)` (was `--chapter`), `padding-block-end` `clamp(8rem, 12vw, 10rem)` (was `clamp(5rem, 9vw, 8rem)`).
- `.close-unit` top margin `clamp(2rem, 3vw, 2.5rem)` (was `clamp(2.5rem, 5vw, 4rem)`); `.ch-fine .opener` has no extra bottom margin.
Cost: the Exhibit band is less visible on phones, and the plan's "behind the middle or top" is only met at the middle-to-lower part on desktop.

**2. [Rule 1] Crop re-boxes and the `ev-tile-d` to `sw-echo` swap** (see Crops).

**3. [Rule 2] Hero field alpha raised to .6, .6 and .34** after the first render was too faint to read as colour. Contrast and depth gates still pass.

**4. N3 already measured 0px at 1440.** After the panel removal the photo-to-caption gap was 0px (photo bottom 4632, caption top 4632). I still added `align-self: start` on `.exhibit-plate` from 52rem so the frame can never stretch under the photo at other widths.

**5. UI-SPEC committed with the task commits**, as the plan's `files_modified` lists it. SUMMARY, STATE and PLAN are not committed.

## Small fixes (all CSS, no copy)

| ID | File | Change |
|----|------|--------|
| N1 | `src/styles/global.css` | `[data-turnstile]`: transparent, 1px dashed `--hairline-strong` outline at -1px offset; box and 65px unchanged |
| N2, Finish B | `src/pages/index.astro` (Task 1) | Exhibit case panel removed, plate and receipt sit on the band |
| N3 | `src/pages/index.astro` | `align-self: start` on `.exhibit-plate` from 52rem |
| N4 | `src/pages/index.astro` (Task 2) | `hyphens: manual` on `.tile-fact .line` |
| N5 | `src/styles/global.css` | pip comment now states 30px |
| Finish C | `src/styles/global.css` | differs pip half and rim on `--meta` instead of `--heading`; agrees stays the brightest |
| Finish A / F11 | `src/pages/index.astro` | chips `white-space: nowrap`; one chip per row below 24rem (2x2 fits at 390, not at 320) |

## Verification

All green at `472a69a`:
`npm run check` (0 errors), `npx vitest run`, `check-brand.sh` (BRAND OK), `art-crops.py --check` (CROPS OK, 22 entries), `smoke.sh` alone (SMOKE OK; I closed my wrangler dev on 8790 first so D1 and ports were not shared), `glass-suite.sh --wave A` (GLASS SUITE OK), `layout-stripes.cjs --self-check` (SELF-CHECK OK), `copy-freeze.py` (COPY FROZEN OK, 5 pages, 244 items, unchanged baseline), and the two plan assert calls (EXPAND OK, REWORK OK).

Measured on the final suite: LCP is `ev-cover` at 390 and the h1 at 1440; depth min non-void 17.0% at 1440, ground 0.0019, weakest glow a .0319, b .0233, c .0152; card contrast on rendered pixels: 60 figure 7.59, 18+ figure 6.40 (1440) and 5.17 (390), 0 figure 8.36 to 10.62, card lines 7.2 to 13.7, green share 0.00%.

### CLS re-runs (exact-zero line)

Not a code change; the check was never edited. Across the task, `glass-suite.sh` failed on the exact-zero layout-shift line alone in these runs (widths in brackets, value): 2560 (0.0000333), 390 (0.000195), 1280 (0.000120), 1440 (0.000105, twice with the same value), 1024 (0.000151) with 2560 (0.000114), 1920 (0.0000592), 1280 (0.000120). Each was followed by a re-run; the last two suites (Task 2 and Task 3) passed first time after the re-runs.
- Cause found: a debug copy of the layout gate (in `/tmp`, not in the repo) against a cold wrangler instance logged the shift as a text node in the hero (a 15px-high, 901px-wide line, the hero note) at t=953ms with unchanged rects, i.e. a sub-pixel font-swap shift on a cold server. Against a warm server the layout gate passed 6 of 6 times standalone.
- This is the same pre-existing flake the plan described. It looked more frequent this session than the "about 0.0001" note implied, so the owner's pending "CLS tolerance" item is worth deciding.

## Evidence and renders

- Full page: `.impeccable/review/v3/a/desktop.png`, `mobile.png` (capture log `/tmp/recap/cap.log`: 0 unloaded images in both; `cap.cjs` now exits 1 on any unloaded image).
- Rest shots: `rest-1440x900.png`, `rest-390x844.png`, `rest-320x844.png`; `contrast-a.md` copied from the final suite.
- Relay shots: `.impeccable/review/v3/a/relay/1440x900.png`, `390x844.png`, `320x844.png`.
- Card and opener renders (14 images, taken from the built page on 8790 after the last source edit, `/tmp/recap/cards.cjs` exit 0): `.impeccable/review/v3/a/cards/` (6 cards, 2 opener cards, hero, `#exhibit`, `#updates` at both widths).
- Crop contact sheets: `.impeccable/review/q4k-sheet*.jpg`.
- Looked at: hero CTA fully visible at 320x844; hero field reads as colour rising under the strip at 1440 (faint on phones, where the cover covers most of it); no raster band in the first viewport; no hard band edge; cards read as story cards; opener columns filled at 1440. Motion captures were not recaptured, because no motion changed.
- Not tracked by git on purpose: `.impeccable/review/`, `references/`, `.mcp.json`, `scripts/__pycache__/`.

## Things the owner should look at

- **Olive in the swirls.** All crops pass the green gate (0.00% hue 125 to 160) but carry olive rims (olive share: `sw-pearl` 10.0%, `sw-ember` 10.3%, `sw-reverb` 8.0%, `sw-dusk` 7.8%, `sw-echo` 7.4%). On the Exhibit band and the Exhibit opener card the olive reads as green. This extends UI-SPEC open question 1; recorded there.
- The 390 composition of the Exhibit band (see W1).
- Hero field is subtle on phones.

## Still pending for the owner (unchanged)

iOS/WebKit check on a device, receipt easing, CLS tolerance, `check-predeploy.sh` wiring, "0 logins" wording, CTA target, and O6 (photo swaps). Plus the O15 license-or-replace blocker, which now covers seven more crops.

## Known stubs

None.

## Threat flags

None. No new endpoint, auth path or schema; the only new surface is static same-origin art under the unchanged CSP. Frozen files (`src/scripts/form.ts`, `src/lib/form.ts`, `src/config/legal-text.ts`, `public/_headers`), form IDs, hooks and strings are untouched, and copy-freeze passes against the 01.2 baseline.

## Ready for the owner's re-review

The page is ready for the owner's re-review before Plan 10.
- Relay: `http://10.0.10.212:4322/` (astro dev on 127.0.0.1:4321 behind socat), shots in `.impeccable/review/v3/a/relay/`.
- The built page: `http://127.0.0.1:8790/` (wrangler dev serving the final build).
- All three servers are running in Orca terminals.

## Self-Check: PASSED

Created files and commits verified (see the closing check in the run).
