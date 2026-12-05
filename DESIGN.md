---
name: Toolify
description: Audio Twin finder. A near-black story-slide stage lit by thermal-field art, heavy extended type and one lime action.
colors:
  accent: "#cdf070"
  accent-hover: "#dcf596"
  accent-active: "#b6d85c"
  art-cyan: "#4cc4cc"
  art-coral: "#f2928a"
  art-lavender: "#a3a3f2"
  ink: "#060606"
  ink-deep: "#030303"
  surface: "#141416"
  on-accent: "#121212"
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
  stage-statement:
    fontFamily: "Archivo Variable, system-ui, sans-serif"
    fontSize: "clamp(2rem, 1rem + 4.4vw, 4.5rem)"
    fontWeight: 900
    lineHeight: 1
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
    textColor: "{colors.on-accent}"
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
    textColor: "{colors.on-accent}"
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
  chip-statement:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.text}"
    typography: "{typography.statement}"
    rounded: "{rounded.sheet}"
    padding: "16px 24px"
  stage-strip:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.art-cyan}"
    typography: "{typography.stage-statement}"
    rounded: "{rounded.sheet}"
    padding: "16px 32px"
  ticker-pill:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: "4px 4px 4px 24px"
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
    backgroundColor: "{colors.surface}"
    rounded: "{rounded.sheet}"
    width: "520px"
  signup-panel:
    backgroundColor: "{colors.surface}"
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

The darkness is "near-black plus glow": the ground sits almost at black, and the art lights it. Lifted panels catch a thin top light and throw long soft shadows, and each art colour spills its own light onto the ground beneath the object it belongs to. Density is low and the voice is loud. One display statement per view, one lime action, coloured statements for section headings, and white running text in a calm humanist body face. Empty space is filled with art and layout (field bands, a clue ticker, a horizon the receipt stands on), never with extra copy. The category default (split hero with a product mock on the right, then a row of icon cards) is rejected.

Motion is "lively but calm". The page lands with a short load sequence and one ripple, then moves only while the visitor scrolls: fields drift inside their frames, statements wipe up, slides are dealt in, receipt rows print. Grain never moves.

**Reference lock.** The aesthetic source is the `references/` folder only: the recap campaign art. Colour, type voice, imagery and mood come from there and nowhere else. Refero was used for layout anatomy only (the dark single-column signup card, the narrow receipt with row dividers, the stacked step cards) and never for style.

**Reference brief.** Palette sampled from the reference numerals: lime, cyan, coral, lavender and butter (butter lives in the field crops and in one ripple-ring gradient, written as its hex; the `--art-butter` custom property has no CSS use yet). Type voice: a heavy extended grotesk (Archivo Variable at wdth 125, weight 800 to 900) with Figtree for body. Motifs: thermal field, grain, ripple rings with a thermal halo, leaning outline lockup, receipt sheet, story slide with a big numeral, black chips and stage strips on art.

**Section-to-reference map (home page).**
- Hero: a story slide. Field at the top and bottom edges, a vignette pulling the edges into the ground, black stage in the middle, leaning outline lockup, gradient ripple bands around the copy.
- How it works: a phone line-up of story slides, fields bleeding in from top and bottom, one big centred numeral each, each slide spilling its colour onto the ground.
- Clue ticker: two rows of example clue labels with their statuses riding a field band.
- Example match: a receipt sheet with a field header, standing on a full-bleed horizon field band.
- Privacy: a black stage strip holding the heading, then black statement chips, on a field band.
- Signup: a glow-edged panel, with the glow field filling the left column on wide screens.

