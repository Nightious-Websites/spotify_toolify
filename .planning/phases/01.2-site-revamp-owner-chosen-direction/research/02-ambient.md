# 01.2 direction research: Ambient canvas

**Date:** 2026-12-05. **Status:** research only. No source edits, no commits.
**Brief:** one continuous art field behind the whole page. Frosted cards float over it. Sections differ only in composition (offset, scale, overlap, alignment, density), so the page never reads as stripes.
**Method:** refero-design (styles first, then screens). I ran 6 style searches and 2 screen searches, opened 4 full styles and 1 full screen, and checked every pick against `00-excluded-references.md` and `01.1-DESIGN-RESEARCH.md` by ID and brand. Excluded and rejected while searching: Luma (01.1 used Luma screens), Mercury, Reclaim, Partiful, MeltKit, Pryzm, Frame.io, Bento.

---

## Task A: Refero references (5)

### R1. BlueYard, "futures in suspension" (primary: composition and field logic)
- **Refero style:** `b5e82aad-6582-46fb-88c0-fd7e29dd4808` (blueyard.com)
- **Preview:** https://images.refero.design/videos/blueyard.com/a1ee0137-b6bb-48ed-b76e-253ba0ec8f57/keyframes/0.jpg
- **Why it leads:** it is the one reference that *declares* this exact mechanism: "Continuous light field · level 1: `position: fixed; inset: 0; z-index: -1`", plus "make the atmosphere the page, not an illustration slot". Its don'ts read as our anti-stripe rules: "do not turn every scene into a colored panel inside a white page" and "do not terminate the scene with an unrelated dark sitemap band".
- **Take:**
  - **Composition:** chapter prose sits in one narrow column (386–475px) on the left or right third, and the opposite side stays open for the art. Sides alternate between chapters. Proof is "filed": a 962px field of 4 staggered columns, 24px gaps, offset 60px vertically.
  - **Hierarchy flip:** the real heading is a small mono label; the larger line under it is prose (`eyebrow` 12px mono → `statement` 24px/1.2).
  - **Instrument chrome:** a fixed chapter counter at lower left (slashed-zero `01 / 05`, 1px hairline box, 0 radius) gives position without section bands.
  - **Palette (theirs, for reference only):** blush base `#fff6f4`, blue-black `#090b11`, reading ink rgba(9,11,17,.8), ice tag `#bfe0f7`.
  - **Type:** Instrument Sans 400 at 48px, -0.03em; Geist Mono 500 uppercase labels.
- **Do not take:** the orb or sphere art, the 0-radius white menu square, the news tape. Its proof cards are opaque white paper and explicitly *not* glass. We use that paper treatment for one object only, the receipt (see the composite).
- **Maps to:** whole-page structure; hero (copy beside the lit part of the field); steps (staggered filed columns); chapter counter.

### R2. Superwhisper, "dusk-lit desktop theatre" (dark ground, stacked translucent sheets)
- **Refero style:** `bc9354a4-106c-4284-a8a3-04763934bb84` (superwhisper.com)
- **Preview:** https://images.refero.design/videos/superwhisper.com/74898035-9c2c-47f5-8a88-9624f8f3a599/keyframes/0.jpg
- **Take:**
  - **Dark-ground reading:** "Black is the connective tissue, not another card color… the canvas continues between modules instead of becoming a grid of full-width colored bands." This holds the field together in its dark stretches.
  - **Translucent proof frame:** `background: rgba(255,255,255,.4); border-radius: 8px; backdrop-filter: blur(10px); box-shadow: 0 0 10px rgba(0,0,0,.3)`. Two or three offset sheets are slightly rotated behind one opaque bright sheet (`#fff`, radius 24px, shadow `0 1px 4px rgba(0,0,0,.25), 0 4px 59px rgba(0,0,0,.1)`). The rule is "keep text on the opaque inset".
  - **Dusk palette:** midnight `#00052e`, indigo `#29285e`, violet `#543c7b`, mauve `#855a92`, rose `#c386ab`; silver body `#c4c5c9`; hairline rgba(255,255,255,.1).
  - **Type:** Inter 600, 48/51 centered.
- **Maps to:** the receipt, as a stack of glass sheets with one paper receipt on top. The dark field stretches behind steps and trust.

