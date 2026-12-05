# 06 — Void editorial: fresh references and 3 sketch recipes

**Brief (owner, 2026-12-05):** keep the Dark editorial direction (a magazine long-read with a condensed headline beside a framed cover, numbered steps on framed plates, an annotated receipt on frosted glass, and a signup on glass). Two changes:
1. The ground becomes a **dark neutral void**: near-black, cool or neutral, never warm brown. All colour comes from the framed art.
2. Add a **bento section** inside the long-read: mixed-size tiles for the facts (60 days, 18+, 0 logins), a clue meter and art tiles, written in the magazine voice.

**Exclusions checked:** no ID, site or brand from `00-excluded-references.md`, `01-editorial.md`, `02-ambient.md`, `03-bento.md` or `01.1-DESIGN-RESEARCH.md` appears below. Hebbia, MasterClass, Esquire, TIDAL, V–A–C, LinkedIn, Josephmark, Partiful, Resend, SSENSE, mmmmenu and the rest were all skipped, even when they came up in search results.

**Method:** 13 style and screen searches. I read 5 full Refero style documents (Catalog, Atlas, Electronic Materials Office, Deezer, Slash) and pulled 3 screen details (ManyChat magazine, plus Clay stories and Netflix Tudum, which I rejected: Tudum uses colour bands, which are stripes, and Clay is a uniform 3-column grid). All hexes and values below come from those documents, not from memory.

---

## The 6 references

### Need 1: void-black culture pages where colourful imagery pops

#### V1. Catalog, "record shop after dark" (style)
- **Refero ID:** style `9dcc1f03-c272-449e-b154-08e7539ff7c7` · catalog.works
- **Why:** a matte, neutral near-black "room" where only the artwork carries colour. The style says it outright: *"Let empty space be this solid field instead of adding alternating bands."*
- **Take:**
  - Neutral ramp. The canvas `#181818` is a little too light for us, so darken it (see the recipes), but keep the steps: raised `#1e1e1e`, control `#262626`, hairline `#303030`, window edge `#3b3b3b`, muted copy `#bcbcbc`, metadata `#a3a3a3`, paper `#fafafa`.
  - **Editorial cover** component: 580px tall, `border: 2px solid #262626`, radius 16px, top scrim `linear-gradient(rgba(0,0,0,.8), rgba(0,0,0,.4), transparent)`, title at 24px/1.25 inset 24px. This is our framed step plate and our cover.
  - **Cover-wall edge light:** `0 4px 6px -1px rgba(255,255,255,.2), 0 2px 4px -2px rgba(255,255,255,.2)`. A thin light edge where art meets the void, so frames read without heavy borders.
  - Rhythm: 200px between chapters, a 1380px shell with 40px side padding, captions *outside* the image (16px below, 8px inset).
  - Lemon `#f5f89e` is the only accent and appears on controls only. This is the source of the single-accent discipline in Recipe B.
- **Target section:** page ground and rhythm; numbered step plates (editorial cover); hero cover frame.

#### V2. Atlas Card, "reflected worlds of access" (style)
- **Refero ID:** style `6a12210f-e910-4d33-9788-ed039660beb0` · atlascard.com
- **Why:** pure black theatre where *"color lives in the scenes rather than the interface."* Saturated full-bleed scenes sit beside a narrow factual reading column. It is the strongest Refero example of art popping on true black.
- **Take:**
  - Canvas `#000000`, panel `#141414`, action `#1e1e1e`, rule `#272727`, muted `#808080`, paper `#f8f8f8`.
  - **Chapter fade** `linear-gradient(in oklab, #141414 0%, #000 100%)` marks a chapter without drawing a box or a stripe.
  - **Caption glass** (our receipt annotations and clue chips): `background: linear-gradient(rgba(255,255,255,.15), rgba(255,255,255,.09)); backdrop-filter: blur(50px); border-radius: 24px; padding: 8px 16px`, with 12px uppercase mono text at 80% white.
  - **Feature row** for the privacy facts: a 5fr:9fr grid with a 60px gutter, 1px `#272727` rules between rows rather than cards, 88px vertical breathing room, a 28px bright title and 24px grey body.
  - **Monumental heading chamber:** headline, then **104px**, then a category label and grey lead. Use it for the closing signup headline.
  - **Portal composition:** a full-width media stage (836px) with one crisp framed object at its centre, about 250×395px, edged `1px rgba(255,255,255,.32)`. This is the source of Recipe A's hero.
