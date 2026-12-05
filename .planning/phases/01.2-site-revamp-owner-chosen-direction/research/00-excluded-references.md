# References excluded from 01.2 direction research

Excluded: every reference used in 01.1 (`01.1-DESIGN-RESEARCH.md`, `01.1-UI-SPEC.md`), Partiful, Frame.io, Bento, and every pick from the 2026-12-05 direction scan below.

## Style directions scan (2026-12-05, excluded)

I found 7 directions instead of 6. The extra one is a fallback, because one of the six may clash with the owner's goals. All IDs below are Refero style UUIDs unless marked otherwise. Preview images are at `https://images.refero.design/videos/<domain>/<id>/keyframes/0.jpg`, as returned by the tool. I worked from the search summaries, not the full style documents.

**1. Ambient Canvas + Glass (closest to what they liked)**
- **Essence:** one light field fixed behind the whole page. The liked glass cards float over it, and the only thing that changes as you scroll is the layout.
- **Refs:** Frame.io "cinematic glass currents" `93716619-4032-4155-9352-604e6db989b0`; Unicorn Studio `77c02a41-9c75-46a0-8abc-699dae657399`; MeltKit `2045b4ff-8247-4556-8040-58825b23702b`.
- **Palette:** `#08080a` base, violet `#5b53ff`/`#8960f0`, plum `#482a69`, deep blue `#0c1d32`, porcelain `#f5f5f8` text.
- **Type:** tight grotesk (Overused Grotesk / Geist) plus a mono for labels.
- **Moves:** the canvas uses `position:fixed`, and its color shifts slowly with scroll position rather than per section. Glass panels change shape from section to section (wide, then 2-up, then a stack). Big empty gaps let the light show through. Grain over everything.
- **Imagery:** one canvas only. No per-section art.
- **Why not stripes:** sections have no backgrounds of their own, so there are no edges to see.
- **Effort:** S. Delete the band backgrounds, add one fixed layer, keep the cards.

