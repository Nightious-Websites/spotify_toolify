# 03 · Direction research: Bento board

**Brief:** the home page becomes a board of mixed-size tiles on one plain dark ground. Art lives only inside tiles. A few tiles hold small working demos: a match meter, a cluster of overlap chips and a mini receipt. There are no full-bleed section backgrounds, so nothing can stack into stripes.

**Method (refero-design):** 5 style searches and 1 full style (mmmmenu). 6 screen searches, 7 screen details, 6 screen images inspected by eye. Exclusions were checked against `00-excluded-references.md` and `01.1-DESIGN-RESEARCH.md` by ID, site and brand. None of the 6 picks below appear in either. Plastic Audio, Step, Bento, SoundCloud-style, Pryzm and Hers came up in searches and were skipped as excluded or too close to excluded picks.

Product guardrails this direction has to respect (`PRODUCT.md`):
- "Evidence, not proof". The meter counts clues ("3 of 4 clues agree") and never shows a percentage score.
- No fabricated metrics. Every demo tile carries the existing "Example only. Not a real person." label.
- No platform green.

---

## Task A: Refero references (6)

### A1. mmmmenu, "monochrome stage, colorful outcomes" (product board / style system)
- **ID:** style `83ba6fdc-683c-4650-870e-4ebf8971a8b2` (full style read)
- **Preview:** https://images.refero.design/videos/mmmmenu.app/52010e16-5db1-48f1-8f32-341f6c13eeec/keyframes/0.jpg
- **Take:**
  - **Shell vs stage.** The shell is monochrome and colour appears only inside clipped "stages". The style's own transfer rule is "Separate chapters through space and media rather than alternating colored full-width bands." That is the exact fix for the striping complaint.
  - **Material stage plus floating panel.** A crisp interface panel floats over a textured art field, inset at least 32px for large demos. For us, the art field becomes our crops and the panel becomes the glass card.
  - **Radius and gaps:** media and panels 14px, stages 16px, pills 9999px. Stages sit 8px apart. Process grid gap 20px. Sections use 80px vertical padding and 56–72px from intro to proof.
  - **Shadow on floating panels:** `0 0 0 1px rgba(0,0,0,.1), 0 4px 24px -6px rgba(0,0,0,.25)`. On our dark ground, invert the ring to `rgba(255,255,255,.1)`.
  - **Glass control:** `backdrop-filter: blur(20px) brightness(1.5)` on a white 10% fill. Glass is a panel/control role, not a slab.
  - **Eyebrow pill:** 14/20, padding 2px 6px, fill black 5% (dark mode: white 6%).
  - **Type:** one grotesk, display 48/1 at 600 weight and -0.05em, section headings 36/1.1. The display size is only one step above the section headings because the media carries the spectacle.
  - **Stage hexes:** navy `#0d255b`, rose `#c8859d`, sand `#d1bfaf`, forest `#0a1b11`. Reference only: our crops replace them, and forest is dropped (green).
- **Maps to:** the overall board grammar, the hero art tile, and the 3-step chapter ("three-step explanation": step pill, then copy, then a panel on a material stage).

### A2. Airbuds, Music Compatibility (social app, match meter)
- **ID:** iOS screen `1904948a-315c-4106-9130-8268a92737ec`. https://refero.design/screens/1904948a-315c-4106-9130-8268a92737ec
- **Preview:** https://images.refero.design/screenshots/150/mobile/5ba58b71-ec71-4a2b-9c9e-d8686166179e_thumb.jpg
- **Take:**
  - **Layout:** one big score sits in a glowing rounded container, with two rounded-square avatars pinned on opposite diagonal corners that overlap its edge.
  - **Labels and stats:** a pill label ("Music Compatibility") under the heading, then a row of 3 translucent stat circles (tracks / artists / genres, big number over small grey label).
  - **Close-out:** a full-width action, then a quiet "How is it calculated?" pill link.
  - **Palette:** violet `#7e28c9`, magenta `#d82199`, cyan `#58c0df`, plum `#852f62`, near-white `#f2f0f1`.
