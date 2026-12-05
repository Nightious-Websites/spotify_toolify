---
name: Toolify
description: Audio Twin finder. A black story-slide stage with thermal-field art, heavy extended type and one lime action.
colors:
  accent: "#cdf070"
  accent-hover: "#dcf596"
  accent-active: "#b6d85c"
  art-cyan: "#4cc4cc"
  art-coral: "#f2928a"
  art-lavender: "#a3a3f2"
  ink: "#121212"
  ink-deep: "#0b0b0b"
  surface: "#1c1c1c"
  hairline: "#2e2e2e"
  control-border: "#8c8c8c"
  text: "#ffffff"
  text-2: "#b3b3b3"
  link: "#b4b4f5"
  danger: "#ff8f80"
typography:
  display:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "clamp(2.25rem, 0.6rem + 9.4vw, 6rem)"
    fontWeight: 900
    lineHeight: 0.92
    letterSpacing: "-0.03em"
    fontVariation: "'wdth' 125"
  numeral:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "clamp(7rem, 5rem + 8vw, 10rem)"
    fontWeight: 900
    lineHeight: 0.8
    letterSpacing: "-0.04em"
    fontFeature: "'tnum' 1"
    fontVariation: "'wdth' 125"
  headline:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "clamp(1.75rem, 1.2rem + 2.4vw, 3rem)"
    fontWeight: 900
    lineHeight: 1.05
    letterSpacing: "-0.02em"
    fontVariation: "'wdth' 125"
  title:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "clamp(1.375rem, 1.1rem + 0.9vw, 1.75rem)"
    fontWeight: 900
    lineHeight: 1.25
    fontVariation: "'wdth' 125"
  statement:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "clamp(1.0625rem, 0.9rem + 0.7vw, 1.375rem)"
    fontWeight: 800
    lineHeight: 1.3
    fontVariation: "'wdth' 112"
  body-lead:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.4
  caption:
    fontFamily: "Figtree Variable, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  button:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 800
    lineHeight: 1.2
    fontVariation: "'wdth' 112"
rounded:
  pill: "999px"
  card: "24px"
  sheet: "28px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  3xl: "64px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.ink}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "8px 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.accent-hover}"
  button-primary-active:
    backgroundColor: "{colors.accent-active}"
  button-primary-large:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.ink}"
    rounded: "{rounded.pill}"
    padding: "8px 32px"
    height: "56px"
  button-outline-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    padding: "8px 24px"
    height: "48px"
  input:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    padding: "8px 24px"
    height: "48px"
  chip-nav:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: "0 24px"
    height: "48px"
  chip-on-art:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 16px"
  status-chip:
    backgroundColor: "transparent"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "4px 16px 4px 8px"
  story-slide:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.sheet}"
    padding: "136px 24px"
  receipt-sheet:
    backgroundColor: "{colors.ink-deep}"
    rounded: "{rounded.sheet}"
    width: "520px"
  signup-panel:
    backgroundColor: "{colors.ink}"
    rounded: "{rounded.sheet}"
    padding: "32px"
    width: "520px"
  panel:
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.card}"
    padding: "32px"
---

# Design System: Toolify

## Overview

**Creative North Star: "The Recap Story Slide"**

Every surface is a story slide from a year-end listening recap: a near-black stage, a liquid thermal field bleeding in from one or two edges, grain over everything, and one enormous statement in heavy extended type. The art never sits behind text; it owns the edges and fades to black before the copy starts. Text and controls live on solid black, so legibility never depends on which field colour is underneath.

Density is low and the voice is loud. One display statement per view, one lime action, coloured statements for section headings, and white running text in a calm humanist body face. Depth comes from the field and from black shapes laid over it, not from lifted cards. The category default (split hero with a product mock on the right, then a row of icon cards) is rejected.

**Reference lock.** The aesthetic source is the `references/` folder only: the recap campaign art. Colour, type voice, imagery and mood come from there and nowhere else. Refero was used for layout anatomy only (the dark single-column signup card, the narrow receipt with row dividers, the stacked step cards) and never for style.

**Reference brief.** Palette sampled from the reference numerals: lime, cyan, coral, lavender and butter on a #121212 ground (butter lives in the field crops and in one ripple-ring gradient, written as its hex; the `--art-butter` custom property has no CSS use yet). Type voice: a heavy extended grotesk (Archivo Variable at wdth 125, weight 800 to 900) with Figtree for body. Motifs: thermal field, grain, ripple rings, leaning outline lockup, receipt sheet, story slide with a big numeral, black chips on art.

