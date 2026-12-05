# 01 — Dark editorial (direction research)

Date: 2026-12-05. Method: refero-design (styles first, then screens). Reference lock = `references/` for art.
Refero work: 5 style searches, 2 full styles read (Hebbia, MasterClass), 7 screen searches, 4 screens read in full, 1 site search.
Exclusions checked: no ID, site or brand from `00-excluded-references.md` or `01.1-DESIGN-RESEARCH.md`. That rules out Format, Josephmark, The Verge, Flask.do, Skiff, SSENSE, Medium, Mercury, Resend, HTTPie, Luma (both), Partiful, Frame.io, Bento and others. Skiff's annotated privacy policy was the obvious privacy pick, and it is excluded.

---

## Task A: Refero references (6)

| # | Reference | Type | Maps to |
|---|---|---|---|
| R1 | Hebbia, "boardroom after dark" | style (full doc read) | whole-page foundation, steps, footer |
| R2 | MasterClass, "ambition on screen" | style (full doc read) | hero type, receipt overlap, the only glass |
| R3 | Esquire Classic, issue page | screen | hero as cover plus contents |
| R4 | TIDAL Magazine, music interview feature | screen | step copy rhythm, plate captions |
| R5 | V–A–C Foundation, "a wired cultural index" | style (preview level) | trust marginalia, hairline connectors |
| R6 | LinkedIn, Privacy Policy | screen | trust panel as an annotated explainer |

### R1. Hebbia: dark editorial foundation (PRIMARY)
- ID `bd6572f4-1e1b-44d1-ad81-7f91581626c1` · https://hebbia.com
- Preview: https://images.refero.design/videos/hebbia.com/c1447176-6ded-4872-93e4-9c6399b24023/keyframes/0.jpg
- **Why it leads:** the full style states the rule the owner asked for: *"Unbroken warm black from one chapter to the next; grids and images articulate divisions without alternating stripes. Let typography and imagery make the chapter boundaries."* Colour lives only inside framed images.
- **Take:**
  - Canvas warm black `#0e0b0b`, stage `#000`, porcelain text `#f4f1eb`, silver caption `#9f9d9d`, rules `rgba(255,255,255,.14)` at 0.5px, graphite `#2d2828`.
  - Type: a light, high-contrast display serif (Edict Display, substitute **Bodoni Moda**) for chapter leads at about 45px/1.1 and figures at about 65px/1, plus a compact grotesk for notation at 12px uppercase.
  - **"Image over figure" recipe:** three equal near-landscape plates (430×307) with an 8px seam. A big serif numeral sits *outside* the image, left-aligned to the plate edge, with a 12px uppercase caption under it.
  - **"Three-media proof strip":** each plate in a row uses a different visual register (human scene, product output, abstract signal).
  - Buttons are nearly square: 4px radius, 10×12 padding, about 35px tall. No pills.
  - Chapter air of about 121px. Container 12 columns, 20px gutter, 68px side padding.
- **Maps to:** page ground, the steps section (image over figure, with three art families as three registers), the footer.

### R2. MasterClass: condensed poster type and confined glass
- ID `da1ce87b-ea35-4365-bd45-42304f84907b` · https://masterclass.com
- Preview: https://images.refero.design/videos/masterclass.com/659d6a00-e708-4a48-8a57-66ae42ffff6f/keyframes/0.jpg (verified by a second search)
- **Take:**
  - Condensed poster headline for the opening only: 80px/0.85 uppercase (Sohne Schmal, substitute **Barlow Condensed**). Ordinary leads use a different voice. Here they are the serif from R1, not a second display face.
  - **Featured quote card overlapping a portrait:** a 612×330 slate panel `#272c33` with 48/96 padding, sitting in front of a 336×448 photo. This is the receipt layout.
  - **Purchase glass, the one translucent surface:** `background: linear-gradient(rgba(135,135,135,.2), rgba(0,0,0,.2)); border: 1px solid #303136; border-radius: 16px; backdrop-filter: blur(27px)`. The style says to keep the translucent material confined to the purchase box. That is the rule for keeping the liked glass (see the composite).
  - Inputs: `#191c21` fill, 1px `#272c33` inset, 4px radius, 48px tall.
  - Don'ts worth keeping: no pill conversion buttons, no colour across full-width sections, local dark fades instead of dimming whole images.