- **Adapt:**
  - The score becomes a clue count ("3 of 4") in wide display numerals, not a %.
  - The avatars become two abstract initials discs (no faces).
  - The three circles become agrees / differs / not shared.
  - "How is it calculated?" becomes "How we compare", which anchors to the receipt tile.
  - Use our crop palette, not Airbuds violet.
- **Maps to:** the hero art tile's live **match meter** (glass panel).

### A3. Tripsy, Travel Stats recap (data tile)
- **ID:** iOS screen `0f7773ad-88bf-4dcb-bac8-cde35d8777b7`. https://refero.design/screens/0f7773ad-88bf-4dcb-bac8-cde35d8777b7
- **Preview:** https://images.refero.design/screenshots/149/mobile/a136d70d-8d7c-4bc6-bd25-bd7d8d5d2ba2_thumb.jpg
- **Take:**
  - **Art held inside small tiles.** Photos sit in a grid of small rounded tiles (about 18px radius, about 12px black seams) rotated about -30° inside the card top. This is the clearest "art lives inside tiles" move in the set.
  - **Stat grid:** a 2×3 grid of big white numerals over grey labels.
  - **Total card:** the recap ends in a white rounded card ("Total" plus large figures) that rises from below.
  - **Hexes:** `#131313` ground, `#f8f8f8` card, `#636365` label grey, `#5d5dff` emphasis.
- **Maps to:**
  - The **receipt tile**: a stats header, then a pale receipt card rising into the tile.
  - The **"60 days" trust numeral tile**.
  - Optional: the rotated mini-tile collage as the phone hero art (3–4 rotated crops).

### A4. ElevenMusic, artist analytics (music dashboard)
- **ID:** web screen `cf9a0127-c4e6-4812-bf3e-80c9f338ec90`, sibling `e34477f1-bf47-444a-8b93-347c7dc67f18`
- **Preview:** https://images.refero.design/screenshots/elevenmusic.io/desktop/cf9a0127-c4e6-4812-bf3e-80c9f338ec90_preview.jpg
- **Take:**
  - **Tile anatomy:** near-black ground with a matte tile one step lighter. 1px hairline border, about 12px radius.
  - **Header row:** title on the left, a small-caps column label on the right ("PLAYS", "LISTENERS"). Value rows are right-aligned.
  - **Layout:** a wide card over a two-card summary row, which is a natural 12-col rhythm (12 / 6+6).
  - **Tooltip:** a floating white tooltip sits on a dark inner panel (tile-in-tile).
  - **Hexes (observed, ±):** `#0a0a0a` ground, `#141414` tile, `#262626` hairline, `#8a8a8a` label, `#3b82f6` single data accent.
- **Maps to:**
  - **Step 2** "Compare the evidence": demo rows with a right column labelled "STATUS".
  - The matte **trust tiles**: hairline, small-caps label, one line each.

### A5. YouTube Music, iOS home-screen widget (music widget tile)
- **ID:** iOS screen `ab37e387-1d17-4437-828e-e08f047a85fe`
- **Preview:** https://images.refero.design/screenshots/musicyoutube.com/ios/ab37e387-1d17-4437-828e-e08f047a85fe_preview.jpg
- **Take:**
  - **Two tiers in one tile.** A widget is a single tile of about 24px radius split by tone, not by a line. The top tier holds a square art block on the left, a small-caps label ("RECENTLY PLAYED"), a bold title and a round play glyph. The lower, lighter tier holds a 2×4 thumbnail grid.
  - **Tone steps:** slate `#3a4458` tile on a `#2e323b` ground. The tier difference is about +6% lightness.
- **Maps to:**
  - **Step 1** "Post your clues": square photo crop, then "STEP 1" small caps, then the title. The lower tier holds a mini clue field ("City · Lisbon").
  - The **overlap strip** uses the same two-tier logic.
- **Reject:** its album art (faces). We use our crops.