**Section-to-reference map (home page).**
- Hero: a story slide. Field at the top and bottom edges, black stage in the middle, leaning outline lockup, gradient ripple bands around the copy.
- How it works: a phone line-up of story slides, fields bleeding in from top and bottom, one big centred numeral each.
- Example match: a receipt sheet with a field header.
- Privacy: black chips on a field band.
- Signup: a glow-edged black panel.

**Key Characteristics:**
- Near-black ground with static grain, and heavier grain on every field crop; dark theme only.
- Thermal-field crops at section edges, masked to black, never behind text.
- White uppercase extended display type, leaning forward, with a lime outline echo.
- Giant art-coloured numerals and art-coloured section headings.
- Black pill chips sitting on art; one lime pill action.
- One authored motion: gradient ripple bands breathing around the hero type.

## Colors

A black stage lit by four sampled art colours, with lime reserved for the action.

### Primary
- **Recap Lime** (accent): the only action colour. Primary buttons, selection, caret, checkbox accent, the lockup's outline echo, step 1, "agrees" status, privacy check icons. Hover lightens to Pale Lime (accent-hover), press deepens to Pressed Lime (accent-active). `--art-lime` carries the same value for art use.

### Secondary
- **Thermal Cyan** (art-cyan): step 2 numeral and title, the privacy heading, the middle stop of one ripple-ring gradient. Also the focus ring colour (`--focus`), chosen because it holds 3:1 on black and on the field.
- **Warm Coral** (art-coral): step 3, the example heading, "differs" status, and the blurred glow behind the signup panel.

### Tertiary
- **Soft Lavender** (art-lavender): the updates heading and an end stop of both ripple-ring gradients. Links use a lighter lavender, **Link Lavender** (link), so they read as links and not as headings.

### Neutral
- **Stage Black** (ink): page ground, slides, signup panel, chips on art, text on lime (`--on-accent`). Also the theme colour.
- **Deep Black** (ink-deep): the receipt sheet and the footer, one step below the stage.
- **Raised Charcoal** (surface): story slides, inputs, the generic panel, the skip link.
- **Hairline** (hairline): 1px borders on the receipt and panels; dashed receipt row dividers; footer rule.
- **Control Grey** (control-border): 2px input borders and the skip-link outline, at 3:1 on black.
- **White** (text): running text and all display headings (`--heading`).
- **Muted Grey** (text-2): captions, secondary copy, placeholders, receipt row labels, "not shared" status.
- **Alarm Coral** (danger): validation errors, alert rule, the outline danger button. Lighter than Warm Coral so error text clears AA.

### Named Rules
**The Lime Is The Action Rule.** Lime fills belong to the primary action. Lime also appears as art (outline echo, step 1, agrees status, check icons) but never as a second filled button style.

**The Art Colours Are Statements Rule.** Cyan, coral, lavender and lime colour headings, numerals, status and art only, never body copy. Each sits at 7:1 or better on the ink ground.

**The No Platform Green Rule.** The third-party platform's green never appears, in tokens or in art. Source variants carrying it are excluded from the crop pipeline.

## Typography

**Display Font:** Archivo Variable (with system-ui, sans-serif), width axis loaded and set to 125 for display, 112 for buttons and statements.
**Body Font:** Figtree Variable (with system-ui, sans-serif).

**Character:** A heavy, wide grotesk that shouts like a recap slide, paired with a friendly humanist sans that explains quietly. Both are preloaded as woff2.

### Hierarchy
- **Display** (900, 2.25rem to 6rem fluid, 0.92): uppercase, the hero h1 lockup only, at most 13ch wide.
- **Numeral** (900, 7rem to 10rem fluid, 0.8, tabular): the big step number on a story slide, in an art colour.
- **Headline** (900, 1.75rem to 3rem fluid, 1.05, balanced): section headings, each in one art colour.
- **Title** (900, 1.375rem to 1.75rem fluid, 1.25): story-slide titles, matching the slide's numeral colour. Plain h3 is 800 at 1.125rem.
- **Statement** (800 at wdth 112, 1.0625rem to 1.375rem fluid, 1.3): privacy chips and receipt values.
- **Body Lead** (400, 1.125rem, 1.5): hero sub (36ch), section intros (32 to 40ch).
- **Body** (400, 1rem, 1.5): running text, max 65ch.
- **Label** (700, 0.875rem, 1.4): form labels, receipt row labels, chips.
- **Caption** (400, 0.875rem, 1.5, muted grey): helper text, notes, footer.

