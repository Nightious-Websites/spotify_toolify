---
name: Toolify
description: A quiet gallery after dark. A cool void, framed plates throwing their own light, one ice action colour.
colors:
  void: "#08080b"
  case: "#121317"
  case-low: "#0b0c0e"
  raised: "#1a1c22"
  lift: "#23262e"
  hairline: "#1c1d22"
  hairline-strong: "#2e3038"
  glass-dense: "#15161b"
  ice: "#a9cdf5"
  ice-hover: "#c6defa"
  ice-active: "#93bdec"
  on-ice: "#0a0d12"
  violet: "#6a79c6"
  chapter-lilac: "#c3b4ff"
  chapter-citron: "#dfe46a"
  chapter-cyan: "#7fdde4"
  chapter-coral: "#ff9a85"
  card-teal: "#51c4cc"
  card-periwinkle: "#9a9bfd"
  card-amber: "#fdcc6f"
  danger: "#ff8f80"
  text: "#eeeef2"
  text-2: "#acafb9"
  meta: "#8a8d99"
  receipt-label: "#c9cbd3"
  control-border: "#80838f"
typography:
  display:
    fontFamily: "League Gothic, League Gothic Fallback, sans-serif"
    fontSize: "clamp(3.5rem, 1rem + 8.4vw, 7rem)"
    fontWeight: 400
    lineHeight: 0.88
    letterSpacing: "0.005em"
  headline:
    fontFamily: "League Gothic, League Gothic Fallback, sans-serif"
    fontSize: "clamp(3rem, 1.8rem + 4.5vw, 6rem)"
    fontWeight: 400
    lineHeight: 0.9
    letterSpacing: "0.005em"
  figure:
    fontFamily: "League Gothic, League Gothic Fallback, sans-serif"
    fontSize: "clamp(4.5rem, 3rem + 4vw, 7rem)"
    fontWeight: 400
    lineHeight: 0.8
    fontFeature: "tnum"
  title:
    fontFamily: "League Gothic, League Gothic Fallback, sans-serif"
    fontSize: "clamp(1.5rem, 1rem + 1.4vw, 2.25rem)"
    fontWeight: 400
    lineHeight: 1
  wordmark:
    fontFamily: "League Gothic, League Gothic Fallback, sans-serif"
    fontSize: "1.75rem"
    fontWeight: 400
    lineHeight: 1
    letterSpacing: "0.06em"
  subhead:
    fontFamily: "Source Serif 4 Variable, Source Serif 4 Fallback, Georgia, serif"
    fontSize: "1.375rem"
    fontWeight: 600
    lineHeight: 1.25
  deck:
    fontFamily: "Source Serif 4 Variable, Source Serif 4 Fallback, Georgia, serif"
    fontSize: "clamp(1.125rem, 1rem + 0.45vw, 1.375rem)"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Source Serif 4 Variable, Source Serif 4 Fallback, Georgia, serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.5
  ui:
    fontFamily: "Inter Tight Variable, Inter Tight Fallback, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 600
    lineHeight: 1.2
  caption:
    fontFamily: "Inter Tight Variable, Inter Tight Fallback, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Inter Tight Variable, Inter Tight Fallback, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.4
    letterSpacing: "0.12em"
rounded:
  inner: "4px"
  frame: "10px"
  card: "12px"
  sheet: "20px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  2xl: "48px"
  3xl: "64px"
  pad: "clamp(1.25rem, 6vw, 5rem)"
  chapter: "clamp(5.5rem, 11vw, 10rem)"