- **Maps to:** hero headline scale, receipt (overlap composition), signup (glass card).

### R3. Esquire Classic, issue page: the cover plus contents
- Screen `85dba957-9b53-44f3-9df7-7bed6ceea087` · https://classic.esquire.com/issue/20220701
- Preview: https://images.refero.design/screenshots/esquire.com/desktop/85dba957-9b53-44f3-9df7-7bed6ceea087_preview.jpg
- **Take:**
  - Layout: a large framed cover (white mat around a photo) in the left column, and a numbered list of features in the right column with titles and bylines.
  - Two blunt rectangular CTAs below: a solid primary and a muted secondary.
  - Thin rules separate the list entries. Accent `#d6453e` on CTA only.
- **Maps to:** the hero becomes an "issue cover". The framed `ed-cover` plate sits beside a contents list (`01 How it works`, `02 What a match looks like`, `03 Built to be private`, `04 More tools`) that doubles as in-page anchors. This is the memorable move: the home page reads as one issue of a magazine, not a stack of bands.

### R4. TIDAL Magazine, music interview feature
- Screen `b163fd6a-9636-4b9e-a30d-4835906ecb58` · https://tidal.com/magazine/article/tidal-rising-moritz-jahn/4-81797
- Preview: https://images.refero.design/screenshots/tidal.com/desktop/d7070ae2-159e-424d-86fe-599e2f28fe11_preview.jpg
- **Take:**
  - Music-press Q&A rhythm: the **bold question**, then the answer in regular weight.
  - Full-width artist photos framed with tiny light-grey captions under them.
  - Monochrome page with one accent kept for the trial CTA. Palette sampled from the screen: `#0b1011`, `#a97e72`, `#654c42`, a warm rust that sits close to our toile and candle crops.
- **Maps to:** step copy is set as Q and A ("Post your clues", then the body), and every plate gets a credit-style caption ("Plate II. Thermal print, detail"). The captions are what make the crops read as editorial photographs rather than decoration.

### R5. V–A–C Foundation: annotated index (preview level only)
- ID `f8a0de9f-438a-442f-b7d4-5e48e977be96` · https://v-a-c.org
- Preview: https://images.refero.design/videos/v-a-c.org/258a363e-327b-448b-a9b0-bd00ae44b4e5/keyframes/0.jpg
- **Take (from the search summary; full doc not opened):** *"thin rules connect type, navigation and content as though the whole site were an annotated index."* Regular grotesk, colour only in pictures, conspicuous space between entries.
- **Maps to:** trust marginalia. Each privacy clause has a hairline running out to a margin note in the right column (`→ what this means for you`). The section reads like a marked-up page, not a card grid.
- Caveat: it is a white site. Borrow the connector-rule device only, not the palette.

### R6. LinkedIn Privacy Policy: callouts beside clauses
- Screen `a017b4cd-f1a0-4256-b8b7-1d74e40850f0` · https://www.linkedin.com/legal/privacy-policy
- Preview: https://images.refero.design/screenshots/linkedin.com/desktop/ca2adca9-a92d-401d-b5a8-872f41c8ff44_preview.jpg
- **Take:** numbered sections (`1. Data We Collect`), with **plain-language callout boxes** set apart from the formal text (light-blue `#e9f3fb` box plus a lightbulb icon). Narrow reading column, wide margins.
- **Maps to:** the trust panel becomes a four-clause "policy" in big serif. The plain-English gloss sits in the margin as an annotation, not in a tinted box. On our dark ground, the callout becomes a wax-coloured note plus a hairline (from R5) instead of a pale box.
- Note: Refero has very little dark, annotated privacy material. Every dark privacy page I found is on an excluded brand (Skiff, Flask, Resend, HTTPie, Luma). R6 supplies the *structure*, and R5 supplies the *device*.