### Named Rules
**The Width Is The Voice Rule.** Every heading, numeral, button and statement uses Archivo with the width axis widened (125 or 112). Archivo at normal width, or a system display face, is off-voice.

**The rem Only Rule.** All type sizes are rem or rem-based clamps so the OS text scale is respected.

## Layout

Single column, mobile first, centred container of 1120px plus gutters (16px, 24px from 768px, 32px from 1024px). Sections breathe at 64px vertical padding. The 8px-based spacing scale (4 to 64px) is the only spacing vocabulary.

- The hero is full bleed and centred, with fluid top padding (8.5rem to 14rem) and a fluid foot that holds the bottom field. The bottom field runs off the hero through the whole 64px section gap and fades only in the last 1.5rem above the next heading. The header floats over the hero as two black chips.
- Story slides (at least 32rem tall, 36rem from 900px) stack on mobile and become a three-column line-up from 900px, staggered (middle slide down 64px, last slide down 32px) so they read as slides, not a card grid.
- Content-and-object sections (example, signup) stack on mobile and become `1fr` plus a 520px column from 1024px with a 64px gap.
- The privacy band is full bleed; its chips cap at 40rem and step across the band from 768px (even rows push right).
- The receipt is a container query context: value and status stack below 420px and share a row above it.
- Every stand-alone tap target is at least 48px; key actions are 56px.

## Elevation & Depth

Depth is layered, not lifted. The field is the deepest layer, black shapes sit on it, and grain sits over everything at 7% opacity, static. Each field carries its own finer grain (overlay blend, 35% opacity) so downscaled crops keep the tooth of the source art. Shadows are soft and dark, used only where a black object sits over art or must separate from the stage; there is no hover lift on containers.

### Shadow Vocabulary
- **Sheet drop** (`box-shadow: 0 24px 60px -20px rgb(0 0 0 / 0.8)`): the receipt sheet.
- **Chip drop** (`box-shadow: 0 12px 32px -12px rgb(0 0 0 / 0.7)`): privacy chips and the CTA on the field band.
- **Coral glow** (blurred coral at 35% opacity, 48px blur, inset 12%): behind the signup panel's field edge.
- **Ink halo** (`box-shadow: 0 0 0 6px #121212`): under the focus ring of chips on art, so the ring holds 3:1 over any field.

### Named Rules
**The Art Owns The Edges Rule.** Field crops sit at a container's top or bottom edge (or fill a header or band) and are masked to black before any text begins. Text is never set directly on art; it sits on a black chip or the black stage. Decorative strokes obey the same rule: the ripple bands are masked out over the copy.

**The Still Field Rule.** Fields and grain never move. The ripple rings are the one authored motion (9s breathing scale, `cubic-bezier(0.16, 1, 0.3, 1)`), and all motion is off under reduced motion.

## Shapes

Soft and round. Every control and chip is a full pill (999px). Story slides, the receipt and the signup panel are sheets at 28px; the generic panel is 24px. The glow edge wraps its panel with a 3px field border at sheet radius plus 3px. Borders are 1px hairlines on the receipt and panels (story slides are borderless) and 2px on controls; receipt rows divide with 1px dashed hairlines like a printed slip. The hero lockup leans forward (`skewX(-9deg)`) and carries an offset outline copy of itself (stroke 0.025em, offset 0.045em by 0.06em) in lime that leans with it.

## Components

### Buttons
Big, round and confident.
- **Shape:** full pill (999px), 48px minimum height, 56px for hero, band and form-submit actions.
- **Primary:** lime fill, ink text, Archivo 800 at wdth 112, 8px by 24px padding (32px inline when large).
- **Hover / Focus:** lighter lime and a 2px rise over 200ms on the expo-out curve; press deepens the lime. Focus is the global 3px cyan ring at 2px offset.
- **Outline danger:** transparent with a 2px Alarm Coral border and text; hover tints the fill 14% coral. Used for destructive account actions (removal).

### Chips
- **Nav chips:** solid ink pills on the hero field, 48px tall, white 700 text, underline on hover, ink-haloed focus ring. The wordmark chip sets the name in Archivo 900 at wdth 125.
- **Chips on art:** ink pills holding a label over a field (the receipt header label) or a statement plus lime check icon (privacy band).
- **Status chips:** outline pills in the receipt. Agrees is lime, differs is coral, not shared is muted grey with a hairline border; each pairs a 20px stroked SVG icon with a text word, so colour is never the only signal.