### R3. me.sh, "luminous human orbits" (glass material, constellation)
- **Refero style:** `a95bf7f0-1bdf-4244-af6c-eb1f35325cfd` (me.sh)
- **Preview:** https://images.refero.design/videos/me.sh/a422abe7-0023-4b1b-945e-33dfe965bfc8/keyframes/0.jpg
- **Take:**
  - **Pearl card (porcelain glass):** `background: linear-gradient(#fff, rgba(255,255,255,.5)) rgba(149,149,149,.06); border: 1px solid #eceae8; border-radius: 16px; box-shadow: 0 4px 8px -2px rgba(165,160,152,.16), inset 0 -10px 6px rgba(255,255,255,.5), inset 0 -16px 24px rgba(255,255,255,.24)`. It has a white top face and a translucent, luminous lower edge, and this is the base of our glass spec.
  - **Glass tray:** `backdrop-filter: blur(16px) saturate(1.5)` with a top reflection gradient. Rule: "reserve glass for floating controls, not every content block". We follow it: glass is for cards and chips, and prose sits bare on the field.
  - **Primary key:** an ivory face `#fdfcfa`, 14px radius, inside a softly lit surround (`0 0 4px 1px rgba(255,255,255,.98)`). This is our hero CTA on the dark field.
  - **Connected human constellation:** circular nodes joined by 1px luminous lines, with small translucent caption tags. It fits "two people whose clues connect".
  - **Type:** condensed humanist display (Verlag Condensed / Barlow Condensed) with positive tracking. Noted but not adopted (see the type pairing).
- **Maps to:** glass card spec, hero CTA, privacy (constellation of 4 tags).

### R4. mymind, "prismatic thought bubbles" (inline clue capsules, halo light)
- **Refero style:** `ee688af5-ff17-4083-bd98-aa10bd7da8ca` (mymind.com)
- **Preview:** https://images.refero.design/videos/mymind.com/e012b780-ca30-44fb-bd98-1fa76cf9dec2/keyframes/0.jpg
- **Take:**
  - **Inline noun capsules:** "small colorful nouns interrupt otherwise plain sentences: 18px semibold inside 35px-high, 1px outlined capsules, 4px 18px padding, nearly transparent wash". Outline hues: lemon `#ffcf27`, apricot `#e98f53`, coral `#ea726b`, sky `#99d2fb`, orchid `#e48abf`. For Toolify these are **clues** ("Lisbon", "29", "star sign") set inside the hero sub and the step copy. This is the page's one memorable detail.
  - **Prismatic oval halo:** a crisp white ellipse over a blurred conic glow (60px blur). We don't use the ellipse, but it backs the idea of "light around a clear reading area": keep one quiet zone in the field per reading block.
  - **Curated collage rule:** "real output cards with overlapping depth, not blank rectangles". The hero's floating clue chips must be real clue content.
- **Do not take:** its colored chapter bands (the orange chapter, the blush closing). That is exactly the stripe pattern we are removing.
- **Maps to:** hero clue chips, inline clues in step copy, the receipt's clue rows.

### R5. Sunsama signup (screen: offset form on a soft field)
- **Refero screen:** `795c6005-0a18-4631-91e6-37bbc9d1ae7f`, https://refero.design/pages/795c6005-0a18-4631-91e6-37bbc9d1ae7f
- **Preview:** https://images.refero.design/screenshots/sunsama.com/desktop/795c6005-0a18-4631-91e6-37bbc9d1ae7f_preview.jpg
- **Take:**
  - **Composition:** the form column (480–600px) sits right of centre over the brightest part of the field, with 35–45% of the width deliberately empty on the left. Content sits in the top third, not dead centre.
  - **Form:** email input and button joined in one pill row (input 44–52px high, radius 999px, 1px warm border), with short reassurance lines under it. Their palette, for reference only: `#fbf9f7`, `#fbddcb`, `#fbdbd4`, ink `#353132`, CTA `#f98c22`.
- **Maps to:** the signup. Keep the offset and the quiet empty side. Our form has a required consent checkbox and a note, so use a stacked layout (input, then a full-width button) rather than the joined pill when the card is narrow.

**Why these five differ:** R1 is a light cinematic field with an editorial grid. R2 is a dark dusk theatre with physical stacked sheets. R3 is porcelain glass with luminous orbits. R4 is light editorial with inline colour capsules. R5 is a concrete conversion screen. They give five different jobs and no shared signature.

---

## Composite: "Listening field"

**Reference lock**
- **Primary:** R1 BlueYard for the field mechanism and chapter composition.
- **Preserve:** one fixed full-bleed field; bare prose on the field in narrow side columns that alternate sides; staggered "filed" cards; small mono label above larger prose; the fixed chapter counter.
- **Borrow only:** R2 stacked translucent sheets (receipt only); R3 pearl glass, ivory key and constellation; R4 inline clue capsules; R5 offset signup.
- **Role rules:**
  - Glass is for cards and chips; prose is never boxed.
  - Opaque paper is for the receipt only.
  - Capsule hues belong to clues only, never headings.
  - The ivory key is the hero CTA only.