### A6. 222, "connie & danny" Overlap tab (social app, shared-taste list)
- **ID:** iOS screen `00ade516-071b-4c61-9a9e-e78e8fb1178d`
- **Preview:** https://images.refero.design/screenshots/248/mobile/b9d92823-fb64-48f5-915d-d5e01c042513_thumb.jpg
- **Take:**
  - **"YOU BOTH…" list:** each shared item is one small outline icon plus one plain sentence.
  - **Tabs:** BIO / DYNAMIC / OVERLAP / EXPERIENCES, with the active tab on a soft dark pill.
  - **Event card:** bordered, with a trailing arrow.
  - **Actions:** two translucent pill actions docked at the bottom.
- **Adapt:**
  - Use the "you both…" phrasing for agree rows. Only where the copy owner approves it: current copy is frozen, so the chips reuse existing clue labels.
  - Translucent docked pills become the glass chips.
- **Reject:** the serif and the green-black ground (`#121910`, too close to the banned green family).
- **Maps to:** the **overlap chip strip** and the receipt's agree rows.

**Why these 6 differ:** a product-board style system (A1), a social match result (A2), a recap data card (A3), a music analytics dashboard (A4), an OS music widget (A5) and a social overlap list (A6). They cover two platforms, three palettes and three tile anatomies.

---

## Composite

### Reference lock
- **Primary:** A1 mmmmenu board grammar. One continuous ground, colour only inside clipped tiles, crisp panels floating over art.
- **Preserve:**
  1. One plain ground with no section backgrounds.
  2. Tile radius 24, inner panel radius 14.
  3. Art clipped inside tiles, never bleeding past a tile edge.
  4. Small-caps column labels (A4).
  5. Wide numerals as the only "big" graphic (A2/A3).
- **Borrow only:**
  - A2's meter composition (score container plus 3 stat circles).
  - A3's rising pale receipt card.
- **Role rules:**
  - Lime `#cdf070` stays CTA-only (existing token).
  - Each crop's colours act as tile-local statements (numerals, chip rims) inside that tile only.
  - Glass is a panel role over art, never a tile fill on the plain ground.
- **Reject:**
  - Full-bleed art.
  - Equal-size tile rows (they read as stripes again).
  - Percentages on the meter.
  - Faces or avatars from photos.
  - Airbuds neon violet as UI colour.
  - Serif word swaps.

### Grid
- **Desktop (≥1024px).** 12 columns, max width 1216px, side padding 32px, gap **16px**. Rows use `grid-auto-rows: minmax(148px, auto)`.
  - Tiles: radius **24px**, padding 24–28px.
  - Inner glass panels: radius **14px**, inset ≥20px from the tile edge.
  - The board splits into 4 "clusters" separated by 72–96px of plain ground. This is a rhythm of space, not bands. Each cluster mixes at least two tile sizes.
- **Tablet (640–1023px).** 6 columns, gap 14px. Spans halve, rounding up.
- **Phone (<640px).** **2 columns**, gap 12px, radius 20px, padding 20px.
  - Big tiles span 2. Trust tiles pair 1+1 as a Tripsy-style 2×2 stat grid.
  - The overlap strip becomes a horizontally scrolling chip row inside its tile (`overflow-x: auto`, `scroll-snap`).
  - The glass panel on an art tile stacks below a 4:3 art window inside the same tile, never as text over busy art.

### Section-by-section tile map (desktop columns × rows)