**Key Characteristics:**
- Near-black ground (#060606) with light static grain, and heavier grain on every field crop; dark theme only.
- Thermal-field crops at section edges and on full-bleed bands, masked to black, never behind text.
- Lifted panels with a 1px top highlight, a long soft drop shadow and art-coloured light spill beneath.
- White uppercase extended display type, leaning forward, with a lime outline echo.
- Giant art-coloured numerals and art-coloured section headings.
- Black chips and stage strips sitting on art; one lime pill action.
- Load sequence and one ripple on arrival; everything else scroll-linked; grain never moves.

## Colors

A near-black stage lit by four sampled art colours, with lime reserved for the action.

### Primary
- **Recap Lime** (accent): the only action colour. Primary buttons, selection, caret, checkbox accent, the lockup's outline echo, step 1, "agrees" status, privacy check icons, the slide 1 light spill and the CTA hover glow. Hover lightens to Pale Lime (accent-hover), press deepens to Pressed Lime (accent-active). `--art-lime` carries the same value for art use.

### Secondary
- **Thermal Cyan** (art-cyan): step 2 numeral, title and light spill, the privacy heading, the middle stop of one ripple-ring gradient. Also the focus ring colour (`--focus`), chosen because it holds 3:1 on black and on the field.
- **Warm Coral** (art-coral): step 3 and its spill, the example heading, "differs" status, the light spill under the receipt, and one of the two gradient spills behind the signup glow edge.

### Tertiary
- **Soft Lavender** (art-lavender): the updates heading, the second gradient spill behind the signup glow edge, and an end stop of both ripple-ring gradients. Links use a lighter lavender, **Link Lavender** (link), so they read as links and not as headings.

### Neutral
- **Stage Black** (ink): page ground, chips on art, ticker pills, the privacy stage strip and statement chips, the receipt label chip. Also the theme colour, and the 22% veil over the privacy field.
- **Deep Black** (ink-deep): the footer, one step below the stage.
- **Lifted Graphite** (surface): lifted panels: story slides, the receipt sheet, the signup panel, inputs, the generic panel, the skip link. Barely cool, so a lifted panel separates from the ground by tone as well as by shadow.
- **Lime Ink** (on-accent): text on lime (buttons, selection).
- **Hairline** (hairline): 1px borders on panels, status chips and the "not shared" ticker status; dashed receipt row dividers; footer rule. Ticker pills use a white 10% hairline instead, so the strip edge reads over the field.
- **Control Grey** (control-border): 2px input borders and the skip-link outline, at 3:1 on black.
- **White** (text): running text and all display headings (`--heading`).
- **Muted Grey** (text-2): captions, secondary copy, placeholders, receipt row labels, "not shared" status.
- **Alarm Coral** (danger): validation errors, alert rule, the outline danger button. Lighter than Warm Coral so error text clears AA.

### Named Rules
**The Lime Is The Action Rule.** Lime fills belong to the primary action. Lime also appears as art (outline echo, step 1, agrees status, check icons) but never as a second filled button style.

**The Art Colours Are Statements Rule.** Cyan, coral, lavender and lime colour headings, numerals, status, light spill and art only, never body copy. Each sits at 7:1 or better on the ink ground.

**The Art Lights The Ground Rule.** Coloured light comes from art and goes onto the ground: a slide spills its own numeral colour, the receipt spills coral, the signup edge spills coral and lavender. Spill is a `color-mix` shadow or a radial gradient, never a runtime blur, and never a colour the object does not already carry.

**The No Platform Green Rule.** The third-party platform's green never appears, in tokens or in art. Source variants carrying it are excluded from the crop pipeline.

## Typography

**Display Font:** Archivo Variable (with system-ui, sans-serif), width axis loaded and set to 125 for display, 112 for buttons and statements.
**Body Font:** Figtree Variable (with system-ui, sans-serif).

**Character:** A heavy, wide grotesk that shouts like a recap slide, paired with a friendly humanist sans that explains quietly. Both are preloaded as woff2.

### Hierarchy
- **Display** (900, 2.25rem to 6rem fluid, 0.92): uppercase, the hero h1 lockup only, at most 13ch wide.
- **Numeral** (900, 7rem to 10rem fluid, 0.8, tabular): the big step number on a story slide, in an art colour.
- **Stage Statement** (900, 2rem to 4.5rem fluid, 1): a heading set in its own black stage strip on a field band (the privacy heading).
- **Headline** (900, 1.75rem to 3rem fluid, 1.05, balanced): section headings, each in one art colour.
- **Title** (900, 1.375rem to 1.75rem fluid, 1.25): story-slide titles, matching the slide's numeral colour. Plain h3 is 800 at 1.125rem.
- **Statement** (800 at wdth 112, 1.0625rem to 1.375rem fluid, 1.3): privacy chips. Receipt values use the same voice at 1.125rem; ticker pills at 0.9375rem to 1.25rem fluid.
- **Body Lead** (400, 1.125rem, 1.5): hero sub (36ch), section intros (32 to 40ch).
- **Body** (400, 1rem, 1.5): running text, max 65ch.
- **Label** (700, 0.875rem, 1.4): form labels, receipt row labels, chips, ticker statuses.
- **Caption** (400, 0.875rem, 1.5, muted grey): helper text, notes, footer.

### Named Rules
**The Width Is The Voice Rule.** Every heading, numeral, button and statement uses Archivo with the width axis widened (125 or 112). Archivo at normal width, or a system display face, is off-voice.

**The rem Only Rule.** All type sizes are rem or rem-based clamps so the OS text scale is respected.

## Layout

Single column, mobile first, centred container of 1120px plus gutters (16px, 24px from 768px, 32px from 1024px). Sections breathe at 64px vertical padding. The 8px-based spacing scale (4 to 64px) is the only spacing vocabulary. `main` clips horizontal overflow, so full-bleed bands and entrance offsets never add a horizontal scroll.

- The hero is full bleed and centred, with fluid top padding (8.5rem to 14rem) and a fluid foot that holds the bottom field. The bottom field runs off the hero through the whole 64px section gap and fades only in the last 1.5rem above the next heading; the vignette reaches just as far, so neither has a seam. The header floats over the hero as two black chips.
- Story slides (at least 32rem tall) stack on mobile and become a three-column line-up from 900px, all sharing one 39rem floor (above the tallest copy) so the stagger (middle slide down 48px, last slide down 24px) reads as dealt, not ragged.
- The clue ticker is a full-bleed band between sections: two rows wider than any viewport, row B offset 12rem, both fading out at 8% from each edge.
- Content-and-object sections (example, signup) stack on mobile and become `1fr` plus a 520px column from 1024px with a 64px gap. From 1024px the example field becomes a full-bleed horizon band from 46% of the section down, and the signup's glow field fills the left column under the intro, bleeding off the viewport edge.
- The privacy band is full bleed; the heading sits in a stage strip above the chips, the chips cap at 40rem and step across the band from 768px (even rows push right).
- The receipt is a container query context: value and status stack below 420px and share a row above it.
- Every stand-alone tap target is at least 48px; key actions are 56px.

## Elevation & Depth

Depth is layered and lit. The field is the deepest layer, the near-black ground sits over it, and lifted objects stand on the ground. A lifted panel is Lifted Graphite with a 1px top highlight and a long soft drop shadow; when it belongs to an art colour it also spills that colour onto the ground beneath it. Black objects on art (chips, the stage strip) are Stage Black with the same highlight and a shorter drop. The hero carries a radial vignette (transparent to 60% black) that pulls the field's edges into the ground so the centre glows. Grain sits over everything at 5% opacity, static (heavier grain visibly lifts the ground); each field carries its own finer grain (overlay blend, 35% opacity) so downscaled crops keep the tooth of the source art.

### Shadow Vocabulary
- **Highlight** (`--highlight`, `box-shadow: inset 0 1px 0 rgb(255 255 255 / 0.06)`): the top light on every lifted panel and black object on art: receipt, signup panel, stage strip, privacy chips.
- **Lift** (`--shadow-lift`, `box-shadow: 0 32px 80px -28px rgb(0 0 0 / 0.95), 0 10px 24px -12px rgb(0 0 0 / 0.8)`): the long soft drop under story slides, the receipt, the signup panel and the stage strip.
- **Slide spill** (`box-shadow: 0 48px 90px -48px color-mix(in oklab, <slide colour> 60%, transparent)`, under the lift): each story slide's art colour on the ground. Hover deepens it to `0 56px 110px -44px` at 80% over 300ms expo-out.
- **Receipt spill** (`box-shadow: 0 60px 120px -60px color-mix(in oklab, coral 55%, transparent)`, between highlight and lift): coral light under the receipt.
- **Edge spill** (two radial gradients, coral 38% at 30% 70% and lavender 32% at 75% 30%, on a layer inset -18% by -14%): the signup glow edge's colours thrown wide onto the ground.
- **Chip drop** (`box-shadow: 0 16px 40px -14px rgb(0 0 0 / 0.85)`, with the highlight): privacy statement chips. The CTA on the band takes `0 12px 32px -12px rgb(0 0 0 / 0.7)`.
- **Lime glow** (`box-shadow: 0 12px 32px -10px color-mix(in oklab, lime 55%, transparent)`): the primary button's hover.
- **Ink halo** (`box-shadow: 0 0 0 6px` ink): under the focus ring of chips and the CTA on art, so the ring holds 3:1 over any field.

### Named Rules
**The Art Owns The Edges Rule.** Field crops sit at a container's top or bottom edge, fill a header, or fill a full-bleed band, and are masked to black (bands fade over 3rem or more at top and bottom) before any text begins. Text is never set directly on art; it sits on a black chip, a black stage strip or the black stage. Decorative strokes obey the same rule: the ripple bands are masked out over the copy.

**The Lifted Panel Rule.** A panel that lifts off the ground is Lifted Graphite with the highlight and the lift shadow; nothing lifts on hover. Hover answers with light (spill, glow), not with movement of the container.

## Shapes

Soft and round. Every control, nav chip, ticker pill and status chip is a full pill (999px). Story slides, the receipt, the signup panel, the privacy stage strip and the privacy statement chips are sheets at 28px; the generic panel is 24px. The glow edge wraps its panel with a 3px field border at sheet radius plus 3px. Borders are 1px hairlines on panels and chips (story slides, the receipt and the signup panel are borderless and separate by shadow) and 2px on controls; receipt rows divide with 1px dashed hairlines like a printed slip. The hero lockup leans forward (`skewX(-9deg)`) and carries an offset outline copy of itself (stroke 0.025em, offset 0.045em by 0.06em) in lime that leans with it.

## Components

### Buttons
Big, round and confident.
- **Shape:** full pill (999px), 48px minimum height, 56px for hero, band and form-submit actions.
- **Primary:** lime fill, Lime Ink text, Archivo 800 at wdth 112, 8px by 24px padding (32px inline when large).
- **Hover / Focus:** lighter lime, a 2px rise over 200ms on the expo-out curve, and the lime glow; press deepens the lime. Focus is the global 3px cyan ring at 2px offset.
- **Outline danger:** transparent with a 2px Alarm Coral border and text; hover tints the fill 14% coral. Used for destructive account actions (removal).

### Chips
- **Nav chips:** solid ink pills on the hero field, 48px tall, white 700 text, underline on hover, ink-haloed focus ring. The wordmark chip sets the name in Archivo 900 at wdth 125.
- **Chips on art:** ink pills holding a label over a field (the receipt header label).
- **Statement chips:** ink sheets (28px) on the privacy band, a statement plus a lime check icon, with the highlight and chip drop; capped at 40rem.
- **Ticker pills:** printed, not pressable. Flat ink pills with a white 10% hairline and no shadow, holding a clue label in Archivo 800 at wdth 112 and an outline status chip. They carry example clue labels and statuses only, never values, and the whole band is `aria-hidden`.
- **Status chips:** outline pills in the receipt and ticker. Agrees is lime, differs is coral, not shared is muted grey with a hairline border; each pairs a 20px stroked SVG icon with a text word, so colour is never the only signal.

### Cards / Containers
- **Story slide:** borderless Lifted Graphite sheet at 28px with the slide spill and lift shadows, content centred horizontally and vertically, at least 32rem tall (39rem from 900px). Two different field crops bleed in from the top and bottom edges, each filling a zone of 8rem (9rem from 900px) plus 8px and masked to the solid middle from 40%; the bottom crop is mirrored on both axes. Holds a giant numeral and a title in the same art colour, copy capped at 30ch. On hover the slide stays still, its spill deepens and its numeral tips (-6deg, 1.06 scale, 400ms expo-out).
- **Receipt sheet:** Lifted Graphite sheet, max 520px, borderless, with the highlight, coral receipt spill and lift. Field header at least 9rem tall with an ink label chip, then dashed-divided rows of label, value and status chip. It stands on the horizon field band.
- **Stage strip:** an ink sheet (28px, 16px by 32px padding) holding a stage-statement heading on a field band, with the highlight and lift, like a recap slide's title card.
- **Glow-edged signup panel:** Lifted Graphite panel with the highlight and lift, inside a 3px field frame, with the edge spill behind it. Padding 24px, 32px from 768px; its submit button is full width.
- **Panel:** Lifted Graphite fill, hairline border, 24px radius, for plain form pages.

### Inputs / Fields
- **Style:** Lifted Graphite fill, 2px Control Grey border, full pill, 48px tall, 24px inline padding, Figtree body; label above in 700 caption size; muted placeholder; lime caret.
- **Focus:** the global 3px cyan ring.
- **Error:** border turns Alarm Coral; the message below is coral caption text with a masked circle-alert icon. Form-level alerts add a 4px coral inline-start rule.
- **Checkbox:** native 20px box tinted lime via `accent-color`, inside a 48px label row.

### Navigation
Two black chips over the hero field: the wordmark at left, one link at right. On other pages the header sits in normal flow. The footer is deep black with a hairline top rule, caption-size notes first, then 48px text links in a wrapping row.

### Thermal Field (signature)
A decorative `<picture>` crop, empty alt, AVIF first with WebP fallback at 800w and 1600w, object-fit cover, sized by its parent, with a grain overlay on top and `overflow: clip`. Full-bleed bands (hero, ticker, example horizon, privacy, signup column) request the 1600w plate up to 1100px wide, because cover crops them to a narrow slice there; on phones their `object-position` frames a contour edge rather than the soft middle. A pale band takes an ink veil (22% on the privacy band) so its palest art sits in the deep ground. Bands marked to drift scale to 1.14 and travel 3% by 5% inside their own frame as they cross the viewport. It is hidden in forced-colors mode.

**The Imagery Rule.** Crops come only from logo-free texture regions of the recap campaign art in `references/`: no logo, wordmark, platform UI, faces or album art. They are produced by `scripts/art-crops.py`, which crops top (0 to 330) and bottom (680 to 1080) bands clear of the lockup band on the 1920 by 1080 sources, writes AVIF (crf 18, 4:4:4 chroma) and WebP, enforces budgets (LCP crop at most 200 KB, every other file at most 120 KB) and embeds provenance in every output. Only the -G and -P source variants are used, because PRODUCT.md bans the platform's green. Shipping these crops is an accepted pre-launch risk and a deploy blocker until they are licensed or replaced with original art.

### Ripple Rings (signature)
Four concentric elliptical bands around the hero copy, stroked with two diagonal gradients (lavender, cyan, coral and butter, coral, lavender) at 14, 10, 8 and 6px non-scaling strokes, the whole set at 50% opacity. Each band carries a thermal halo: a static SVG `feGaussianBlur` (stdDeviation 9, merged twice) under the crisp stroke, like the reference ripples. A mask cuts a hole over the copy: a soft radial hole (46rem by 22rem) from 768px, and on phones a vertical band so only the arcs above and below the text show. On arrival they ripple once (0.94 to 1.04 to rest, 3.6s, stepped 0.25s per band), then swell to 1.18 scale as the hero scrolls away. Hidden in forced-colors mode.

### Motion
Lively but calm. Everything is opt-in under `prefers-reduced-motion: no-preference`, and the global reduced-motion rule turns every animation and transition off as well.

**The Load Once Rule.** The page lands with one short sequence: the lockup's lime echo slides out from under the letters to its offset (900ms, expo-out, after 200ms), and the rings ripple once and finish under 5s (WCAG 2.2.2), so no loop ever needs a pause control. An overshoot comes from keyframes, never from a bounce easing curve.

**The Scroll Drives Rule.** After load, things move only while the visitor scrolls: every other animation uses `animation-timeline: view()` inside `@supports ((animation-timeline: view()) and (animation-range: entry))`, and start states never exist outside that block, so without support the page reads as it does at rest. The vocabulary: fields drift inside their frame; ticker rows travel 22% in opposite directions; section headings wipe up with a clip-path; slides are dealt in (rise 4rem, 3deg, staggered entry ranges); receipt rows print in from above; statement chips slide in from their band side (phones: all from the left); the stage strip and the signup panel rise whole (3rem, 0.96 scale), and the signup panel never animates while focus is inside the form.

**The Still Grain Rule.** Grain never moves. Containers that hold view()-animated children use `overflow: clip`, never `hidden`, because a scroll container captures the timeline. No `will-change`, and no runtime blur filters beyond the static SVG ring halo.

**Hover.** The element stays still and a child moves (a slide's numeral tips) while light answers (spill deepens); the lime CTA alone lifts 2px with the lime glow.

## Do's and Don'ts

### Do:
- **Do** set text and controls on Stage Black (#060606), a black chip or a black stage strip, never directly on a field crop.
- **Do** place field crops at a container's top or bottom edge or on a full-bleed band, and mask them to black before the copy.
- **Do** lift panels with the highlight and the lift shadow, and spill only the art colour the object already carries.
- **Do** fill empty space with art and layout (field bands, the ticker, a horizon), not new copy.
- **Do** give each section heading one art colour (lime, cyan, coral, lavender) and use the same colour for a slide's numeral, title and spill.
- **Do** use the lime pill for the primary action only, at 48px minimum and 56px for key actions.
- **Do** set headings, numerals, buttons and statements in Archivo with the width axis widened (125 or 112).
- **Do** pair every status colour with an icon and a word.
- **Do** keep the 3px cyan focus ring, adding a 6px ink halo when the control sits on art.
- **Do** put scroll motion inside the `view()` `@supports` block under `prefers-reduced-motion: no-preference`, and use `overflow: clip` on containers of animated children.
- **Do** turn every field, ring and echo off in forced-colors mode and every animation off under reduced motion.

### Don't:
- **Don't** use the third-party platform's green anywhere, or any source crop variant that carries it.
- **Don't** take colour, type or mood from anywhere but `references/`; Refero informs layout anatomy only.
- **Don't** crop art that contains a logo, wordmark, platform UI, face or album art, or ship a crop outside `scripts/art-crops.py` and its budgets.
- **Don't** set body copy in an art colour.
- **Don't** animate grain, loop any animation, or use a bounce easing curve.
- **Don't** add `will-change` or a runtime blur filter; spill and glow are shadows and gradients.
- **Don't** lift or zoom a container on hover.
- **Don't** put real-looking values in the ticker; labels and statuses only.
- **Don't** raise body grain above 5%; it lifts the ground off near-black.
- **Don't** let a ripple band cross running text; mask it out over the copy.
- **Don't** build a split hero with a product mock beside the copy, or a row of icon cards.
- **Don't** add a light theme; the system is dark only.

## Owner-pending (not a rule)
- **Hero sticker.** The hero renders `hero.eyebrow` as a rotated lime pill sticker above the h1 (landing 700ms after 650ms with a keyframed overshoot). The craft floor bans eyebrows; the direction contract pins it and the owner approved it in earlier rounds; the keep-or-remove decision is pending. Until decided, it is not part of the system: no other surface may add a sticker, eyebrow or kicker.