### Cards / Containers
- **Story slide:** borderless charcoal sheet at 28px, content centred horizontally and vertically, at least 32rem tall (36rem from 900px). Two different field crops bleed in from the top and bottom edges, each filling a zone of 8rem (9rem from 900px) plus 24px and masked to the solid middle from 40%; the bottom crop is mirrored on both axes. Holds a giant numeral and a title in the same art colour, copy capped at 30ch.
- **Receipt sheet:** deep-black sheet, max 520px, sheet drop shadow, field header at least 9rem tall with an ink label chip, then dashed-divided rows of label, value and status chip.
- **Glow-edged signup panel:** ink panel inside a 3px field frame, with a blurred coral glow behind it. Padding 24px, 32px from 768px; its submit button is full width.
- **Panel:** charcoal fill, hairline border, 24px radius, for plain form pages.

### Inputs / Fields
- **Style:** charcoal fill, 2px Control Grey border, full pill, 48px tall, 24px inline padding, Figtree body; label above in 700 caption size; muted placeholder; lime caret.
- **Focus:** the global 3px cyan ring.
- **Error:** border turns Alarm Coral; the message below is coral caption text with a masked circle-alert icon. Form-level alerts add a 4px coral inline-start rule.
- **Checkbox:** native 20px box tinted lime via `accent-color`, inside a 48px label row.

### Navigation
Two black chips over the hero field: the wordmark at left, one link at right. On other pages the header sits in normal flow. The footer is deep black with a hairline top rule, caption-size notes first, then 48px text links in a wrapping row.

### Thermal Field (signature)
A decorative `<picture>` crop, empty alt, AVIF first with WebP fallback at 800w and 1600w, object-fit cover, sized by its parent, with a grain overlay on top. Full-bleed bands (hero, privacy) request the 1600w plate up to 1100px wide, because cover crops them to a narrow slice there; on phones their `object-position` frames a contour edge rather than the soft middle. It is hidden in forced-colors mode.

**The Imagery Rule.** Crops come only from logo-free texture regions of the recap campaign art in `references/`: no logo, wordmark, platform UI, faces or album art. They are produced by `scripts/art-crops.py`, which crops top (0 to 330) and bottom (680 to 1080) bands clear of the lockup band on the 1920 by 1080 sources, writes AVIF (crf 18, 4:4:4 chroma) and WebP, enforces budgets (LCP crop at most 200 KB, every other file at most 120 KB) and embeds provenance in every output. Only the -G and -P source variants are used, because PRODUCT.md bans the platform's green. Shipping these crops is an accepted pre-launch risk and a deploy blocker until they are licensed or replaced with original art.

### Ripple Rings (signature)
Four concentric elliptical bands around the hero copy, stroked with two diagonal gradients (lavender, cyan, coral and butter, coral, lavender) at 14, 10, 8 and 6px non-scaling strokes, the whole set at 50% opacity. A mask cuts a hole over the copy: a soft radial hole (46rem by 22rem) from 768px, and on phones a vertical band so only the arcs above and below the text show. They breathe between 94% and 104% scale on delays stepped by a quarter of the 9s cycle. Hidden in forced-colors mode.

## Do's and Don'ts

### Do:
- **Do** set text and controls on Stage Black (#121212) or a black chip, never directly on a field crop.
- **Do** place field crops at a container's top or bottom edge and mask them to black before the copy.
- **Do** give each section heading one art colour (lime, cyan, coral, lavender) and use the same colour for a slide's numeral and title.
- **Do** use the lime pill for the primary action only, at 48px minimum and 56px for key actions.
- **Do** set headings, numerals, buttons and statements in Archivo with the width axis widened (125 or 112).
- **Do** pair every status colour with an icon and a word.
- **Do** keep the 3px cyan focus ring, adding a 6px ink halo when the control sits on art.
- **Do** turn every field, ring and echo off in forced-colors mode and every animation off under reduced motion.

### Don't:
- **Don't** use the third-party platform's green anywhere, or any source crop variant that carries it.
- **Don't** take colour, type or mood from anywhere but `references/`; Refero informs layout anatomy only.
- **Don't** crop art that contains a logo, wordmark, platform UI, face or album art, or ship a crop outside `scripts/art-crops.py` and its budgets.
- **Don't** set body copy in an art colour.
- **Don't** animate fields or grain; the ripple rings are the only authored motion.
- **Don't** let a ripple band cross running text; mask it out over the copy.
- **Don't** build a split hero with a product mock beside the copy, or a row of icon cards.
- **Don't** add a light theme; the system is dark only.