| Cluster | Tile | Span | Surface | Content / mini-demo | Art (Task B) | Ref |
|---|---|---|---|---|---|---|
| 1 Hero | T1 Hero copy | c1–7, r1–2 | matte `#131316` | eyebrow pill, H1, sub, lime CTA plus secondary, note | none | A1 |
| | T2 Match meter | c8–12, r1–2 | art plus **glass** panel | wide "3 of 4" numeral, two initials discs on diagonal corners, 3 stat circles (agrees 2 / differs 1 / not shared 1), "How we compare" link to T7, "Example only" label | `bn-hero` | A2 |
| | T3 Overlap strip | c1–12, r3 (≈140px) | art plus **glass chips** | clue chips (Close to you, Age as shown, Star sign, Usually listens) that light up in sequence, with agree / differ / not-shared rims | `bn-overlap` | A5, A6 |
| 2 How it works | heading | above the board, on the ground | none | "How it works" | none | A1 |
| | T4 Step 1 | c1–5 | matte, two-tier | square photo window (top tier), then STEP 1, title, body; lower tier holds a mini clue field typing "Lisbon" | `bn-clues` | A5 |
| | T5 Step 2 | c6–9 | matte, hairline | 3 demo rows with a right "STATUS" column that toggles Agrees / Differs (value hidden) / Not shared | none | A4 |
| | T6 Step 3 | c10–12 (tall) | art top 55% plus matte foot | request pill that flips "Request sent" to "Accepted · contact shared" (reduced motion: static accepted state) | `bn-connect` | A1 |
| 3 Example plus trust | T7 Receipt | c1–7, r1–2 | art plus **glass** receipt rising from the bottom edge | the 4 existing receipt rows with status chips, caption, "Example only" label | `bn-receipt` | A3 |
| | T8–T11 Trust | c8–12 as a 2×2 sub-grid | matte | one item each. T9 uses the wide numeral "60" over "days, then posts expire" (A3 data tile). Others get an outline icon plus a line. | none | A3, A4 |
| 4 Updates | T12 Signup | c2–11 (10 cols) | art plus **glass** form panel (c7–11 inside the tile) | heading, sub, opaque input, consent, Turnstile, submit; success state in the same panel | `bn-signup` | A1 |

- **Art tiles:** 6 of 12 tiles carry art, from 5 different families. No two neighbouring tiles share a family.
- **Glass surfaces:** 3 glass panels (T2, T7, T12) plus the T3 chips. All other tiles are matte.

### Type pairing (real web fonts, mostly already installed)
- **Display:** **Archivo Variable** (already `--font-display`). Use its `wdth` axis:
  - Headings at `wdth` 100, 600 weight, -0.04em, H1 clamp(40px, 5vw, 60px). This is the A1 rule of a display only one step above the section headings.
  - Numerals ("3 of 4", "60") at `wdth` 125, 700 weight, tabular figures. This is the wide-numeral move from A2 and A3.
- **Text:** **Figtree Variable** (already `--font-text`) for body (16/1.6) and pills (14/20, 500).
- **Labels and receipt rows:** add **Geist Mono** (or JetBrains Mono): 12px, 0.08em uppercase, for column labels ("STATUS", "STEP 1") and receipt values (A4 small-caps labels). This is the only new font file.

### Palette
| Role | Hex | Source |
|---|---|---|
| Ground (one, page-wide) | `#0b0b0d` | A4 ground, close to existing `--ink #060606` |
| Matte tile | `#131316` | A4 tile step |
| Tile tier 2 (lower tier) | `#1a1a1f` | A5 tier step (+~6% L) |
| Hairline | `rgba(255,255,255,.08)` ≈ `#26262a` | A4 |
| Text / muted | `#f2f0f1` / `#8e8e96` | A2 near-white / A3 label grey |
| CTA only | `#cdf070` (hover `#dcf596`) | existing token, CTA-only |
| Agrees (chip rim, stat) | ice `#cceefe` / cyan `#8dcde9` | `bn-overlap`, `bn-receipt` |
| Differs | coral `#ea7579` | `bn-receipt` |
| Not shared | `#8e8e96` dashed rim | neutral |
| Tile-local statements | periwinkle `#a09bf7`, violet `#483c92`, candle `#d9aa8e`, sea `#95c1be` | crops (T3, T6/T12, T4, T2) |

Statement colours stay inside the tile whose art they come from, and the palette changes from cluster to cluster as the art does.

### Glass (the liked frosted cards)
- **Where:** only where a panel floats over its own tile's art (T2, T7, T12) and for the T3 chips. Glass must never sit on the plain ground, because there is nothing behind it to frost and it reads as a grey box.
- **Stacking:** the art is a child of the tile (`position:absolute; inset:0; object-fit:cover`), and the glass panel sits in the same stacking context, so `backdrop-filter` samples the art.
- **Starting recipe:**
  - `background: rgba(16,16,20,.46)`
  - `backdrop-filter: blur(20px) saturate(140%)`
  - `border: 1px solid rgba(255,255,255,.14)`
  - `box-shadow: inset 0 1px 0 rgba(255,255,255,.12), 0 4px 24px -6px rgba(0,0,0,.5)` (A1 floating-panel shadow, darkened)
  - Radius 14px.