**2. Recap Story Slides**
- **Essence:** the page plays like a music recap. Each screen is one full-screen "slide" that snaps into place and makes one big claim: "Your Audio Twin listens to 87% of your top 50."
- **Refs:** Partiful "flashbulbs and flyer energy" `0089a3ee-da82-47b9-abbf-fbe00717088f`; screen: FlutterFlow 2021 year-in-review `a283b8b1-aee6-43e3-951b-bf5404b582bf` (https://refero.design/pages/a283b8b1-aee6-43e3-951b-bf5404b582bf); screen: Reclaim Recapped `3147ec5a-eac6-4080-8bd1-56e597d44e92`.
- **Palette:** `#000` base, then each slide floods with a single color: acid `#d6f31f`, pink `#f19ec8`, electric blue `#1253ff`, vermilion `#ff3601`.
- **Type:** chunky poster display face (Obviously / Anton) plus Inter.
- **Moves:** `scroll-snap-type: y mandatory`. Huge numbers as the main graphic. Progress ticks along the top like a stories app. Every slide gets a share card.
- **Imagery:** art sits inside cards, like stickers or cover art, never as a background.
- **Why not stripes:** each screen is a separate event, with changes in color, scale and composition. Risk: if every slide keeps the same layout, it becomes stripes again.
- **Effort:** M. Needs a new section rhythm, rewritten copy, and handling for reduced motion and mobile snapping.

**3. Dark Editorial / Big Type**
- **Essence:** a dark music magazine. Huge display lines, thin rules and captions, few boxes.
- **Refs:** Format "technicolor listening room" `3422750b-c290-4d1b-8943-d3a5e29a5b51`; Josephmark `8325ac5f-c044-4b27-98fb-b16b09a75a00`; The Verge `617b43b9-5685-46a3-ab84-ba0b77d0ac33`.
- **Palette:** `#0e0202` burgundy-black, `#1a1a1a` panel, `#fff`, vermilion `#ff3601` (calls to action only), pink `#ea53d8`.
- **Type:** editorial serif (PS Times / Instrument Serif) plus Neue Haas-style grotesk.
- **Moves:** headlines that run nearly edge to edge. Hairline rules and numbered "tracks" (01–06) as section markers. Asymmetric columns. Cover art set into the text like magazine photos.
- **Imagery:** inside the reading flow, as framed pictures.
- **Why not stripes:** one continuous dark page. Sections are separated by type and rules, not background bands.
- **Effort:** M. Mainly type and layout work; the glass shrinks to small accents.

**4. Bento Board**
- **Essence:** one dark page where features sit in a grid of mixed-size tiles: twin card, taste graph, privacy, waitlist.
- **Refs:** Step "electric pink confidence" `f9e2c945-0f2a-48d5-bd1a-e6bd581bad50`; Plastic Audio `3ee02fb5-0c52-48fc-b112-c1bd0d19de0b`; screen: Record Club home (bento, music-social) `867ec9c8-45c2-404f-8c77-41ac12c6cf40`.
- **Palette:** `#0a0a0a`, `#111` tiles, lime `#b4f213`, lilac `#cb98f5`, pink `#f66299`.
- **Type:** Uncut Sans / Inter plus Anton for numbers.
- **Moves:** tiles of different sizes in a 12-column grid. Small working demos inside tiles, like an EQ or a match meter. Tiles can be glass. One hero tile per screen.
- **Imagery:** inside tiles only.
- **Why not stripes:** the page reads as one board, not as rows.
- **Effort:** S–M. The existing cards map onto tiles.

**5. Poster / Zine Color-Block**
- **Essence:** gig-flyer energy. Huge stacked type, flat ink colors, overprint and halftone.
- **Refs:** Flying Papers `3d7b2a89-35bb-462e-9da4-54bee1b03b62`; basement.studio `6cef939c-6b1c-412c-a98e-571218aee64e`; THE1 `1241cf93-0866-41e4-b54e-05d45f9e7bcd`.
- **Palette:** `#000`, signal orange `#ff4d00`, butter `#f9cc73`, salmon `#f8c1ba`, violet `#61609a`.
- **Type:** Obviously / Basement-style condensed grotesk plus a mono.
- **Moves:** type bleeds off the edges. Blocks overlap at angles. Halftone textures. No glass.
- **Imagery:** cutouts and type are the art.
- **Why not stripes:** shapes overlap and break the grid. Risk: if colors fill whole sections, it turns back into bands.
- **Effort:** L. A full visual rebuild, and the liked glass is lost.

**6. Sticker / Collage Scrapbook**
- **Essence:** a dark corkboard covered in stickers, ticket stubs and album covers.
- **Refs:** Cards Against Humanity `3125d7d2-4ab7-4360-aec3-88d0c2e82c50`; Sundrop `976c66b0-132a-4b56-867e-d9e49797d3fd`; SquadEasy `a147a778-28c0-48e7-bea4-54291af34751`.
- **Palette:** `#000`, yellow `#fadf0e`, cyan `#a0e9ff`, pink `#ffa0f0`, lime `#e4ff60`.
- **Type:** Helvetica-style grotesk plus a handwritten face for asides (Caveat / Sharpie).
- **Moves:** slightly rotated cards. Tape and peeled-sticker edges. Stickers that drift a little on scroll. Handwritten notes.
- **Imagery:** loose objects scattered on one dark surface.
- **Why not stripes:** the scattered objects cross section boundaries.
- **Effort:** M. Needs a sticker asset set.

**7. Retro Hi-Fi / Gear (fallback)**
- **Essence:** the page as a piece of audio equipment: dials, VU meters, dot-matrix readouts.
- **Refs:** teenage engineering `8b0c66e4-0c52-4c34-b447-796f35795c90`; Nothing `ef592ebd-48db-497b-935f-e0fdd0ef40ec`; Telepathic Instruments `359661b2-0866-41e4-b54e-05d45f9e7bcd`.
- **Palette:** `#181818`, `#000`, yellow `#ffc700` or orange `#ff5000`, electric green `#37fa16`.
- **Type:** Ndot / dot-matrix display plus Geist Mono.
- **Moves:** labeled control panels. Meters that animate. Spec-sheet captions.
- **Imagery:** rendered objects or SVG gear.
- **Why not stripes:** one continuous chassis.
- **Effort:** M–L.

**Suggested pick:** 1 as the base, which fixes the stripes for the least work and keeps the glass, with one or two story-slide moments from 2 for the recap-season energy.

I didn't open the full style documents, so some details (for example whether Frame.io's light really sits behind the whole page) come from summaries. The fallback's IDs (teenage engineering and Telepathic Instruments in #7) were typed from memory and don't match the search results; re-check all three #7 IDs with `refero_search_styles` before using them. Palettes are the source sites' colors; adapt them rather than copying them all.