- **Target section:** hero (portal cover), receipt annotation chips, privacy rows, closing chamber.

### Need 2: editorial bento grids that read like a magazine spread

#### B1. ManyChat "Chronically Online" magazine home (screen)
- **Refero ID:** screen `5851f3de-d98d-4c61-93a2-ea8dff6d7e02` · https://refero.design/pages/5851f3de-d98d-4c61-93a2-ea8dff6d7e02
- **Why:** a dark magazine homepage whose tile grid is broken up by **full-width typographic quote breaks** and contains an **embedded subscribe tile**. That makes it read like a printed spread, not a SaaS feature grid.
- **Take:**
  - Ground `#000000`, tiles `#111315`, stroke `#1f1f21`, meta grey `#9EA0A4`, and one **accent callout tile `#DDD88E`** (muted citron). Exactly one tile in the grid is coloured, which is a good model for our "60 days" or clue-meter tile.
  - 4–5 narrow columns (desktop), gutters 24–36px, tile radius 12–16px, padding 16–20px. A tiny 10px uppercase label with 1.5–2px letter-spacing ("STORY", "FEATURE") goes top-left in each tile; this becomes "FACT", "CLUE", "PLATE".
  - Full-width **quote breakers** between grid runs set in the display face, 0.9–1.0 line-height, with a small source pill under them. Use this to make the bento "a page" of the magazine rather than a widget block.
  - Motion: tiles rise with a 40–80ms stagger, 350–450ms `cubic-bezier(.22,1,.36,1)`; on hover the tile lifts `translateY(-6px)` and the image scales to 1.06. Gate both behind `prefers-reduced-motion`.
- **Target section:** bento layout logic (tile labels, a single coloured tile, the quote breaker inside the grid). The embedded-tile idea could also hold a mini signup prompt.

#### B2. Electronic Materials Office, "occult hardware in the dark" (style)
- **Refero ID:** style `467d0d59-a87d-4d55-93c9-b05889ccc552` · electronicmaterialsoffice.com
- **Why:** a black page whose cards sit on a strict **12-column grid in mixed widths** (920+448, 566+448+920, 684+684, 4×330) with captions *outside* the cards. That is how a magazine spread behaves. Its **dot-grid stat card** is ready-made for our facts.
- **Take:**
  - 12-column grid, 24px gaps, 24px window padding, all spacing in multiples of 12 (6/12/24/48/96).
  - Squircle cards `#1b1b1b`, radius 20px, no borders and no shadows, media edge to edge, caption 12px below: a white lead phrase ending in a period, then a grey sentence on the same line, 21px/1.
  - **Dot-grid stat card:** `background-color:#1b1b1b; background-image: radial-gradient(circle, rgba(255,255,255,.1) 1px, transparent 1px); background-size: 12px 12px; border-radius: 20px; padding: 24px`. The layout is a grey lead-in, then the figure (67px, weight 550, −0.1em), then a grey unit line. This maps to "60 / days before your clues expire", "18+ / only", "0 / logins".
  - Mono badge: `1px solid #6d6d6d; radius 6px; padding 8px 12px` in uppercase mono, for the clue meter's labels.
  - **Do not take** its alternating `#000`/`#111` bands (stripes, which the owner rejected) or its red glow on the CTA.
- **Target section:** bento grid geometry and fact tiles; the step-plate captions (captions outside the frame).

### Need 3: condensed display plus serif or grotesk on black, with a quiet accent

