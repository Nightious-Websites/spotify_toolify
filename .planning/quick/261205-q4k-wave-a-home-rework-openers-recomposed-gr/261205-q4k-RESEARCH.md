# Quick Task 261205-q4k: Wave A home rework - Research

**Researched:** 2026-12-05 | **Confidence:** HIGH on crops, weights and gate mechanics (measured this session); MEDIUM on layout and LCP behaviour (not re-run after the change)
Repowise MCP tools were not available to this agent, so code was read directly with Read/Grep. Contact sheet of the proposed boxes (not committed, `references/` media stays out of git): `/tmp/q4k-crops.jpg`. The overview and helper scripts are in `/tmp/q4k_an.py` and `/tmp/q4k_view.py`.

<user_constraints>
Copied in substance from `261205-q4k-CONTEXT.md` (read this session): swirl art from `references/listener_experience` (MinsListened, Genre_01, Audiobooks_01/03, Podcasts_01) and the `references/other` -P plates; crop only swirl, never number/text/status bar/share button/avatar/logo/wordmark; no copy change; frozen files stay frozen; GREEN_MAX 1.5% gate decides; 120 KB per file, 350 KB HOME sum (raise only if needed, record before/after), LCP rule; stripes gate re-scoped per D-03 with a new `--self-check` bad case; never loosen a gate silently. Out of scope: Wave B, copy, photo swaps (O6).
</user_constraints>

## Summary

Three findings change the plan, so read these first.

1. **The CONTEXT claim "each MinsListened card is a different colourway" is false for the art.** Cards 01 to 05 have a byte-identical bottom swirl (max diff 0 on rows 1200-1680) and near-identical top; only the number text colour differs. 00 and 06 are the same swirl plus UI (Next button, Share pill). [VERIFIED: PIL diff, this session] So MinsListened yields ONE clean swirl: the bottom of `_01`. Colourways must come from other sources (below), or from a crop-time hue shift (tested: +40 and +200 deg give violet/amber and amber/peach at 0.00% green; +80/+120/+330 hit 6-9% green, +260/+300 read lime-green but pass the gate because the gate only counts hue 125-160. Do not use those two).
2. **Genre_01 and Podcasts_01 fail GREEN_MAX** everywhere except one dim 400x300 patch (Genre_01 `(480,550,880,850)` 0.29%). Skip both. Red_/Red2_ plates and V3 *_Red plates also fail (5-9% green). [VERIFIED: art-crops.green_share]
3. **LCP**: at 1440x900 the cover starts at y=622 and the rest of the strip sits below; a full-bleed swirl visible in the first viewport (>~190k px²) becomes the LCP element and fails `glass-layout.cjs` line 150 (`h1` or `ev-cover` only). Keep every raster band out of the first viewport, or start the hero swirl at y>=900 (1440) / y>=860 (390). [VERIFIED: layout rects measured on `dist/client`: `.strip` top 622, `.ch-hero` ends 1171 at 1440; `.strip` top 582, hero ends 1040 at 390]

**Primary recommendation:** add 5 crops (3 full-bleed from 1920 sources, 3 card-edge from card sources), render bands as `Field` pictures inside `.ch` (never CSS gradients), fade edges with `mask-image` (not a gradient `background-image`, which the stripes `band` check flags), retire `ev-close` and `ev-tile-c` to stay under the 350 KB HOME budget, and re-scope `layout-stripes.cjs` with a section-adjacency check keyed on `data-art-family` plus a new `data-art-palette`.

## 1. Crop boxes (all boxes asserted against alpha: sources carry a 1px transparent last column and rounded bottom corners, so x1 and y1 below are already inset)