## Landing structures scan (2026-12-05, excluded)

Here are six page structures from Refero that avoid stacked bands. Most share one rule: **the page background is painted once, as a single fixed layer, and only the frosted cards scroll over it.** Refero has static screenshots only, so the motion notes are my recommendations, not what those sites actually do. Previews are at `https://images.refero.design/screenshots/<domain>/desktop/<file>_preview.jpg`.

---

### 1. One canvas, floating cards (recommended)
- Hero: big h1 and the CTA sitting straight on the canvas, no card. A few receipt fragments float around it.
- How it works: 3 small glass cards in a loose cluster, not a row.
- Ticker: one thin glass pill riding over the canvas, not a strip.
- Receipt: the largest glass card, slightly tilted, on its own.
- Privacy: 4 small glass chips scattered around the receipt.
- Signup: one centered glass card.
- Footer: plain text on the canvas.

**References:** Bento home `622daa02-16c4-4bbb-80f8-95497f6766f5` (pastel cards loosely clustered on one white canvas). Pop.site `ef43e6fe-5f3e-48a4-a029-5873689e288b` (uneven phone mockups). Partiful /cards `53254530-e0d6-44a2-a49f-f3410c348a41` (one white-to-purple gradient behind the whole page).
**Motion:** the background is fixed and slowly shifts color as you scroll. Cards drift up at slightly different speeds. Nothing snaps.
**Why no stripes:** there are no section edges at all. Variety comes from card size, tilt and spacing.
**Effort:** S. It mostly means deleting the per-section art bands and keeping the existing glass cards.

### 2. Bento grid in the middle
- Hero: full width on the canvas.
- One bento grid then holds How it works (3 small tiles), the receipt (a big 2×2 tile), privacy (2 tall tiles, 2 rows each) and the ticker (a wide 1-row tile).
- Signup: a centered glass card.
- Footer: inline text.

**References:** Vivid cards `129ca017-0909-4447-8897-22bd54a1c594` (tagged "Bento Grid"). Column `556092c0-8171-4ee1-8858-7d9a7bd243ab`. Resend broadcasts `859fc3e6-4f5a-4404-b21d-0192961e482a` (glass cards on near-black, soft glow).
**Motion:** tiles fade in one after another as the grid enters view. The receipt tile can animate its lines printing out.
**Why no stripes:** four sections become one block of mixed-size tiles, so scrolling hits about 3 beats instead of 7 layers.
**Effort:** M.

### 3. Sticky left heading, cards scroll on the right
- Hero: two columns, with a receipt peeking in from the right.
- How it works and privacy: the heading stays pinned on the left while the steps or privacy rows scroll past as cards on the right.
- Ticker: a small thing inside the right column.
- Receipt: breaks out to full width once, as the climax.
- Signup: back to two columns, pitch on the left, form card on the right.
- Footer: slim.