#### T1. Deezer, "electric pop stages" (style)
- **Refero ID:** style `4c7ddf07-67a1-4c1d-8cde-053023e58492` · deezer.com
- **Why:** a tall, narrow, heavy condensed display on an unpainted black stage, with a plain grotesk for everything else and one accent kept to small controls.
- **Take:**
  - Type roles: condensed display 700 at **80px/1** (hero) and **48px/1** (sections), normal tracking, sentence case. Body at 16px/1.5 grotesk, even beside huge art. *"Do not replace the condensed display with a standard-width headline."*
  - Neutrals: canvas `#000000`, control `#242326`, hairline `#38373b`, edge `#4e4c51`, support text `#a19fa4`.
  - Accent discipline: `#ad47ff` appears **only** on the primary action and `#bb73ff` only on active links. The page stays black. One concentrated "insert" colour (`#e6e951`, acid yellow) is allowed for a single reassurance panel. Model this for the receipt annotation or one bento tile.
  - Spacing: 32px within a text stack, 64px from text to media, 160px between chapters, 112px desktop rails. Buttons are 48px tall with **12px corners, not pills**.
  - **Angled editorial mosaic:** a tile grid rotated about 25°, scaled beyond a 420px container, with a radial alpha mask that dissolves into black. This is an option for the art tile in the bento.
- **Target section:** headline scale and type roles; button shape; the single-insert-colour rule.

#### T2. Slash, "serif in the shadows" (style)
- **Refero ID:** style `350e0391-9d87-4830-8d2b-826b3e9fc795` · slash.com
- **Why:** the closest match on Refero to the ground the owner wants: **`#040406` almost-black with a cool cast**. An editorial serif sits over a compact grotesk, and the accent only behaves like reflected light.
- **Take:**
  - Cool neutral ramp: canvas `#040406`, carbon `#0b0c0e`, charcoal face `#121317`, fine division `#1c1d22`, graphite edge `#2e3038`, control outline `#464853`, then text greys `#5e616e` / `#777a88` / `#9194a1` / `#acafb9` (body) / `#c7c9d1` / `#e2e3e9`, white.
  - Serif rules: weight 400, **+0.01em** tracking, 64px/1.05 opening and 88px/1 chapters, with *true italic* for one meaningful word (semantic, never a colour swap).
  - **Display case** for step plates and bento art tiles: `linear-gradient(201deg, #121317 13.96%, #0b0c0e)`, radius 10px, plus a separate **masked rim** overlay: `1px solid rgba(255,255,255,.6); mix-blend-mode: overlay; mask-image: linear-gradient(#fff, transparent)`. The frame catches light at the top and fades out at the bottom.
  - **Email pill** for the closing signup on glass: 520×60px, `linear-gradient(135deg, rgba(255,255,255,.08), rgba(255,255,255,.02))`, `1px solid rgba(255,255,255,.1)`, with a nested 48px white pill action inset 8px.
  - Focus ring: 2px with a 2px offset in one quiet annotation hue (`#cc9166`). We should swap in a cool hue.
  - **Reject:** the *warm horizon* (`#2e2a26` grain band) and gold numerals, because they are the warm-brown cast the owner just ruled out.
- **Target section:** ground hex family; step-plate frame (display case and rim); closing signup pill; serif rules.

---

## What the 6 add up to

- **Ground:** every reference keeps one unbroken dark field and separates chapters with space, type and framed media, never bands. The warmest neutral among the six is Catalog's `#181818`, which is still neutral. Slash `#040406` is the cool extreme.
- **Colour:** only inside frames. Each UI accent is limited to one role (Catalog lemon on controls, Deezer purple on the CTA, ManyChat citron on one tile, EMO red on labels).
- **Frames:** a thin light edge (Catalog edge light, Slash masked rim, Atlas `rgba(255,255,255,.32)`), not thick white outlines.
- **Bento as a spread:** a 12-column mixed-width grid (EMO) with captions outside the tiles, one coloured tile, and a full-width quote breaker inside the grid run (ManyChat). Tiles are labelled like magazine furniture ("FACT 01").
- **Glass:** three ready recipes: Atlas caption glass (annotation chips), Slash email pill (signup), EMO smoked glass `linear-gradient(90deg, rgba(47,47,47,.9), rgba(38,38,38,.9)); blur(7px); radius 12px` (receipt card base).
- **Contrast note:** EMO's two-tone grey `#6d6d6d` is about 3.8:1 on near-black, so keep it for text 24px and larger. Body copy should be about `#a3a5ab` or lighter (5.5:1 or better).

**Fonts already used in sketch 001 (avoided below for freshness):** Bodoni Moda, Barlow Condensed, Archivo, Figtree, Hanken Grotesk, Instrument Sans, Geist Mono.

