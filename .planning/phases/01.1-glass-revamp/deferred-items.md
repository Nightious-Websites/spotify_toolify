# Deferred items (phase 01.1)

## From Plan 04 (out of scope, pre-existing)

- **Hero h1 at 320x844:** `glass-layout.cjs` reports `h1 does not clip (scrollWidth 255-256, clientWidth 254)`. Flaky (one run in four passed). First recorded in Plan 02's findings; the hero is untouched by Plan 04. Owner: hero fixes in Plan 06 / the sticker decision in Plan 07.
- **Hero h1 contrast at 390x844:** glyph-pixel ratio below the 3:1 large-text target (sticker overlapping "LOOK"), normal and dense passes. Plan 02 finding.
- **Forced colors:** `picture.field` on the updates section is still `display: block`. Cleared in Plan 05 (the old updates Field is gone; the only Fields left are `.backdrop` ones).

## From Plan 05 (out of scope or for Plan 06)

- **Hero h1 at 320x844 (`glass-layout.cjs`):** the same flaky `h1 does not clip (scrollWidth 255, clientWidth 254)` still fails the plan's layout command; every other layout line passes. Hero untouched by Plan 05.
- **Hero h1 contrast at 390x844 (normal and dense):** unchanged, 2.29 and 2.36 against the 3:1 target. Hero untouched.
- **Signup consent-link focus ring at 1440x900:** `glass-contrast.cjs` reports ring #4ec4cc against worst pixel #a6a5a3 (1.18). The pixel is an adjacent `text-2` glyph that paints over the ink focus halo; the link wraps at a new position now the panel content is 3px narrower. Passes at 390x844. For Plan 06 to re-measure and, if real, nudge the halo or the consent copy width.
- **`scripts/og-image.html` render:** the source now reads `bd-hero-1600.webp`; `public/og.png` was not re-rendered, so the shipped OG image is still the old art until someone captures it.