**References:** Medium membership `ebe68f34-dc1e-4091-a4cb-a734522f4c91` (the same two-column grid repeats down the page, headings left, stacked content right). Resend handbook `6b0a1134-1b31-460c-a813-f4e538ad2337` (sticky side column on one dark canvas). Mercury editorial `a4f2cc10-bcdf-4ca6-baa7-6b150f108fd6`.
**Motion:** CSS `position: sticky`. A scroll-driven animation can light up the active step.
**Why no stripes:** the left column is a continuous spine and the page width changes only once, at the receipt.
**Effort:** S–M.

### 4. Editorial long-read
- Hero: oversized serif h1 opening the "story" of finding your twin.
- How it works: numbered paragraphs with small glass margin notes.
- Ticker: an inline pull-quote-style rotating clue.
- Receipt: a figure inset into the text column.
- Privacy: a plain-English list, like an annotated policy.
- Signup: closes the story as the final paragraph.
- Footer: minimal.

**References:** Flask.do manifesto `539d09eb-1e76-48b3-85fc-03d9cf940446` (single dark column, mono text, glow accents). Skiff annotated privacy policy `861b7746-d12e-4f44-af4c-b16b89aa45ef` (plain-English next to the legal text, a good fit for the privacy panel). SSENSE feature `080db10c-5fa3-4c6c-94db-3c9e3e1a8986`.
**Motion:** very little. Text fades in as you read and a progress line runs down the side.
**Why no stripes:** it is one reading column on one surface, paced by type size and inset figures.
**Effort:** S. The copy has to be strong.

### 5. Connected path or timeline
- Hero: at the top of a drawn line.
- How it works: 3 glass nodes along the line.
- Ticker: clues as small dots along the path.
- Receipt: the line ends at the match card.
- Privacy: 4 rows hang off the line as side branches.
- Signup: the end of the line.
- Footer: below that.

**References:** Endless.io canvas `d8c5ab31-6483-4546-8238-e6c05105eab4` and `6fb4e0be-28dc-4681-b46c-83f318c2e8d8` (white nodes linked by curved paths on one purple-to-mauve gradient). Hers expectations `7d3715c9-223b-4413-a764-15a066f92a1c` (3 step cards linked in a vertical timeline).
**Motion:** an SVG path draws itself as you scroll (`animation-timeline: scroll()`) and nodes pop in when the line reaches them. It can run horizontally inside a pinned section on desktop.
**Why no stripes:** one continuous line joins every section, which gives the "taste journey" feel that fits the recap-season energy.
**Effort:** M–L.

### 6. Split screen, fixed visual on one side
- The left half is a fixed visual (glass receipt or twin artwork) that changes as you scroll.
- The right half scrolls through hero copy, steps, privacy and the form.
- The ticker runs along the bottom edge of the fixed half.
- The footer sits under the right column.

**References:** Bento signup `1769605e-6f9d-47db-b4a2-8dda4cf75724` (text left, big blurred abstract right). HTTPie AI waitlist `8a695e2d-640e-4efc-9094-a6d0dc7f8dde` (dark single screen, artifact beside the waitlist form). IFTTT walkthrough `abaef61d-bf41-4a3d-8c0a-69cc6d041b14` (50/50 split).
**Motion:** the fixed visual swaps state, e.g. a receipt line highlights to match each step on the right.
**Why no stripes:** half the screen never moves, so nothing can stack.
**Effort:** M. On mobile it collapses to pattern 1.

---

**My pick:** pattern 1 as the base, with pattern 3's sticky heading for How it works and privacy. It is the smallest change, keeps the glass cards the owner liked, and the main work is removing the full-bleed bands. Patterns 5 and 6 add scroll-driven code that the content doesn't really need.

For privacy, Clearful's consent card `f3360585-9ee4-4f8b-9e87-c0889dc1d67c` shows "Your privacy matters" as 3 bullets inside the signup card. That suggests moving the 4 privacy rows next to the form instead of giving them their own section.

I didn't check the current codebase, and Refero had no wrapped/recap-style marketing pages or real receipt showcases (its receipt results were transactional screens), so the receipt treatment has no direct reference.