- **Form inputs stay opaque** (01.1 D-17).
- **Fallbacks:** `prefers-reduced-transparency` switches to `rgba(16,16,20,.88)` with no blur. Mobile caps the blur at 12px.
- **Before building:** run `modern-web-guidance` for backdrop-filter, scroll-snap and reduced-motion patterns.

---

## Task B: art set from `references/` (6 crops, 5 families)

Every source was opened with Read and every box was checked by eye on a contact sheet (`/tmp/bn/crops.jpg`, `/tmp/bn/beanie2.jpg`, local only). Sizes come from PIL. Green and olive shares come from the script's own `green_share` at its D-07 thresholds (GREEN_MAX 1.5%). Alpha minimum is 255 inside every box.

**Rejected while checking:**
- Genre_01 and Podcasts_01 swirls: they carry real platform green (6.4% and 5.7%).
- Beat-P: visually near-identical to Blue, so using both would repeat art.
- All `-G`/`-R`, V3 Green, Red and Red2 sources: banned.

**Against the 01.1 mapping:**
- Echo-P was never used on the home page. Its full TOP band was planned for /remove in the superseded Wave B.
- Pink was used on the home page only as the full BOTTOM band (ticker). Here it is a TOP-band macro. The superseded 404 plan used the full TOP band.
- Blue was step 3 as a full-width stack. Here it is a right-third stack.
- Bass-P was the hero as a full stack. Here it is a bottom-right macro for signup.
- MinsListened_00 is a different file from 01.1's MinsListened_04.
- The Beanie source is the 16×9 file, a different composition from 01.1's 9×16 ticker box.

Proposed entries, in `scripts/art-crops.py` format (do not merge until the phase plan says so):

```python
# Bento board tiles (03-bento.md). Tile-sized widths; art sits inside tiles, not behind sections.
'bn-hero': _e('4.Echo-P_', ((960, 0, 1920, 330), (960, 680, 1920, 1080)), kind='stack',
              widths=(480, 960)),                      # T2 match-meter tile, 960x610 out
'bn-clues': _e('2026_Wrapped_Static_Logo_Beanie_Tease_Global_Clean_16x9_', (40, 40, 1240, 1240),
               folder='miscimages', size=(3840, 2160), widths=(400, 800), exclude=()),
               # T4 step 1 photo window. Row exclusion can't express this source: the beanie mark sits at
               # x 1312-2416 / y 656-1856 and hands at x >= 1728, so safety is the x <= 1240 edge. Check the sheet.
'bn-connect': _e('Blue_2026Wrapped_', ((1200, 0, 1920, 330), (1200, 680, 1920, 1080)), kind='stack',
                 widths=(360, 720)),                   # T6 step 3 tall tile, 720x610 out
'bn-receipt': _e('26W_MinsListened_00_Intro_', (160, 1170, 776, 1678), folder='listener_experience',
                 size=(777, 1680), widths=(400, 616), exclude=((0, 150), (480, 1100))),
                 # T7 receipt backing. Text sits at y 740-930, icons at y < 150; the Next control is x 20-140 /
                 # y 1490-1660, kept out by x >= 160. Bottom row 1678 stays clear of the rounded corner.
'bn-overlap': _e('Pink_2026Wrapped_', (480, 0, 1440, 330), widths=(480, 960)),  # T3 wide chip strip
'bn-signup': _e('3.Bass-P_', (1100, 680, 1920, 1080), widths=(400, 820)),       # T12 signup tile
```