Green = `art-crops.green_share` (the real gate: hue 125-160, S>.45, V>.35; the CONTEXT's s>.25/v>.2 figures are not what the script enforces). Weights = same libaom crf 28 / WebP q60 as `export()`, measured before the provenance embed (adds <1 KB). [VERIFIED: encoded this session]

| New entry | Source (`folder`, `prefix`, `size`) | Box | Out px at source scale | Green | Olive | Widths (no upscale) | AVIF / WebP KB at largest | Palette (declared) |
|---|---|---|---|---|---|---|---|---|
| `sw-ink` | listener_experience, `26W_MinsListened_01`, (777,1680) | `(0,1300,776,1672)` bottom swirl | 776x372 | 0.00% | 6.6% | (480, 776) | 11 / 21 | teal+coral+periwinkle on charcoal #1e1e1e |
| `sw-iris-top` | listener_experience, `26W_Audiobooks_01`, (913,1974) | `(0,170,912,740)` (icons end y~155, text starts ~1180) | 912x570 | 0.00% | 4.7% | (480, 912) | 39 / 47 | periwinkle+cyan+coral, olive rim |
| `sw-iris-bot` | same | `(0,1330,912,1730)` (Next button starts y~1750, x<160) | 912x400 | 0.00% | 3.9% | (480, 912) | 30 / 35 | same colourway as iris-top |
| `sw-pearl` | other, `3.Bass-P_`, (1920,1080) | `(0,680,1920,1080)` (BOTTOM const, clear of lockup 340-660) | 1920x400 | 0.00% | 10.0% | (800, 1600) | 23 / 36 | pale cyan, olive, peach on violet |
| `sw-ember` | other, `Pink_2026Wrapped_`, (1920,1080) | `(0,680,1920,1080)` | 1920x400 | 0.00% | 10.3% | (800, 1600) | 4 / 9 | coral, amber, mint on near-black |
| `sw-dusk` (optional 3rd band) | other, `Blue_2026Wrapped_`, (1920,1080) | `(0,0,1920,330)` (TOP const) | 1920x330 | 0.00% | 10.6% | (800, 1600) | 3 / 8 | blue-violet, olive, amber |

Rejected with numbers: `sw-ink-top` `(0,150,777,480)` is 69% void and 0.00% green but weak (a corner lobe), so flip `sw-ink` with CSS (`scale: 1 -1` on the picture) for a top edge instead. Mins `_00`/`_06` bottoms carry UI. Audiobooks_03 bottom is 25% olive (reads dark green). -P plates Reverb/Beat/Bass/Echo all share the pearl palette, so use one (Beat top+bottom is already `ev-close`, Echo is `ev-tile-e`).

`art-crops.py` entry shape (exclude must be set for card sources: default `(LOCKUP,)` is only right for 1920x1080):
```python
'sw-ink':      _e('26W_MinsListened_01', (0, 1300, 776, 1672), folder='listener_experience', size=(777, 1680),
                  widths=(480, 776), exclude=((0, 150), (480, 1300))),   # icons, then Nice / number / label text
'sw-iris-top': _e('26W_Audiobooks_01', (0, 170, 912, 740), folder='listener_experience', size=(913, 1974),
                  widths=(480, 912), exclude=((0, 170), (740, 1974)), avoid=()),
'sw-iris-bot': _e('26W_Audiobooks_01', (0, 1330, 912, 1730), folder='listener_experience', size=(913, 1974),
                  widths=(480, 912), exclude=((0, 1330), (1730, 1974))),
'sw-pearl':    _e('3.Bass-P_', (0, 680, 1920, 1080)),                    # default widths (800, 1600)
'sw-ember':    _e('Pink_2026Wrapped_', (0, 680, 1920, 1080)),
```
(`source()` needs exactly one match: `26W_MinsListened_01*`, `26W_Audiobooks_01*`, `3.Bass-P_*`, `Pink_2026Wrapped_*` each match one file.) Then `python3 scripts/art-crops.py --only sw-ink,sw-iris-top,sw-iris-bot,sw-pearl,sw-ember`, then `--manifest`, `--check`, `--self-check`.

**Resolution reality.** Card crops are 776-912 px wide: fine as card edges (card 166-420 css px, so up to ~2x DPR), but a 776 px ink swirl stretched full-bleed at 1440 is 1.9x (3.7x at DPR 2): do NOT use `sw-ink` or `sw-iris` as full-bleed bands. Full-bleed uses the 1920 sources; 1600 max width means 1.1x at 1440 DPR 1 and 1.8x at DPR 2 (soft liquid art tolerates it; the Field grain overlay restores tooth; the existing shortcut comment in art-crops already accepts this; add 1920 if a reviewer flags softness: ~+10 KB).

**HOME budget (350,000 B).** Current sum 290,083 B over 11 entries. [VERIFIED: `home_sum()`] Adding all five new crops at the table widths gives about 290 + 11 + 39 + 30 + 23 + 4 = 397 KB: over. Recommended: retire `ev-close` (-33,167, allowed by open D-14: the Updates swirl band replaces it) and `ev-tile-c` (-10,012, replaced by a swirl in the "0" card) and give `sw-iris-bot` widths `(480,)` only (2 KB): sum is about 247 + 11 + 39 + 2 + 23 + 4 = ~326 KB, no raise needed. Retired crops must be removed from `CROPS`, `HOME`, `public/art/` (the `orphans()` check fails on leftovers) and `art-manifest.json` (`--manifest`). Add the new names to `HOME` (else `check()` does not count them). All files stay far below 120 KB each; LCP stays `ev-cover` (74.6 KB of 200 KB).

## 2. Code changes

- `scripts/art-crops.py`: entries above, `HOME` tuple, delete `ev-close` / `ev-tile-c` if retired. Update the docstring count comment ("12 crops ... 9 families") and the "Wave A" budget comment. No logic change.
- `src/config/art-manifest.json`: regenerate with `--manifest` only (`--check` byte-compares it with `manifest_text()`).
- `src/components/Field.astro`: add one optional prop, emitted as an attribute (palette is declared at the call site, so no manifest schema change and no TS-typing churn across the 17 existing keys):
```astro
palette?: string;   // data-art-palette: coarse colourway, read by layout-stripes for full-bleed neighbours
...
<picture class:list={['field', { 'no-grain': !grain }, cls]} data-art-family={family} data-art-palette={palette}>
```
  Keep `grain` true for swirls (the gradient art needs tooth); it is already `forced-colors: display none`, so bands vanish correctly in forced colours and the contrast gate's `picture.field display none` assertion stays at 0.
- Families (new, one per colourway so the 900px same-family window rule cannot trip across cards): `wave-ink`, `wave-iris`, `wave-pearl`, `wave-ember`, `wave-dusk`. Keep `swirl` for `ev-step2`. Page count stays well above the 6-family minimum (grillz, ashtray, party, melon, swirl, candle + 4 to 5 new).
- `sw-iris-top` + `sw-iris-bot` in one card are the same family inside 900px: either put them in two different cards, use one per card, or add `['sw-iris-top','sw-iris-bot']` to `ADJ_OK` (precedent: `['ev-step1','ev2-step3']`).
- Call-site LCP: bands use `load="lazy"`, `sizes="100vw"`, never `high`. Hero band must start below the first viewport (see summary item 3).

## 3. Stripes gate re-scope (`scripts/layout-stripes.cjs`)

Current behaviour (read in full): every full-bleed non-page art fails (`full-bleed section art`), plus `band` (any non-fixed element/pseudo >=90% vw with `*-gradient(` in `background-image`, or a solid non-ground `background-color`), duplicate stems, no-family, same-family-within-900px, family minimum, at most one page-level field.

Change:
1. `scan()`: also return `sections`: top-level `section` elements in DOM order (`[...document.querySelectorAll('section')].filter(s => !s.parentElement.closest('section'))`), each with `name(s)` and, from the art items whose `section === name` and `full && !page`, its `family` and `palette` (`host.dataset.artPalette`). Add `palette: host ? host.dataset.artPalette || null : null` to each art item.
2. `judge()`: delete the `stripes` loop. Replace with: a full-bleed art item with no `palette` fails (`art without data-art-palette`); for consecutive sections `i`,`i+1` that both hold full-bleed art, fail `adjacent full-bleed same family or palette: A / B` when families or palettes match. Sections with no full-bleed art pass the pair (this is what lets photo and swirl alternate). Keep the page-level field count, `band`, no-family, duplicate-stem, same-family-window, and family-minimum checks unchanged. `band` must stay: it is what keeps CSS gradient/solid stripes (the 01.1 failure) out, so swirl bands must be raster `Field`s and any feather must use `mask-image` on the picture, never a `linear-gradient` background on an element >=90% wide (a scrim pseudo would trip `band`).
3. `CATS`: replace `'full-bleed section art'` with `'adjacent full-bleed same family or palette'` and add `'art without data-art-palette'` (the self-check compares the exact category set, so update `want`).
4. Self-check bad case (inline styles are fine in the self-check strings): two adjacent `<section>`s each with a full-bleed `<div data-art-family="same" data-art-palette="p" style="background:url(/a/x-one.webp)">` / `.../x-two.webp`, plus (for the palette branch) a third section with a different family but the same palette. Also give the existing `.raster` bad section a palette so only the intended categories fire. Good case: three sections full-bleed/none/full-bleed with different family and palette, plus the existing rail and far-apart repeat. The self-check must still print `SELF-CHECK OK`.
5. `glass-suite.sh` needs no change (`--families 6` for `/`).

Declared palettes for the home (hand-declared; measured top hues above): hero `pearl-olive` (`sw-pearl`), fine/updates alternate `ember-coral` and `dusk-olive`. `pearl` and `dusk` share an olive signature, so never make them neighbours.

**Other gates and what reacts to swirl surfaces**
- `glass-contrast.cjs` selector `V3 = '.glass-1, .glass-2, .glass-3, .tile, .r-quote, .plate-caption, .ch, .site-footer'`: every text node in any `.tile` or `.ch` is judged against the brightest and darkest rendered pixel under its rect with text hidden, so swirl under any glyph fails. Rules: no text directly on a swirl; swirl lives only in a masked edge zone that ends before the text rects; the signup panel text sits on the glass tint, so put the DARK-dominant band (`sw-ember`) behind the glass, not `sw-pearl` (bright, near-white highlights; 0.84-alpha ink over L~0.9 leaves ~5:1, too tight for `--text-2`). Number text on cards is large text (3:1); small lines need 4.5:1. Green share is judged behind panels with the glass stripped (`bareCss`), so every new crop must keep 0.00% green (they do).
- `glass-layout.cjs` depth gate (frozen thresholds, `DEPTH` lines 236-252): all are minimums on non-void share, hue bins and a maximum void run, so added swirl only helps; none needs to change. Watch two maxima: `ground` (quietest 24px patch <= 0.0042) is a min over patches so safe while the masthead stays void; `glow` (24px under each `.plate`, by tier) is unaffected unless a swirl sits under a plate bottom (it then reads the swirl, which only raises luminance). New card art must NOT use class `.plate` (it would add a glow check and the `plateTier`).
- `check-glass-css.sh`: rule 5 (no `style="` in built HTML: set per-card colours with classes, e.g. `.card-ink { --num: #4cc4cc }`, never `style=`), rule 6 (no `will-change`, `.drift`), rule 7 (`data-art-family` present), rule 10 (all 31 VOCAB classes must still be defined in built CSS: do not delete rules for `plate-c`, `strip`, `unit`, `close-unit`, `signup-panel`, `tile-tint`, etc., even if retiring `ev-close`). New classes (`band`, `card-*`) are free.

## 4. CSS approach (strict CSP: stylesheet rules only; `img-src 'self' data:` is already in `_headers`, frozen)

[CITED: modern-web-guidance `teaser`] fade edges with `mask-image: linear-gradient(...)`, not an overlay, and a `backdrop-filter` element must not be a descendant of the masked element. Baseline `newly`: no fallbacks needed for `mask-image`.

**Full-bleed band (not a stripe).** Sections are already full width, so no `100vw` (it overflows by the scrollbar width). Band is an absolutely positioned `Field` inside the section:
```css
.ch { position: relative; isolation: isolate; }               /* in global.css; .ch stays in VOCAB */
.band { position: absolute; inset-inline: 0; z-index: -1; pointer-events: none; }
.band-lo { inset-block-end: 0; block-size: clamp(14rem, 30vw, 28rem); }
.band-hi { inset-block-start: 0; block-size: clamp(8rem, 16vw, 14rem); }
.band :global(picture.field) { block-size: 100%; --art-pos: 50% 60%;
  mask-image: linear-gradient(to bottom, transparent, #000 38%, #000 62%, transparent); }
```
Anti-stripe design rules (the 01.1 failure was uniform per-section bands): vary height and edge (hero rises from below the strip, fine hangs from its top, updates is tall behind the panel), let How and Exhibit stay photo-and-void with NO band, and never fill a full section height. The mask feathers all edges so the charcoal ground of the source (#1e1e1e) never shows a hard rectangle against #08080b. The glass panel stays a sibling of the picture inside the same `.ch` (as `.signup-panel` already is of the plate); the masked picture is never an ancestor of glass. Note `ev-close` currently pins `.close-unit .plate`/`picture.field` rules; remove them with the plate.

**Wrapped story card** (the three `.tile-fact` tiles: `60`, `18+`, `0`; markup and strings unchanged, add a `Field` as the first child and a per-card class). Replace the solid `--acc` fill of `.tile.r-sixty` (yellow, on-acc text) with the dark card:
```css
.tile.card { position: relative; isolation: isolate; overflow: clip; background: #1e1e1e; border-color: var(--hairline-strong); }
.card :global(picture.field) { position: absolute; inset-inline: 0; z-index: -1; block-size: 42%; }
.card-bot :global(picture.field) { inset-block-end: 0; mask-image: linear-gradient(to top, #000 30%, transparent); }
.card-top :global(picture.field) { inset-block-start: 0; mask-image: linear-gradient(to bottom, #000 30%, transparent); }
.card .fig { color: var(--num); }          /* large text: 3:1 needed */
.card .line { color: var(--heading); }      /* 4.5:1 on #1e1e1e, never on swirl */
.card-ink { --num: #4cc4cc; } .card-ember { --num: #f4948c; } .card-iris { --num: #9a9af8; }
```
Number colours sampled from the references: teal #4cc4cc (8.3:1 on #161616), coral #f4948c (7.8:1), amber #fcc46c (11.0:1), lime #ccec74 (13.1:1); periwinkle `#9a9af8` is `[ASSUMED]` (measure before use). One swirl image per card; swirl zone is 42% of card height and the text block must end above it, so raise `.tile-fact` `min-height` (12rem today: the "0" card is 192px tall at 390 and 250px at 1440, too short to hold a 72-112px figure, a 2-3 line caption and a swirl edge; size it to ~18-20rem, or let the card span 2 grid rows). Set `hyphens: manual` on `.tile-fact .line` (N4: it is `hyphens: auto` at index.astro line 558).

**Openers (F12 / O1 A).** At >= 60rem `.opener` is `grid-template-columns: 1fr 1fr` and the h2 occupies the left 608px of a 1248px wrap, leaving the right column empty (measured h2 `x=96 w=608`). Put a decorative `Field` (swirl card or photo plate, empty alt, no text, `aria-hidden`-equivalent via `alt=""`) in the second column, `display: none` below 60rem so the stacked layout is unchanged and its lazy image never loads on phones. Candidates: How gets a swirl card (`sw-iris-top` at width ~480, or a framed photo plate if kept under the one-image-once rule), Fine and Exhibit get the next-colourway card or a plate; `ch-next` already centres its opener (single column), so skip it. Moving an existing stat card or plate into the opener would break the `ol.steps` / `.run` structure, so use new decorative art instead (no copy changes).

**Pitfalls**
- Upscaling: never use `sw-ink` / `sw-iris` as a band; cap card images with `max-inline-size` equal to their width at 2x.
- CLS: `Field` always emits `width`/`height` from the manifest and the band has an explicit `block-size`, so no shift; the pending CLS flake is unrelated and stays on the owner list.
- LCP: only `ev-cover` or the h1 may be the last LCP element at 390 and 1440 (`glass-layout.cjs:150`). Keep bands out of the first viewport; if the hero swirl must show above 900px at 1440, test by running the layout gate before committing to the position.
- `backdrop-filter` over images: glass blur still samples the swirl (good for the signup); do not put `opacity`, `filter`, `mask` or `mix-blend-mode` on an ancestor of a glass element (backdrop root, `[ASSUMED]` from the spec; the teaser guide states the same masked-ancestor rule).
- Forced colours: `Field` hides pictures, so a card must keep a readable solid `background` (set above) and `border-color` is overridden by system colours automatically.

## 5. Integration risks and checks

| Risk | Where | Action |
|---|---|---|
| Copy freeze | `test/copy-frozen.test.ts`, rendered copy vs 01.2 baseline | Decorative art carries no text; only move/restyle existing nodes; tests: `npx vitest run`, rendered diff against baseline |
| Rule 10 vocabulary | `check-glass-css.sh` | Keep all 31 listed classes defined; retiring `ev-close` leaves `.close-unit`/`.plate`/`.signup-panel` rules in place |
| Depth thresholds frozen in Plan 06 | `glass-layout.cjs` `DEPTH` | No change needed; record "unchanged" in SUMMARY; if a step now fails, fix the chapter, never the number |
| Contrast on cards and `.ch` | `glass-contrast.cjs` | Swirl zone must end above all text rects; re-run `--wave A` (390, 1440 and 320) |
| Stripes gate | `layout-stripes.cjs` | Re-scope as section 3, run `--self-check` first, then `--families 6` on `/` at 320/390/1440/2560 |
| CLS flake, receipt easing, `check-predeploy.sh` wiring, "0 logins" copy, CTA target, O6 | owner-pending | Do not touch |
| Smoke | `scripts/smoke.sh` | Run alone (port contention with the suite); it does not assert art, so no edit expected |
| Provenance | new crops | `export()` embeds the sanitised source id; the new entries inherit the O15 "license or replace before deploy" blocker, note it in the SUMMARY; never commit `references/` or `.mcp.json` |

Gate order for the executor: `python3 scripts/art-crops.py --self-check && --check`, `npx astro build`, `bash scripts/check-glass-css.sh`, `node scripts/layout-stripes.cjs --self-check`, `bash scripts/glass-suite.sh --wave A`, `npx vitest run`, brand check, then `bash scripts/smoke.sh` alone; recapture evidence last.

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|---|---|---|
| A1 | `#9a9af8` periwinkle number colour reaches 3:1 on #1e1e1e | 4 | Large-text contrast gate fails; measure first |
| A2 | `isolation: isolate` on `.ch` and `mask-image` on a sibling picture do not create a backdrop root for the glass panel | 4 | Signup glass shows no blur; verify with the layout gate's blur/dense checks |
| A3 | Hero swirl starting at y>=900 (1440) / y>=860 (390) keeps LCP on `ev-cover`/h1; not tested after the change | 4 | LCP gate fails, move the band lower |
| A4 | Palette names are hand-declared, not computed; computed non-blue hue names agree (pearl olive, ember coral/amber, ink red/teal) | 3 | Gate passes on a wrong label; acceptable, planner may add a computed assert |
| A5 | Weights were measured without the embedded provenance block (<1 KB each) | 1 | Budget estimate off by a few KB |

## Environment Availability

Python/Pillow and ffmpeg with `libaom-av1` present (encoded this session); Playwright/Chromium via `scripts/lib/browser.cjs` present (rendered layout measured); `wrangler dev` not exercised this session.

## Security Domain

No new inputs, scripts or network surface; art is static same-origin. CSP stays `style-src 'self'`, `img-src 'self' data:` with no inline styles (rule 5 enforces it); `_headers` is frozen (rule 9).