---

## Composite: "The Issue"

**Reference lock**
- Primary: **R1 Hebbia**, for the continuous warm-black ground, serif chapters, image-over-figure plates, square controls and restraint.
- Preserve: (1) one unbroken `#0e0b0b` ground, so no section has its own background; (2) colour only inside framed plates; (3) light high-contrast serif for leads and figures; (4) 0.5px hairlines instead of filled cards; (5) 4px-radius square controls.
- Borrow only: R2's opening-only condensed headline and its confined glass box; R3's cover-plus-contents hero.
- Role rules: the condensed face is for the hero h1 and section numerals only. Flame `#e89c73` is CTA fill and focus ring only. Wax `#fcdcd6` is marginalia only. Glass appears on exactly two surfaces (receipt print, signup card).
- Reject: alternating section tints, full-bleed art bands, pill buttons, glass on every card, italic or colour word-swaps in headlines, cream or ivory canvases.

### Page structure (section by section)

| Section | Composition | Art | Alignment / scale |
|---|---|---|---|
| Header | Sticky 64px rail. Name left; one chalk 4px button "Find your Audio Twin" right. 0.5px bottom rule, transparent ground. | none | full width, small |
| **Hero, "the cover"** | 12 columns. Columns 1–7: kicker `NO. 01 · AUDIO TWIN FINDER` (Barlow Condensed 14px, tracked) above a condensed uppercase h1 "Look for your Audio Twin" (clamp 64–132px/0.86). Under it, the sub in Hanken 18px at 520px max width, then CTA plus text link, then the note. Columns 8–12: `ed-cover` in a **4:5 frame**: 1px porcelain line, 10px ink mat, a second hairline, then the photo. Credit caption below ("Plate I. Candlelight, detail"). Under the h1, a **contents list** of four numbered anchors with 0.5px rules between them (R3). | ed-cover | asymmetric left-heavy; monumental type, medium image |
| **Steps, "three plates"** | Left-aligned chapter lead in Bodoni Moda 46px "How it works". Below it, three equal 4:3 plates with 8px seams (R1). Under each plate: Barlow Condensed numeral `01` at 72px outside the image, a 12px uppercase credit, a bold Q-style title (R4) and a 15px answer. | ed-step-toile, ed-step-bloom, ed-step-swirl (three families as three registers) | 3-up grid; small images, big numerals |
| **Receipt, "the feature"** | Centered. A big Bodoni pull quote (45px) built from the caption: "We show a clue's value only when it agrees with yours." Under it the R2 overlap: `ed-quote` portrait plate (3:4-ish, 380px) on the left, with the **glass receipt print** overlapping its right edge by about 96px, forming one unit about 980px wide. Label "Example only. Not a real person." as a 12px credit. | ed-quote | centered break-out; the widest moment |
| **Trust, "annotated policy"** | Two columns: an 8-column main text area plus a 4-column margin. Heading "Built to be private" sits *in the margin column* at the top in 12px uppercase. Main column: four clauses numbered `§1–§4` in Bodoni Moda 30px/1.25, 0.5px rule between them. Margin: one wax note per clause (Hanken 13px), joined to its clause by a hairline that runs across the gutter (R5, R6). **No art, no cards.** | none (on purpose: the quiet section) | left-heavy text; mid scale |
| **Signup, "back page"** | Content-width framed plate `ed-close-ink` (2.7:1, same double-hairline frame as the cover, which bookends the issue). The **glass signup card** (480px) overlaps the lower edge of the plate by 40%, centered. Heading "More tools are coming" in Bodoni Moda 46px above the plate. | ed-close-ink | centered; wide image, small card |
| Footer | Plain directory on ink. The non-affiliation line comes first. 0.5px top rule. Imprint in 12px. | none | small |

**How sections vary without bands.** Each section changes *alignment* (left-heavy, 3-up, centered break-out, text plus margin, centered), *frame size* (4:5 cover, three small 4:3 plates, 3:4 portrait, none, wide 2.7:1) and *type scale* (132px condensed, 72px numerals, 45px quote, 30px clauses, 46px lead). The ground never changes colour. The only edges on the page are frame hairlines, so there is no stripe to see. The cover and back-page plates share a frame treatment, which closes the "issue".