| Name | Family | Source (real size) | Box(es) → out size | Green / olive | Dominant colours (quantised) | Tile | By-eye check |
|---|---|---|---|---|---|---|---|
| `bn-hero` | -P plate | `other/4.Echo-P_0f60a81358.jpg` (1920×1080) | stack (960,0,1920,330)+(960,680,1920,1080) → 960×610 | 0% / 13.9% top, 10.2% bottom | `#1b1b1b` `#cff0f0` `#b0d5bf` `#95c1be` `#423682` `#607b4a` | T2 meter | dark top-left, sea-ice wave, violet underside; no lockup (rows avoid 340–660) |
| `bn-clues` | Beanie photo | `miscimages/…Beanie…Clean_16x9_ccce55500f.png` (3840×2160) | (40,40,1240,1240) → 1200×1200 | 0% / 0% | `#140c0b` `#251410` `#513226` `#a27562` `#d9aa8e` | T4 step 1 | candelabra and candles, plate rim at top right; no beanie, hands, text or faces |
| `bn-connect` | Blue plate | `other/Blue_2026Wrapped_62c0aa10c8.jpg` (1920×1080) | stack (1200,0,1920,330)+(1200,680,1920,1080) → 720×610 | 0% / 3.0% top, 6.4% bottom | `#1b1b1b` `#342f5e` `#45388b` `#87b9e6` `#5042a5` `#b3dbdf` | T6 step 3 | near-black top (good for the pill), periwinkle-violet sweep; no lockup |
| `bn-receipt` | listener swirl | `listener_experience/26W_MinsListened_00_Intro_0f6c5cd4be.png` (777×1680) | (160,1170,776,1678) → 616×508 | 0% / 5.6% | `#7eb9e9` `#c8eefe` `#9cdeea` `#ea7579` `#be81a4` `#615f57` | T7 receipt | coral, cyan and periwinkle swirl, pure field; no text, UI or "Next" control |
| `bn-overlap` | Pink plate | `other/Pink_2026Wrapped_f925c8c292.jpg` (1920×1080) | (480,0,1440,330) → 960×330 | 0% / 9.3% | `#db7c7d` `#cceefe` `#a09bf7` `#8dcde9` `#565e2c` | T3 strip | coral and cyan arcs on a dark olive corner; no lockup |
| `bn-signup` | -P plate | `other/3.Bass-P_0c8acc54d4.jpg` (1920×1080) | (1100,680,1920,1080) → 820×400 | 0% / 10.7% | `#292741` `#483c92` `#80b0c5` `#8dbedd` `#6f9a85` | T12 signup | sky-blue ring fading to dark indigo on the right, so the form sits on the dark side; no lockup |

**Families used:** -P plates (Echo-P and Bass-P, in non-adjacent clusters 1 and 4), Blue, Pink, listener swirl and the Beanie photo. That is 5 families across 6 tiles.

**Notes:**
- **Resolution:**
  - `bn-receipt` tops out at 616 px source and T7 renders about 700 css px wide. That is acceptable because the art sits under the T7 glass panel's blur.
  - `bn-overlap` at 960 px source stretched across a 1216 px strip is slightly soft at 2× DPR. Fine as a chip backdrop. If it looks soft, narrow T3 to c1–9.
  - The script doesn't assert width ≤ source width. Keep the widths above, which never upscale except where noted.
- **Olive:** olive in `bn-hero` and `bn-overlap` (≈10–16% by the script's olive band) is the -P plates' own olive, not platform green. It passes the existing gate, but tint those two tiles' inner glass slightly cool if the owner reads them as green.
- **Budgets:** the home-backdrop budget constants (`HOME`, `BUDGET_HOME`) name `bd-*` entries. A `bn-*` set needs its own tuple and budget. The tiles are small, so expect roughly 30–60 KB each at the top width.

## Open risks
- Equal-height tiles in a row will read as stripes again. Keep the spans uneven (7/5, 5/4/3, 7/5, 10) and vary the gaps between clusters.
- The A2 meter pattern invites a percentage. Hold the clue-count rule (PRODUCT principle 2).
- The T3 chips and T5 rows animate. Both need a static `prefers-reduced-motion` state and `aria-hidden` on the decorative motion, with the real text kept in the DOM.
