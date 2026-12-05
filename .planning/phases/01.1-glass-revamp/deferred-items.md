# Deferred items (phase 01.1)

## From Plan 04 (out of scope, pre-existing)

- **Hero h1 at 320x844:** `glass-layout.cjs` reports `h1 does not clip (scrollWidth 255-256, clientWidth 254)`. Flaky (one run in four passed). First recorded in Plan 02's findings; the hero is untouched by Plan 04. Owner: hero fixes in Plan 06 / the sticker decision in Plan 07.
- **Hero h1 contrast at 390x844:** glyph-pixel ratio below the 3:1 large-text target (sticker overlapping "LOOK"), normal and dense passes. Plan 02 finding.
- **Forced colors:** `picture.field` on the updates section is still `display: block`. Clears when Plan 05 retires the old field crops.