components:
  button-primary:
    backgroundColor: "{colors.ice}"
    textColor: "{colors.on-ice}"
    typography: "{typography.ui}"
    rounded: "{rounded.pill}"
    padding: "8px 24px"
    height: "48px"
  button-primary-hover:
    backgroundColor: "{colors.ice-hover}"
  button-primary-active:
    backgroundColor: "{colors.ice-active}"
  button-outline-danger:
    backgroundColor: "transparent"
    textColor: "{colors.danger}"
    typography: "{typography.ui}"
    rounded: "{rounded.pill}"
    padding: "8px 24px"
    height: "48px"
  input:
    backgroundColor: "rgb(8 8 11 / 0.85)"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: "8px 24px"
    height: "48px"
  chip:
    backgroundColor: "{colors.case}"
    textColor: "{colors.text}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "48px"
  chip-pressed:
    backgroundColor: "{colors.lift}"
  tile:
    backgroundColor: "{colors.case}"
    rounded: "{rounded.card}"
    padding: "clamp(1rem, 2vw, 1.5rem)"
  story-card:
    backgroundColor: "{colors.raised}"
    rounded: "{rounded.card}"
    padding: "clamp(1rem, 2vw, 1.5rem)"
  plate:
    backgroundColor: "{colors.case}"
    rounded: "{rounded.frame}"
    padding: "8px"
  panel:
    backgroundColor: "{colors.case}"
    rounded: "{rounded.sheet}"
    padding: "24px"
  rail:
    backgroundColor: "rgb(8 8 11 / 0.92)"
    height: "60px"
---

# Design System: Toolify

## Overview

**Creative North Star: "The Gallery After Dark"**

A cool near-black room with the lights down. The ground is a void with a whisper of static grain, and colour never paints that ground: it arrives only as light thrown by framed images. Each plate (a framed photograph or swirl crop) casts its own colour as spill below and beside its frame, so the page is lit piece by piece, the way a gallery wall is lit by its pictures. Everything that is not art is contained depth: case surfaces, tiles, story cards and three levels of glass that only appear where they blur something real.

Type is a three-voice poster system. League Gothic, always uppercase and always at its single weight, carries the masthead, chapter openers, the wordmark and the huge story numerals. Source Serif 4 carries reading text and serif accents (decks, italic hints, receipt values). Inter Tight carries every control, label and caption. There is exactly one action colour, ice, and it fills buttons and nothing else large. Chapters announce themselves with an accent rule, a numeral and the focus ring, never with a coloured band.

The page is dark only. Motion is one calm, scroll-linked pass: plates settle, swirls pan and swell inside their frames, headings rise in; nothing loops, and all of it is absent under reduced motion. The system rejects a recap-story-slide look, a split hero over a row of icon cards, and stacked full-width colour stripes.