---

## 3 variant recipes for the sketch round

All three keep the same content and order (hero cover, numbered steps on plates, **bento**, receipt on glass, signup on glass) and differ in ground temperature, accent logic, type voice and hero composition.

### Recipe A: "Cinema Plate" (art-led, accents taken from the art)
*Primary: Atlas. Secondary: Catalog (cover frame and rhythm) and ManyChat (quote breaker).*
- **Ground:** `#060607` (neutral). Raised `#111214`, rule `#232428`, chapter fade `linear-gradient(in oklab, #111214, #060607)` used once, behind the bento.
- **Paper/text:** headline `#f2f2f0`, body `#b4b5ba`, meta `#8b8c92`, hairline `#232428`.
- **Accent system: drawn from the art.** No global UI accent. Each framed plate's dominant hue (sampled from its `references/` crop) colours only that chapter's numeral, its caption dot and a soft 0.25-opacity spill beneath the frame. The CTA is a neutral silver-white pill (`#f2f2f0` fill, `#0f0f10` text).
- **Type:** **Sofia Sans Extra Condensed** 800, uppercase, hero about 148px/0.86 and chapters 72px/0.9. **Newsreader** for decks and body (20px/1.5, true italic for captions). **IBM Plex Mono** 500 at 12px uppercase for plate labels and receipt annotations.
- **Hero composition: full-height cover with the headline overlapping.** A tall portrait cover (about 44vw × 88vh) sits centred like Atlas's portal, framed with a 2px `#262626` edge and the Catalog edge light. The condensed headline runs across the cover's lower third and breaks out past both edges. The deck sits below the fold line in Newsreader, with a caption-glass chip on the cover ("PLATE 00 · cover").
- **Bento:** a ManyChat-style 4-column masonry run with one full-width condensed quote breaker in the middle. Fact tiles are `#111214` with 16px radius. The clue meter is the single tile filled with the art colour of the nearest plate.

### Recipe B: "Signal" (product-sheet precision, one accent)
*Primary: EMO. Secondary: Deezer (condensed scale, accent only on controls) and Catalog (single-accent discipline).*
- **Ground:** `#0a0a0c` (cool neutral). Tile `#16171b`, hairline `#26272d`, no bands anywhere.
- **Paper/text:** two-tone headlines with a white `#ffffff` claim and a grey `#6f7178` continuation (24px and up only). Body `#a3a5ab`, mono labels `#8a8c93`.
- **Accent system: a single accent, signal coral `#ff5a3c`.** It appears only on mono chapter labels, the clue-meter fill, the CTA, and the focus ring. Nowhere else, never as a fill larger than a button (the EMO and Deezer rule).
- **Type:** **Antonio** 700 condensed for the headline and the big figures (hero 128px/0.88 at −0.01em; facts 72px). **Schibsted Grotesk** 400/500 for sentences and body (18–20px). **Martian Mono** 300 at 13px uppercase for labels, badges and receipt lines.
- **Hero composition: cover right with a giant headline.** On the 12-column grid, a coral mono label takes columns 1–4 and the headline spans columns 1–7 in 3 stacked lines. The cover takes columns 8–12 as a 20px-radius squircle plate, captioned *outside*, 12px below ("Cover. Two strangers, one clue."). A smoked-glass receipt stub peeks off the cover's lower-left corner.
- **Bento:** EMO-strict 12-column mixed widths. Row 1 is an art tile (7 columns × 2 rows) next to a "60 days" dot-grid stat tile (5 columns). Row 2 is an "18+" tile (5 columns) next to the clue meter (7 columns, segmented bar plus mono badges). Row 3 is "0 logins" (4 columns) next to two art tiles (4+4). All captions sit outside the tiles.