### Type pairing (web fonts)
- **Bodoni Moda** (Google Fonts, variable `opsz` 6–96, weights 400–900 plus italic). Chapter leads at 46px/1.1 weight 400 `opsz` 96, the pull quote at 45px, clauses at 30px. Stands in for Hebbia's Edict Display (R1's named substitute). Use italic only inside the pull quote's attribution, never as a word swap.
- **Barlow Condensed** (Google Fonts, 500/600). Hero h1 uppercase at 0.86 line height, section numerals and kickers. Stands in for MasterClass's Sohne Schmal (R2's named substitute). Limit it to the h1, numerals and kickers.
- **Hanken Grotesk** (Google Fonts, 400/500/600). Body, UI, captions and marginalia. A neutral, compact grotesk in Selecta's role. Captions are 12px uppercase with +0.04em tracking.
- I avoided Instrument Serif, PS Times and Neue Haas, because the excluded direction-3 scan used them.

### Palette

| Token | Hex | Role | Source |
|---|---|---|---|
| `--ink` | `#0e0b0b` | the only page ground | R1 |
| `--stage` | `#000000` | inside plate mats only | R1 |
| `--graphite` | `#2d2828` | input and receipt-row fills | R1 |
| `--rule` | `rgba(255,255,255,.14)` (about `#302d2d`) | 0.5px hairlines, frames | R1 |
| `--porcelain` | `#f4f1eb` | text, frame lines | R1 |
| `--silver` | `#9f9d9d` | captions, credits, secondary text | R1 |
| `--flame` | `#e89c73` | **CTA fill (ink text) and focus ring only**; contrast on ink is about 8.9:1 | sampled from ed-quote candle |
| `--wax` | `#fcdcd6` | **marginalia notes and connector rules only** | sampled from ed-quote candle |
| `--oxblood` | `#79412e` | duotone mid-tone for ed-step-swirl; receipt "differs" glyph | sampled from ed-step-toile |
| `--mist` | `#7eafcd` | glass tint on the signup card (from the plate below) | sampled from ed-close-ink |
| `--violet` | `#5d60b2` | none in UI; it lives only in ed-close-ink and ed-step-bloom | sampled from Echo-P |

Palette breadth comes from the plates. The page is warm (candle, toile and oxblood) at the top, cool (bloom mint and apricot, then the violet-mist ink plate) towards the end. Each plate keeps its own palette, so the variety is inside frames rather than in section backgrounds. No platform green anywhere. Receipt statuses use glyphs plus text (agrees `●` porcelain, differs `◐` oxblood, missing `○` silver dashed), not colour alone.

### Can the liked glass survive here? Yes, on two surfaces only
Hebbia has no glass. MasterClass keeps one translucent "purchase glass" box confined to the conversion moment. Following that rule:
1. **Receipt print:** frosted panel (R2 recipe, blur about 24px, 16px radius, 1px `#303136` rim) overlapping the `ed-quote` candle plate. The blur picks up candle light, so the glass has something to frost. It must sit over the plate, not over flat ink, where frost reads as plain grey.
2. **Signup card:** the same material over the lower edge of `ed-close-ink`, where it picks up the violet-mist light.
Everything else (steps, trust, header) is hairline and type. Spreading glass further would bring back the card-on-band look the owner rejected, and would dilute the two moments where it reads best.

### Decision ledger