**Key Characteristics:**
- Cool void ground (#08080b) with 4% static grain; colour enters only through plates, swirl bands and the hero field.
- Plates throw their own colour as box-shadow light spill in three tiers (A strong, B mid, C faint).
- League Gothic uppercase display, Source Serif 4 body, Inter Tight UI; no faked bold.
- One ice action colour; chapter accents limited to rules, numerals, small marks and focus rings.
- Three glass levels with dense fallbacks for reduced transparency, more contrast and missing `backdrop-filter`.
- Scroll-linked motion only, opt-in behind `prefers-reduced-motion: no-preference` and an `animation-timeline` support check.
- No text ever sits on art.

## Colors

A cool, desaturated night ramp with a single pale-blue action colour and a rotating set of chapter accents that never fill anything larger than a tile.

### Primary
- **Ice** (`ice`): the one call-to-action colour. Fills primary buttons, the selection highlight, the caret, checkbox accent and links. Hover lightens to **Ice Hover**, press deepens to **Ice Active**; text on ice is **On Ice**, a blue-black.

### Secondary
- **Chapter accents** (`chapter-lilac`, `chapter-citron`, `chapter-cyan`, `chapter-coral`, plus ice for the hero): one per home chapter (steps, fine print, Exhibit A, signup). Each colours only that chapter's opener rule (mixed 55% into the hairline), its numerals, small marks (the receipt "A", the differs note) and the focus ring, which follows the chapter accent.
- **Violet** (`violet`): the spill colour of the hero's right plate.

### Tertiary
- **Story-card numerals** (`card-teal`, `card-periwinkle`, `card-amber`): each sampled from the brightest pixels of the swirl crop on its own card, so the huge number reads as part of that art.
- **Danger** (`danger`): warm coral-red for field errors, alert borders and the outlined danger button.

### Neutral
- **Void** (`void`): the page ground, the rail at full opacity under reduced transparency, the footer (which equals the ground, so only a hairline marks it), the theme colour and the scrollbar track.
- **Case / Case Low** (`case`, `case-low`): the display-case surface, usually as a 201-degree gradient from case to case-low behind tiles and plate frames.
- **Raised / Lift** (`raised`, `lift`): story-card fill and tinted tiles; lift is the chip hover and pressed fill.
- **Hairline / Hairline Strong** (`hairline`, `hairline-strong`): 1px borders on tiles, panels, the rail and footer; strong for story cards, tinted tiles and opener-art frames, and the scrollbar thumb.
- **Text / Text 2 / Meta** (`text`, `text-2`, `meta`): headings and primary text; secondary copy, captions and labels; meta only on solid grounds (it fails on glass over bright art, so it is never used there).
- **Receipt Label** (`receipt-label`): labels inside the glass receipt, lighter than text-2 to hold contrast over the pearl band.
- **Control Border** (`control-border`): the 2px input border and the chip border (at least 3:1).
- **Glass Dense** (`glass-dense`): the opaque fill every glass level falls back to.

### Plate spill
Each plate sets its own spill colour through a class, sampled from its crop: hero ice-blue #5a91c0, frost #9aa6b8 and violet; steps apple #c8452c, rose #c57c86, nets #cfba33; fine print knit #ba6a6f and charms #8a8fd0; Exhibit A candle #c98a5c; signup glass #d98a78; and per-page values on the remove, legal and 404 routes. The required default is #3a3a3a, because an undefined variable would cancel the whole shadow.

### Named Rules
**The Colour Through Plates Rule.** The ground stays void. Colour reaches the page as light from a plate, a swirl band, the hero field or a page glow, never as a painted section background.

**The One Ice Rule.** Ice is the only fill colour for an action. A chapter accent never fills a button, and every panel (the signup and forms panels included) resets the accent to ice, so consent and form controls are never coloured by a chapter.

**The No Green Rule.** Every spill, field and sampled colour keeps its hue outside 125 to 160 degrees, and swirl hue shifts stay within 8 degrees, so nothing reads as the platform green.

## Typography

**Display Font:** League Gothic (with a metric-matched Arial Narrow fallback)
**Body Font:** Source Serif 4 Variable (with a metric-matched Times New Roman fallback, then Georgia)
**Label/UI Font:** Inter Tight Variable (with a metric-matched Arial fallback, then system-ui)

**Character:** A condensed poster gothic shouting in uppercase over a calm literary serif, with a tight grotesque doing the quiet work of controls. All three are self-hosted and preloaded, with size-adjusted fallbacks so the swap never shifts layout.

### Hierarchy
- **Display** (League Gothic 400, `clamp(3.5rem, 1rem + 8.4vw, 7rem)`, 0.88): the single centred home masthead, capped at 8.5em wide.
- **Headline** (League Gothic 400, `clamp(3rem, 1.8rem + 4.5vw, 6rem)`, 0.9): page h1s and chapter opener h2s. Breaks long words rather than widening the grid.
- **Figure** (League Gothic 400, `clamp(4.5rem, 3rem + 4vw, 7rem)`, 0.8, tabular figures): story-card numbers and the meter score; the unit beside it is League Gothic at title size, tracked 0.06em.
- **Title** (League Gothic 400, `clamp(1.5rem, 1rem + 1.4vw, 2.25rem)`, 1): bare h2s, mainly the legal section headings. The pull quote sits between title and headline (`clamp(2.25rem, 1.3rem + 3.2vw, 4rem)`, 0.92) with CSS-drawn curly quotes.
- **Subhead** (Source Serif 4 600, 1.375rem, 1.25): step h3s.
- **Deck** (Source Serif 4 400, `clamp(1.125rem, 1rem + 0.45vw, 1.375rem)`, 1.5, text-2): the hero and signup lede, about 40 characters wide.
- **Body** (Source Serif 4 400, 1.0625rem, 1.5): running text; legal text at a 65ch measure. Italic serif marks hints, the meter's "of 4" and the receipt note.
- **UI** (Inter Tight 600, 1rem, 1.2): buttons and form labels; links and chips at weight 500.
- **Caption** (Inter Tight 400, 0.875rem, 1.5, text-2): plate captions, field hints, dates, the footer.
- **Label** (Inter Tight 500, 0.75rem, 0.12em, uppercase, text-2): small headers inside tiles and the receipt, the hero note.

### Named Rules
**The Single Weight Rule.** League Gothic ships one weight and `font-synthesis-weight: none` forbids a faked bold. Hierarchy in display type comes from size alone.

**The Em Measure Rule.** Display and serif measures are set in em, never ch (masthead 8.5em, deck 21.2em, pull quote 7.8em, signup opener 5.7em), so the font swap cannot re-wrap a line.

## Layout

Two frames. The home uses `.wrap`: a centred column up to 88rem with side padding `pad` (20px to 80px), and chapters spaced by `chapter` padding on top only. Neighbouring chapters differ by composition, never by a band. The other routes use a centred container (1120px plus gutters of 16, 24 or 32px at 768 and 1024).

- **Hero:** centred masthead, deck, a CTA row (the ice pill plus a text link, stacked on phones), then a strip of three plates. Phones show only the centre cover plate. From 30rem a three-column strip bleeds to the viewport edges and clips, with the side plates (at most 24vw) peeking and set at staggered heights; from 60rem the strip sits inside the column.
- **Steps:** a three-column grid from 48rem, sitting in a contained case panel lit by the chapter accent.
- **Fine print:** a bento run. Two columns on phones; from 60rem the opener joins a four-column grid and the 60-day and 18+ story cards rise beside it; five columns from 64rem. The column is a size container and drops to one column at large text sizes.
- **Exhibit A:** a 12-column unit from 52rem with the candle plate (columns 2 to 8) and the glass receipt (6 to 12) sharing one grid row, the receipt overlapping the plate's lower right.
- **Plate pages** (remove, privacy, terms, 404): page head, header plate, panel, two margin plates. Below 64rem one column with the margin plates as a square 2-up row; from 64rem a 38.5rem centre track with a margin plate either side, both sticky, the right one staggered a step lower. The forms panel overlaps its header plate by 4rem.
- **Rhythm:** the 4/8/16/24/32/48/64 scale. Every interactive target is at least 48px.

**The 88 Percent Rule.** A contained box (plate, tile or panel) never exceeds about 88% of the viewport width: full width inside `pad` is 87.5% at 320px and 88% above. No negative margin widens a surface past the content box, except the hero strip, the legal panel running edge to edge below 48rem, and the three swirl moments.

## Elevation & Depth

Depth comes from light, not lift. The ground is flat void; surfaces separate from it with case gradients, 1px hairlines, a 1px inner highlight on the top edge, and coloured spill thrown by plates. Nothing lifts or glows on hover.

### Shadow Vocabulary
- **Plate spill** (`0 1.5rem 3rem -1.5rem rgb(0 0 0 / .9), 0 2rem 4rem -1rem color-mix(spill 42%), 0 3.5rem 8rem -2rem color-mix(spill 20%), inset 0 1px 0 rgb(255 255 255 / .2)`): every plate. Tier A raises the two colour layers to 68% and 38%, tier B to 52% and 28%, tier C drops them to 34% and 10%. A top-edge rim (a 60% white overlay border masked to fade by 70%) catches light on the frame.
- **Glass edge and drop** (`inset 0 1px 0 rgb(255 255 255 / .22), inset 0 -1px 0 color-mix(spill 45%), 0 2rem 4rem -2rem rgb(0 0 0 / .85), 0 3rem 6rem -3rem color-mix(spill 40%)`): glass levels 2 and 3, tinted by the spill of the art behind.
- **Tile highlight** (`inset 0 1px 0 rgb(255 255 255 / .08)`, .12 on case panels and opener-art frames): tiles and contained cases.
- **Focus halo** (`0 0 0 6px` void): under the focus ring on anything inside glass.

### Glass
- **Level 1, the rail:** void at 92%, `blur(10px)`, a bottom hairline, no sheen, radius or shadow.
- **Level 2, the signup panel:** a faint 135-degree white sheen over ink at 84%, `blur(24px) saturate(1.1)` (16px under 40rem).
- **Level 3, the receipt and forms panels:** sheen over ink at 90%, `blur(32px) saturate(1.1)` (20px under 40rem).
- Levels 2 and 3 share a 14% white rim, the sheet radius and 24px padding (32px from 768px).
- **Fallbacks:** without `backdrop-filter`, every level becomes glass-dense. Under reduced transparency or more contrast, levels 2 and 3 become glass-dense and the rail becomes solid void. Legal text uses a dense panel at 96% case with no blur.

### Light fields
- **Swirl bands:** two full-bleed swirl crops (pearl behind Exhibit A, ember under signup), feathered by masks so no rectangle shows, capped at 28rem tall, painted as siblings before the glass that sits over them.
- **Hero field:** pure-CSS radial pools (teal, periwinkle, coral) rising under the plate strip, masked to fade into the void, with grain over them so the gradients dither instead of banding.
- **Page glow:** one per plate page, a static radial pool of that page's own spill colour (26% and 15%) behind the head and header plate, up to 52rem tall. Pure CSS: never an LCP candidate, never moves.

### Named Rules
**The Glass Over Something Rule.** Glass is used only where it blurs real art or page content. The art is always a sibling painted earlier, never an ancestor, and no glass surface or its ancestors takes transform, opacity, filter or mask.

**The Spill Default Rule.** Every plate and glass surface sets its spill through a class. Never inline, and never leave it undefined.

## Shapes

A small radius scale tied to role: 4px for inner crops, swatches and alerts; 10px for plate frames; 12px for tiles, story cards and opener-art frames; 20px for panels, glass and case sheets; full pills for buttons, inputs, chips and the skip link. The rail is square. The one declared exception is a 2px drawn redaction bar in the receipt. Borders are 1px hairlines on surfaces and 2px on controls. Art is clipped (`overflow: clip`, never hidden, so scroll timelines still work) to fixed ratios: 4:5 cover, 3:4, 1:1, 4:3, 2:1, 3:1 and wide header crops.

## Components

### Buttons
- **Shape:** full pill (999px), at least 48px tall, 8px by 24px padding, Inter Tight 600.
- **Primary:** ice fill, on-ice text. Hover lightens to ice-hover and press deepens to ice-active, with a 200ms colour change only: no lift and no glow.
- **Outlined danger:** transparent with a 2px danger border and danger text; hover adds a 14% danger wash.
- **Text link:** the quiet second action beside a button, underlined ice, Inter Tight 500, 48px tall.

### Chips
- **Style:** 48px pills on the case surface with a 1px control-border outline, Inter Tight 500, a 14px status icon from the SVG sprite.
- **State:** pressed (`aria-pressed`) and hover (real hover devices only) look the same: lift fill and a heading-coloured border. A chip lights its pip in the meter with a 2px ring in the chapter accent.

### Cards / Containers
- **Tile:** case gradient, 1px hairline, 12px radius, top inner highlight, fluid 16 to 24px padding. The tinted variant uses raised or an accent mix with a strong hairline.
- **Plate:** a framed image with its own light. An 8px frame tinted 30% toward its spill over the case gradient, a 10px frame radius, a 4px inner crop radius, spill shadows by tier and a lit top rim. Before the photo loads, the crop shows the spill colour dimmed. Optional caption in caption type, 12px below.
- **Panel:** case, 1px hairline, 20px radius, 24px padding (32px from 768px). Variants: glass level 3 for forms, dense for legal reading.

### Inputs / Fields
- **Style:** pill-shaped, at least 48px, ink at 85%, a 2px control-border outline, Inter Tight 400 1rem, text-2 placeholder, ice caret. Labels sit above in Inter Tight 600. Checkboxes are 20px with an ice accent, in a 48px row under a hairline.
- **Focus:** the global 3px ring in the chapter accent at a 2px offset (ice inside panels), with the void halo inside glass.
- **Error:** the border turns danger; the message below is danger caption text led by a masked circle-alert icon. A non-empty alert gets a 1px danger border and a 4px radius. Empty error slots take no space.

### Navigation
- **Rail:** sticky glass level 1, at least 48px tall (60px from 48rem). The wordmark is League Gothic uppercase, 1.75rem, tracked 0.06em. It sits left on phones and centred from 48rem, with the single "Get updates" link at the right in Inter Tight 500 with a 35% underline that goes solid on hover.
- **Footer:** sits on the void with only a top hairline. Inter Tight 0.875rem in text-2. The non-affiliation line comes first, then legal links as 48px targets, contact and copyright.
- **Skip link:** the first element, shown on focus as a light pill above the rail.

### Story Card
A dark raised card with a real swirl crop in flow at its top or bottom edge, bled to the card edge and faded into it by a mask. One huge League Gothic number in a colour sampled from that swirl. The swirl is its own block and is never under text. On hover-capable devices the swirl image (not the card) swells 5% over 450ms.

### Clue Meter and Pips
A tinted tile with a label row, a League Gothic score with an italic serif "of 4", four 30px pips and four chips. Pip kinds are drawn, not coloured: agrees is a solid text-2 swatch, differs is half-filled meta with a meta rim, missing is a dashed heading-coloured outline. Each pip has a text label.

### Receipt
A glass level 3 card laid over the lower right of the Exhibit A plate. It has a dashed header rule with a League Gothic "A" in the chapter accent, then rows of an uppercase label, a serif value with tabular figures and an icon-plus-word status. A drawn redaction bar and a dashed absent rule stand in for hidden values. Rows collapse to one column when the receipt itself is narrow.

### Chapter Opener
A 1px top rule (the chapter accent mixed 55% into the hairline), then the headline. From 60rem it is two columns with a framed art-only swirl card beside the heading.

### Motion
Scroll-linked and opt-in. It runs only inside `prefers-reduced-motion: no-preference` and `@supports ((animation-timeline: view()) and (animation-range: entry))`, so start states never exist for anyone else.
- **Hero:** the field blooms once on load (1.8s, opacity and a 0.98 scale) and its three centres drift downward over the first 90vh through registered properties. The side plates fan out and tilt 3 degrees over the first viewport. The deck, actions and note rise ahead of the page and soften to 15%. The h1, the cover and the centre plate never move.
- **Entrances:** opener headings, the closing deck, the pull quote, steps (staggered), meter contents, card lines and receipt rows rise in on their own view timelines, finishing around cover 45 to 50%. Story numbers rise from a 0.82 scale. Form fields slide up 3rem into the signup glass (translate only, always usable). Pips fill from the inline start.
- **Art:** swirl crops pan (±7% by ±5%, linear), swell (1.18 to 1.04 to 1.18) and hue-shift within ±8 degrees inside their clipped frames. The pearl band sweeps sideways and the ember band rises diagonally (no hue). From 60rem, step and bento plate images pan at a constant 1.12 scale. Bento plates and the exhibit plate settle up from 3rem and a 0.96 scale.
- **Plate pages:** below 64rem only the margin plates settle and their swirls pan and swell without hue. From 64rem they are sticky and static. The h1, header plate, 404 strip, text, panels and glass never move.
- **Reduced motion:** every animation stops and smooth scrolling turns off. Colour transitions stay.

## Do's and Don'ts

### Do:
- **Do** give every plate a spill class and a tier (A, B or C), and keep the #3a3a3a default in place.
- **Do** keep text on solid, glass or void grounds only. Art sits above, below, beside or behind a panel, never under a text box.
- **Do** reset the accent to ice on every panel, and keep chapter accents to rules, numerals, small marks and the focus ring.
- **Do** put new motion inside the reduced-motion and `animation-timeline` guards, move children and pseudo-elements only, and let entrances finish by cover 50%.
- **Do** keep targets at least 48px, the 3px focus ring with a 2px offset, the void halo on glass, and `scroll-padding-top: 5rem` under the sticky rail.
- **Do** give forced colours real system colours: hide plates, grain and the hero field, border tiles, chips and panels in CanvasText, and draw the focus ring in Highlight.
- **Do** tag every art wrapper with `data-art-family`, give full-bleed art a `data-art-palette`, show each image once per page, and never let two adjacent full-bleed sections share a family or palette.
- **Do** set statuses as an icon plus a word, never colour alone, and keep the art decorative (`aria-hidden`, empty alt).

### Don't:
- **Don't** paint a section background or stack full-width colour bands. The page may have at most one page-level art field (it ships none), and the three swirl moments alternate with void chapters.
- **Don't** fill a button or any surface larger than a tile with a chapter accent.
- **Don't** use a hue between 125 and 160 degrees anywhere.
- **Don't** animate a glass surface, a legal panel or their ancestors (no transform, opacity, filter or mask), any body text, the h1, the header plates or the hero cover.
- **Don't** scale a plate image above 1 below 60rem, and don't loop or repeat any motion.
- **Don't** use `var()` inside `backdrop-filter`. Write literal blur values, or the generated `-webkit-` copy breaks.
- **Don't** fake a League Gothic bold or set display type in lowercase.
- **Don't** use meta text on glass or over art. Use text-2 or receipt-label.
- **Don't** add hover lift, glow or growing rings. Feedback is colour, plus the swirl image swell.