### Recipe C: "Masthead" (magazine cover energy, an accent per chapter)
*Primary: ManyChat magazine. Secondary: Slash (cool ramp, serif, frame rim, email pill) and Deezer (one concentrated insert).*
- **Ground:** `#08080b` (cool, a step lighter than Slash's `#040406`). Case gradient `linear-gradient(201deg, #121317, #0b0c0e)`, division `#1c1d22`.
- **Paper/text:** headline `#eeeef2`, body `#acafb9`, meta `#777a88`, a quieter grey `#5e616e` for folios.
- **Accent system: one accent per chapter**, used only for that chapter's folio number, its rule tint and at most one tile or chip:
  - 01 steps lilac `#c3b4ff`
  - 02 bento citron `#dfe46a`
  - 03 receipt cyan `#7fdde4`
  - 04 signup coral `#ff9a85`

  These are kept close in lightness so the page reads as a colour-coded issue rather than a rainbow.
- **Type:** **League Gothic** for the masthead and chapter openers (masthead about 19vw/0.82 uppercase; chapters 96px). **Source Serif 4** 400 for decks and body, at +0.01em on display sizes, with *true italic* for one meaningful word per heading (the Slash rule). **Inter Tight** 500 at 12px uppercase for tile labels ("FACT 02", "CLUE") and controls.
- **Hero composition: centred masthead with a cover strip.** A full-width condensed masthead headline sits at the top, centred, like a magazine nameplate. Beneath it runs a horizontal **strip of 4 framed plates** (Slash display case and masked rim, 10px radius), with the centre plate larger as the "cover" and the others cropped at the viewport edges. A one-line Source Serif deck and an issue line ("Issue 01 · For listeners, by listeners") sit in Inter Tight.
- **Bento:** a ManyChat-style 5-column run where every tile carries a magazine label. The **"60 days" tile is the single citron insert** (the Deezer concentrated-insert rule). A full-width League Gothic pull-quote breaks the grid halfway. The signup chapter's Slash email pill (520×60px) is echoed as a small embedded "Get the next issue" tile.

### How they differ at a glance

| | A Cinema Plate | B Signal | C Masthead |
|---|---|---|---|
| Ground | `#060607` neutral | `#0a0a0c` cool | `#08080b` cool |
| Accent | taken from each plate's art | one coral `#ff5a3c` | one per chapter (4) |
| Display | Sofia Sans Extra Condensed | Antonio | League Gothic |
| Text face | Newsreader (serif) | Schibsted Grotesk | Source Serif 4 |
| Labels | IBM Plex Mono | Martian Mono | Inter Tight caps |
| Hero | full-height cover, headline overlaps | headline left (7 columns), cover right (5 columns) | centred masthead plus a 4-plate strip |
| Bento | 4-column masonry plus quote breaker | strict 12-column mixed widths, dot-grid facts | 5-column magazine run, citron insert |

---

## Decision ledger

| Decision | Source | Role to preserve |
|---|---|---|
| One unbroken near-black field, no bands | Catalog "Matte canvas"; Slash "Canvas"; owner brief | Ground only; chapters split by space and type |
| Colour only inside frames | Atlas; Catalog | UI stays neutral except the one accent role |
| Thin light frame edge | Catalog edge light; Slash masked rim; Atlas portal edge | Frame edge only, never thick outlines |
| Captions outside frames | EMO media card; Catalog editorial cover | Step plates and bento tiles |
| 12-column mixed-width bento | EMO card rows | Bento geometry |
| Single coloured tile plus quote breaker | ManyChat `#DDD88E` tile and quote blocks | One tile only; breaker in display face |
| Dot-grid stat card | EMO | Fact tiles only |
| Condensed display at 80/48, buttons with 12px corners | Deezer | Headlines; actions not pills (except Slash email pill in the signup) |
| Serif 400 at +0.01em with semantic italic | Slash | Decks and headings in A and C only |
| Glass recipes | Atlas caption glass; EMO smoked glass; Slash email pill | Receipt chips, receipt card, signup only |
| Rejected: EMO alternating bands, Slash warm horizon and gold, Deezer acquisition bands, Tudum colour bands | owner's no-stripes and no-warm-brown rules | — |

## Not verified
- I worked from Refero's style documents and screen descriptions. I did not open the raw screenshot images.
- The proposed hexes (`#060607`, `#0a0a0c`, `#08080b`, the coral accent and the per-chapter accents) are my own derivations, not values from any reference. Contrast-check them in the sketch.
- The per-plate art colours in Recipe A depend on which `references/` crops are chosen; sample them with PIL when cropping.