| Decision | Source | Role kept |
|---|---|---|
| One `#0e0b0b` ground, no section fills | R1 surfaces ("without alternating stripes") | canvas only |
| Hero = framed cover plus contents list | R3 | cover is the only hero image |
| Condensed uppercase h1 | R2 display recipe | opening only |
| Plates with numerals outside the image | R1 "Image over figure" | 3 equal plates, 8px seam |
| Three art families as three registers | R1 "Three-media proof strip" | one family per step |
| Q-style step titles, credit captions | R4 | captions on every plate |
| Receipt overlapping portrait plate | R2 featured quote card | the widest moment |
| Big serif pull quote | R1 portrait-quote recipe | one per page |
| Clauses plus margin notes plus connector rules | R6 structure, R5 device | trust only |
| Glass on receipt and signup only | R2 purchase glass | confined |
| Square 4px CTA, flame fill | R1 button shape; colour sampled from art | CTA and focus only |

---

## Task B: art set, framed "cover" crops

Families: **Beanie Clean photo** (3 crops), **thermal grain P plates** (2 crops: Beat-P, Echo-P), **listener swirl** (1 crop, duotoned). None of these reuses a 01.1 source except the Beanie family, which 01.1 never used for crops. I avoided Bass-P, Reverb-P, Audiobooks_01, MinsListened_04, Blue, Pink and all -G/-R plates.

Every source was opened with Read on a coordinate grid, and every final box was cropped to `/tmp/ed/f_*.jpg` and checked by eye: no logo, wordmark, UI, text or face. Sizes come from PIL. Green and olive shares were measured with `art-crops.py`'s own `green_share()`.

**Beanie warning.** In every Beanie "Clean" file, the beanie *is* the platform mark (a knitted logo). On the 16×9 master (3840×2160) the mark spans **x 1311–2414, y 658–1810**. A blurred hand covers x 1755–2743, y 1426–2160, and a hand holding a glass covers x 2450–3180, y 0–710. All three Beanie boxes below clear these by x or y. The script's `exclude` is row-only, so it cannot fully express this. See the notes on each entry.

**Script compatibility.** `source()` only globs `.jpg` and `.png`, so listener GIFs can't be used without a script change. I used a PNG. `widths` never exceed the box width (the script's no-upscale rule).

### Proposed `CROPS` entries

```python
# Dark editorial (01.2 option 1). Framed "cover" plates, shown inside hairline frames, not as backdrops.
BEANIE = '2026_Wrapped_Static_Logo_Beanie_Tease_Global_Clean_16x9_'  # beanie = mark at x1311-2414 y658-1810
'ed-cover': _e(BEANIE, (0, 0, 1200, 1500), folder='miscimages', size=(3840, 2160), widths=(600, 1200),
               exclude=()),  # rows overlap the mark; clear by x (box ends x1200, mark starts x1311). Row-only exclude can't express it.
'ed-step-toile': _e(BEANIE, (950, 0, 1590, 480), folder='miscimages', size=(3840, 2160), widths=(400, 640),
                    exclude=((640, 2160),)),  # mark and hand rows start at 658
'ed-step-bloom': _e('2.Beat-P_', (380, 0, 820, 330), widths=(440,)),  # default exclude = lockup 340-660
'ed-step-swirl': _e('26W_Podcasts_01_Intro_', (1, 1290, 575, 1720), folder='listener_experience',
                    size=(913, 1974), widths=(400, 574), exclude=((0, 1100), (1725, 1974))),
                    # NEEDS duotone before the green assert (see below)
'ed-quote': _e(BEANIE, (3080, 640, 3840, 1260), folder='miscimages', size=(3840, 2160), widths=(400, 760),
               exclude=()),  # rows overlap the mark; clear by x (box starts x3080, mark ends x2414, glass hand ends x3180 at y<=710: see note)
'ed-close-ink': _e('4.Echo-P_', (0, 0, 900, 330), widths=(450, 900)),  # default exclude = lockup 340-660
```