- **Reject:**
  - per-section backgrounds or tints;
  - full-width colour chapters (mymind, Superwhisper's proof band);
  - orb or sphere art;
  - lime or green actions;
  - a centred eyebrow-h1-sub-CTA stack;
  - three equal cards in a row.

### Type pairing
- **Display and text:** **Instrument Sans** (variable, wght plus wdth; `@fontsource-variable/instrument-sans`). Display is 400 at clamp(40px, 3.4vw, 56px), -0.03em; statement 500 at 22–24px/1.2; body 400 at 16–17px/1.5.
- **Labels, clues, receipt:** **Geist Mono** (`@fontsource-variable/geist-mono`), 500, uppercase at 11–12px, 0.02em, used for eyebrows, the chapter counter and receipt rows. Clue capsules stay sentence case in Instrument Sans 600 at 15–16px.
- This replaces Archivo plus Figtree. Mono for the receipt is earned, because receipts are printed in mono. I rejected a condensed display (me.sh) because the page already has enough personality in the field, and a condensed face would push it toward poster.

### Palette (hexes sampled from the field source with PIL, except where marked)
| Role | Hex | Source |
|---|---|---|
| Field ground (dark stretches) | `#202120` | swirl, 34% of field pixels |
| Page `background-color` before the image paints | `#1b1b1d` | derived, a shade under the ground |
| Ice highlight | `#c9f1ff` | swirl |
| Periwinkle | `#a4b3ff` | swirl |
| Violet | `#9b8af5` | swirl |
| Rose | `#df7b94` | swirl |
| Coral | `#d16d52` | swirl |
| Teal | `#76d1d9` | swirl |
| Olive rim (present in the art, **never used as a UI colour**) | `#434d28` | swirl, 3.9% |
| Ink on field | `#f7f5fb` | derived |
| Muted on field | `#c9c4d6` | derived; check 4.5:1 on `#202120` |
| Ink on glass and paper | `#17151f` | derived |
| Muted on glass | `#4a4658` | derived |
| Receipt status: agrees | `#1f7a82` | teal darkened for AA on white; measure |
| Receipt status: differs | `#a8492f` | coral darkened; measure |
| Receipt status: not shared | `#6a6480` | derived; measure |
| Clue capsule outlines (decorative, clue-only) | `#a4b3ff` / `#df7b94` / `#76d1d9` / `#c9f1ff` | swirl, in place of mymind's lemon and orange |

Every "derived" value is a starting point. The UI-SPEC must measure contrast over the real rendered field.

### Glass card spec ("pearl glass", R3 adapted for a dark, saturated field)
```css
.glass {
  background: linear-gradient(180deg, rgb(255 255 255 / .80), rgb(246 242 252 / .62));
  backdrop-filter: blur(24px) saturate(1.6);   /* saturate pulls swirl colour into the milk */
  border: 1px solid rgb(255 255 255 / .55);    /* rim */
  border-radius: 20px;
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / .9),        /* bright top edge */
    inset 0 -12px 24px rgb(255 255 255 / .22),  /* luminous lower edge (pearl) */
    0 24px 60px -24px rgb(8 6 20 / .55);        /* lift off the dark ground */
  color: #17151f;
}
@supports not (backdrop-filter: blur(1px)) { .glass { background: rgb(250 248 253 / .95); } }
```
- **Chip variant** (hero clues, trust tags): same material, radius 999px, padding 6px 16px, blur 16px, and a 1px outline in the clue hue instead of the white rim.
- **Paper** (receipt only): `#fff`, radius 0, no blur, a perforated top edge (radial-gradient mask), shadow `0 1px 4px rgb(0 0 0/.25), 0 4px 59px rgb(0 0 0/.1)` (R2's quotation sheet).
- **Sheets behind the receipt:** `rgb(255 255 255/.4)`, blur(10px), radius 8px, rotated +3° and -5° (R2).
- **How this differs from 01.1:** 01.1 used dark smoked glass with dark tint. This is milky, light glass with dark ink on a dark, colourful field, a visible change of material that keeps the frosted feel the owner liked.

### The field
- One `<img>` (the `am-field` entry below) in a fixed layer: `position: fixed; inset: -6vh -4vw; z-index: -1; object-fit: cover; filter: blur(12px)`, plus the existing body grain on top.
- **Desktop:** `object-position: 50% 0%`. The lit swirl sits upper-left, there is a dark diagonal through the middle, and the second swirl rises lower-right.
- **Mobile:** `object-position: 20% 50%`, which I checked by simulating 390×844.
- **Slow shift** (progressive enhancement, `@supports (animation-timeline: scroll())`): the layer is 130vh tall. Over `scroll(root)`, translate Y from 0 to -30vh and scale from 1.06 to 1.0. As you read down, the hero sits on the top swirl, steps and receipt on the dark diagonal (best glass contrast), and trust and signup on the rising bottom swirl. With `prefers-reduced-motion`, the layer stays static at the 50% position.

### Section by section (each section changes at least 3 of: alignment, width, scale, density, overlap)
| # | Section | Surface | Alignment and width | Scale and density | Overlap and placement |
|---|---|---|---|---|---|
| 1 | **Hero** | none: copy bare on the field | Right column, 480px, starting at about 55% of viewport width, over the dark upper-right | h1 at 56px; sparse | 3 glass clue chips (`Lisbon`, `Age 29`, `Star sign?`) drift over the lit swirl on the left at different sizes and tilts (±4°). Ivory key CTA plus a bare mono "See how it works" link. Chapter counter `01 / 05` fixed lower-left. |
| 2 | **Three steps** | 3 pearl-glass cards | Left-anchored, 962px "filed" field, 3 columns of 280–300px | Statement 22px; medium density | Staggered 0 / 60 / 120px, descending with the field's dark diagonal. Small mono label above each; inline clue capsules in the copy. Not a row of equal cards. |
| 3 | **Example receipt** | paper on 2 glass sheets, plus the `am-arc` ribbon | Centre-right, one object about 420px wide | Largest object on the page; dense mono rows inside, lots of air outside | Receipt tilted -2°, sheets at +3° and -5°. The `am-arc` ribbon sits behind the top edge like a horizon. Heading bare on the field at left, bottom-aligned to the receipt. |
| 4 | **Privacy / trust** | 4 small glass chip tags, no panel | Centred heading; tags scattered on a loose ring of 280–420px radius | Sparsest section | me.sh constellation: 1px rgb(255 255 255/.35) lines join the 4 tags to a small round porthole (220px circle, radius 50%) holding the `am-gems` macro, the "protected, valuable" mark. |
| 5 | **Signup** | 1 large pearl-glass card | Offset right, columns 7–12 (about 560px); left 40% empty except the bare heading at top-left | Card padding 40px; form density | Card overlaps the rising bottom swirl (R5). Inputs are opaque white with a 1px `#d9d4e4` border; the button is ink `#17151f` with `#f7f5fb` text. Consent and note stay inside the card. |
| 6 | **Footer** | none | Full width, 12px mono rows | Tiny | Plain text on the field, with no band. Non-affiliation line first. |

The section ending is never a background change. Spacing does the work instead: 18–28vh gaps of empty field between sections, so the light shows through (R1 "450px breathing room").

---

## Task B: art set from `references/`

### Recommendation: a raster swirl field, not a CSS mesh
**Pick:** one blended listener swirl, `26W_MinsListened_00_Intro_0f6c5cd4be.png` (777×1680). I stitched its top and bottom swirl regions into one 775×575 field with the script's own `stack()` soft fold. The two regions meet dark-to-dark, so the fold disappears (checked by eye).

**Why raster:**
1. **The art's identity is in the contour banding.** The listener swirls are made of ice, periwinkle and coral thermal contour lines. A CSS mesh of the same hexes reads as a generic blurred blob, the "weak CSS imitating imagery" that refero-design rules out.
2. **It is not an 01.1 source.** Pixel diff shows Mins_00 is its own colourway. Both regions differ from Mins_01, 04 and 06 (mean channel diff about 13–19 on the top region and about 54–71 on the bottom), and those three are identical to each other. 01.1 used Mins_04's bottom.
3. **It is cheap.** One 1200w AVIF sits behind 12px blur and glass. Expect it to land well under the 120 KB budget (to be verified at encode).
4. **The dark middle diagonal works for us.** It gives the milky glass its contrast exactly where the steps and receipt sit.

**CSS mesh role:** the page `background` only, painted before the image arrives, so first paint is never flat black. Stops are the sampled hexes:
```css
html { background:
  radial-gradient(55% 45% at 14% 8%,  #c9f1ff 0, #a4b3ff 22%, #df7b94 40%, transparent 62%),
  radial-gradient(65% 50% at 86% 96%, #76d1d9 0, #9b8af5 26%, #d16d52 46%, transparent 68%),
  #202120; }
```

**Rejected options**
- The GIFs: dark presentation slides with phone UI, corner logos and green.
- Genre_01 and Podcasts_01: bright green rings.
- Audiobooks_03: olive-dominant.
- A pale "inverted" field (`invert(1) hue-rotate(180deg)`, simulated): the olive rims turn sage-green on the pale ground, which is a platform-green risk, and the dark holes look like a negative.
- A pale ground generally: glass over a pale mesh nearly disappears.

### Proposed `scripts/art-crops.py` entries (proposal only; the script was not edited)
All three passed the script's own asserts when I ran them in memory: exclude rows, `assert_opaque`, source size, and `green_share` at 0.0000%.
```python
# Ambient canvas (01.2). One page field plus two small accents from two other families.
'am-field': _e('26W_MinsListened_00_Intro_', ((1, 145, 776, 470), (1, 1100, 776, 1470)),
               folder='listener_experience', kind='stack', size=(777, 1680), widths=(800, 1200),
               exclude=((0, 145), (560, 1000), (1475, 1680))),
'am-arc':   _e('Pink_2026Wrapped_', (760, 40, 1760, 160), widths=(600, 1000)),
'am-gems':  _e('2026_Wrapped_Static_Logo_Grillz_Tease_Global_Clean_16x9_', (1680, 1500, 2260, 2140),
               folder='miscimages', size=(3840, 2160), widths=(400, 580), exclude=((827, 1393),)),
```
| Name | Family / file | Box | Out size | Green / olive | Excluded rows (why) | Use |
|---|---|---|---|---|---|---|
| `am-field` | listener_experience / `26W_MinsListened_00_Intro_` (777×1680) | stack: top `(1,145,776,470)` plus bottom `(1,1100,776,1470)`; x inset 1px for the rounded phone corners | 775×575 → 1200×890 | 0.00% / 3.92% | 0–145 (back, logo, mute buttons end about row 135); 560–1000 (headline at about 755–845 and sub at about 895–925); 1475–1680 ("Next" label and button from about row 1483) | **Single fixed page field.** Blur 12px, scale 1.06 → 1.0 and translate 0 → -30vh with scroll; static under reduced motion. LCP candidate: `fetchpriority="high"`, preload the 1200w AVIF. |
| `am-arc` | other / `Pink_2026Wrapped_` (1920×1080) | `(760,40,1760,160)` | 1000×120 | 0.00% / 2.11% | default lockup band 340–660 (box ends at 160) | Arc ribbon behind the receipt's top edge: ice, periwinkle and coral bands. `mask-image` fade on both ends. It uses the plate's **top** band, which 01.1 never used (its ticker used the bottom band `(0,680,1920,1080)`). |
| `am-gems` | miscimages / `…Grillz_Tease_Global_Clean_16x9_` (3840×2160) | `(1680,1500,2260,2140)` | 580×640 | 0.00% / 0.00% | 827–1393 (the logo disc on the grill) | Photo macro of blue pavé gems and polished silver, cropped into a 220px circular porthole at the centre of the privacy constellation. The Grillz family is new; 01.1 used none of it. |

**Eye checks (Read tool):**
- `am-field` has no UI, logo or text; the seam is invisible.
- `am-arc` is pure ring bands with only a small olive corner at the far left (masked by the fade).
- `am-gems` shows gems and metal only. The lips and skin sit at the frame's lower-left and top, outside the box: the box starts at x 1680, right of the lip, and below the upper-lip rows. No logo, no face.

**Families used:** listener_experience (field), other/ plates (arc), miscimages photo (gems). That is three families, and none of the six 01.1 sources.

**Palette notes for accents:** `am-arc` cyan `#85d9e0`, coral-brown `#b6776d`, periwinkle `#96b8f1`, ice `#caf5fc`. `am-gems` slate-blue `#545970`, navy `#272c44`, silver `#bab4bd`, plum-brown `#462e2e`.

---

## Open risks
- **Olive in the field (3.9%):** the thermal rims of the swirl are olive-brown. The script only gates green (0%), but under blur and milky glass the rims read as brownish halos. The owner should see them in `impeccable shot` before sign-off.
- **Licensing:** all three crops are third-party campaign art, the same accepted pre-launch risk as the current backdrops (license or replace before deploy).
- **Scroll-driven shift:** not supported in every browser. Ship it behind `@supports`; the static field is the baseline.
- **Unmeasured contrast:** every derived colour above, including muted ink on the field and status colours on the paper receipt, needs measuring in the UI-SPEC.