| Name | Source (folder / file prefix) | Kind | Box | Source size | Out size | Widths | Exclude | Green / olive | Use | Treatment |
|---|---|---|---|---|---|---|---|---|---|---|
| `ed-cover` | miscimages / `…Beanie_Tease_Global_Clean_16x9_` | single | (0, 0, 1200, 1500) | 3840×2160 | 1200×1500 (4:5) | 600, 1200 | none (clear by x) | 0% / 0% | Hero cover plate: candelabra, four lit candles, pewter, toile rim top right | none; double hairline frame, 10px `#000` mat. LCP candidate: `fetchpriority=high` |
| `ed-step-toile` | miscimages / same | single | (950, 0, 1590, 480) | 3840×2160 | 640×480 (4:3) | 400, 640 | rows 640–2160 | 0% / 0% | Step 01 plate: candle against a red toile plate (human register) | none |
| `ed-step-bloom` | other / `2.Beat-P_` | single | (380, 0, 820, 330) | 1920×1080 | 440×330 (4:3) | 440 | lockup 340–660 | 0% / 7.4% | Step 02 plate: apricot thermal bloom on mint (signal register) | none. **No `saturate()`**: the top-left olive arc would push towards yellow-green (01.1 R3). Shows a little soft at 2× DPR, which the grain hides. |
| `ed-step-swirl` | listener_experience / `26W_Podcasts_01_Intro_` | single | (1, 1290, 575, 1720) | 913×1974 | 574×430 (4:3) | 400, 574 | rows 0–1100 (UI, headline), 1725–1974 ("Next", arrow) | **raw 7.5%** / 4.9% → **duotone 0% / 0%** | Step 03 plate: liquid swirl lobes (abstract register) | **Duotone required:** grayscale → `#140c0b` / `#79412e` / `#fcdcd6` (ink, oxblood, wax). Checked: `/tmp/ed/f_swirl_duo.jpg`. |
| `ed-quote` | miscimages / same | single | (3080, 640, 3840, 1260) | 3840×2160 | 760×620 | 400, 760 | none (clear by x) | 0% / 0% | Receipt portrait plate: two pillar candles, one lit, on black cloth | none; the glass receipt overlaps its right edge |
| `ed-close-ink` | other / `4.Echo-P_` | single | (0, 0, 900, 330) | 1920×1080 | 900×330 (2.7:1) | 450, 900 | lockup 340–660 | 0% / 0.01% | Signup back-page plate: near-black with a violet-to-mist flare on the right | none; the glass card frosts the flare |

Notes:
- **ed-quote and the glass hand:** the hand's stem and glass reach x ≤ 2880 and the fingers x ≤ 3180, but only down to y ≈ 710. The box starts at x 3080, y 640, so the top-left corner (x 3080–3180, y 640–710) is the closest point. I looked at the crop: only dark cloth and a candle top are there, with no hand. To add margin, move the box to `(3200, 720, 3840, 1260)` (640×540). It loses a little of the second candle.
- **Duotone is a script change.** `art-crops.py` has no tone step, and `crop()` asserts `green_share ≤ 1.5%` on the raw crop, so `ed-step-swirl` fails as is. The smallest change is an optional `tone` field applied in `crop()` before `green_share`: `ImageOps.colorize(ImageOps.grayscale(out), black=..., mid=..., white=...)`. A CSS-only duotone would still ship the green pixels in the file. If no script change is wanted, drop `ed-step-swirl` and use `ed-step-candles` = Beanie `(0, 0, 640, 480)` as Step 03 (that leaves two families, failing the 3-family rule), or Beat-P `(1480, 0, 1920, 330)` (dark violet; two families again). The duotone is the only clean way to keep a listener crop: every listener swirl I measured carries the green band (Genre_01 top 6.6%, Podcasts_01 7.5%).
- Output names are neutral (`ed-*`), so `check-brand.sh` is unaffected. The source prefix contains "Logo", but that is a filename only. The crops avoid the mark.
- Budgets: the five non-hero crops are small (≤ 900 wide). `ed-cover` at 1200w is the LCP image, so check it against `BUDGET_LCP` (200 KB). Add `ed-*` to a new home tuple if this direction is chosen.

## Not checked / risks
- V–A–C (R5) is preview level. I didn't open its full style. The connector-rule idea comes from its summary, and its palette is white.
- I didn't render a mock. Glass over `ed-quote` and `ed-close-ink` should be checked with `impeccable shot` for frost legibility (the brightest-pixel method from 01.1).
- Licensing: same accepted pre-launch risk as all `references/` art.
