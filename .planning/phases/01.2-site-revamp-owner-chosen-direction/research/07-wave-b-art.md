# 07 · Wave B art plan (`ev3-*`, 7 crops, 7 source files)

Plan 01.2-10. All seven crops were cut through `scripts/art-crops.py` (every assert: exclude rows, avoid rects, opaque corners, source size, green at most 1.5%, sanitised provenance sidecar, at most 60 KB per file). Nothing was cut by hand. Contact sheets live in the gitignored `.impeccable/review/v3/b/`.

## Owner decision (Task 1, checkpoint, 2026-12-05)

Question: how should /remove, /privacy, /terms and 404 each get at least three art families when `references/` holds only five distinct photographic scenes?

Recommended default offered: **option A, "Photos + swirls"** (researched candidates; scenes may repeat across pages, never twice on one page; gradient plates where no photo exists). Options B (photo-only) and C (fewer new crops) were also offered.

**The owner chose option A on 2026-12-05.** Wording shown and approved:

- Each page gets new crops from different parts of the photos.
- A scene may show up on two pages, but never twice on one page.
- Terms and 404 also get a swirl-gradient plate "from the cards you liked", since there is no usable photo for them.
- Every page looks different.

**Adaptation bound by the orchestrator (what the owner was told):** the two gradient plates (`ev3-terms-a`, `ev3-404-b`) come from the iridescent swirl art of the story cards the owner loves, with the same source pool and rules as the home `sw-*` crops from quick 261205-q4k. They do not use the olive-heavy `3.Bass-G_` or `V3_Advertisers_Purple_` candidates of the RESEARCH table. Colourways and regions differ from home, so no `sw-*` source region repeats; the green gate's own definition (`GREEN_MAX`, hue 125-160) decides, and low olive is preferred.

## Gradient plates (swirl, from the liked cards)

Home `sw-*` source regions that are NOT reused: `26W_MinsListened_01` rows 1300-1672, `26W_Audiobooks_01` rows 170-740, `Blue_2026Wrapped_` x 480-1120, `1.Reverb-P_` x 0-640, `4.Echo-P_` x 1200-1840 and 1300-1630, `3.Bass-P_` bottom band, `Pink_2026Wrapped_` bottom band and x 900-1340.

Candidates eye-checked (green is 0.0000% on all unless noted): `26W_MinsListened_00` top (coral and white-blue blob, olive 6.1%, same art as `_05`), `26W_MinsListened_05` top (olive 4.5%, **chosen**), `26W_Genre_01` top (green 7.5%, **rejected by the gate**), `26W_Genre_03` top (olive 15.1% and a title line, rejected), `26W_Audiobooks_03` bottom (olive 17-24%, rejected), `Beat-P` top-left band (olive 7.4%), `2.Beat-P_` x 520-850 (olive 6.1%, **chosen**), `Bass-P` top (olive 4.5-8.1%, same source as the home pearl band, passed over), `Echo-P` left and `Blue` right (dark, near the home crops). A square from `_05` rows 160-660 was rejected: the orange "W" of the card title shows at the bottom edge.

## Crops

| name | source (folder, prefix) | provenance id | box | avoid / exclude | widths | look |
|---|---|---|---|---|---|---|
| `ev3-remove` | miscimages, Grillz Clean 4x5 | miscimages-369a242f | (0, 1000, 870, 2160) of 2160x2700 | avoid (880,1040,1360,1700) logo disc | 480, 640 | photo: blue gems with flare |
| `ev3-privacy` | miscimages, Beanie Clean 9x16 | miscimages-f6128df0 | (100, 440, 1340, 853) of 2160x3840 | avoid (450,1500,1600,2700), (1550,640,2160,1500) beanie mark, hand | 640, 960 | photo: toile plate, warm, quiet |
| `ev3-terms-a` | listener_experience, `26W_MinsListened_05` | listener_experience-270799b9 | (0, 170, 776, 430) of 777x1680 | exclude rows 0-150 (icons), 700-1680 (number text) | 480, 776 | swirl: coral and white-blue blob on near-black, magenta cast |
| `ev3-terms-b` | miscimages, Beanie Clean 1x1 | miscimages-45500743 | (0, 1180, 500, 1680) of 2160x2160 | avoid (504,684,1584,1800) beanie mark | 400, 500 | photo: amber candlestick glow |
| `ev3-404-a` | miscimages, melon nashville still | miscimages-497b2e23 | (0, 0, 225, 300) of 1056x1120 | avoid (250,270,690,430) hand | 225 | photo: apples over oranges, saturated |
| `ev3-404-b` | other, `2.Beat-P_` | other-10de2df8 | (520, 0, 850, 330) of 1920x1080 | exclude rows 340-660 (lockup band, TOP rows only) | 330 | swirl: orange blob in a mint ring, violet edge |
| `ev3-404-c` | miscimages, Grillz Clean 1x1 | miscimages-531d0672 | (0, 1180, 700, 1900) of 2160x2160 | avoid (810,720,1390,1390), (0,1900,2160,2160) logo disc, skin | 480, 640 | photo: saturated gems, same scene as `/remove` on a different page |

Prefixes are written hash-extended in the script only where two files match (none needed here: the 1x1 Clean Beanie and Grillz files are unique).

## Measurements

| name | family (`data-art-family`) | `--spill` (sampled, hue outside 125-160) | tier | green | olive | largest AVIF (B) | largest WebP (B) |
|---|---|---|---|---|---|---|---|
| `ev3-remove` | `gems` | #83a8c9 (hue 208) | B | 0.0000% | 0.0000% | 45,254 | 55,914 |
| `ev3-privacy` | `toile` | #6b523e (hue 27) | A (header plate) | 0.0000% | 0.0000% | 15,485 | 19,742 |
| `ev3-terms-a` | `plate-coral` | #c38bb2 (hue 318) | A (header plate) | 0.0000% | 4.5361% | 4,654 | 8,664 |
| `ev3-terms-b` | `candlestick` | #7b4f38 (hue 21) | B | 0.0000% | 0.0000% | 9,736 | 13,708 |
| `ev3-404-a` | `fruit` | #db8b36 (hue 31) | B | 0.0000% | 0.0000% | 2,905 | 4,588 |
| `ev3-404-b` | `blob` | #eac774 (hue 42) | B | 0.0000% | 6.0827% | 6,258 | 7,742 |
| `ev3-404-c` | `gems` | #6f82a9 (hue 220) | B | 0.0000% | 0.0000% | 28,133 | 36,498 |

Every file is at most 60,000 B (largest: `ev3-remove-640.webp` 55,914). The two gradient plates carry 4.5% and 6.1% olive, in line with the home swirl crops; no new crop touches the green gate.

## Per route (reused `ev-` crops included; largest-width AVIF bytes; budget 150,000)

| route | slot: crop (family) | sum (B) | gradient-look plates |
|---|---|---|---|
| `/remove` | header `ev-spare` (melon, 19,826); left `ev3-remove` (`gems`, 45,254); right `ev-tile-d` (swirl, 5,144) | **70,224** | 1 (`ev-tile-d`) |
| `/privacy` | header `ev3-privacy` (`toile`, 15,485); left `ev-step3` (plate-pink, 1,355); right `ev-tile-e` (plate-echo, 5,546) | **22,386** | 2 (left, right: they sit either side of the panel, not adjacent to each other) |
| `/terms` | header `ev3-terms-a` (`plate-coral`, 4,654); left `ev-tile-a` (plate-creators, 4,683); right `ev3-terms-b` (`candlestick`, 9,736) | **19,073** | 2 (header and left margin) |
| `/404` | strip `ev3-404-a` (`fruit`, 2,905), `ev3-404-b` (`blob`, 6,258), `ev3-404-c` (`gems`, 28,133) | **37,296** | 1 (centre plate, between two photos) |

Each page shows 3 families and each image once; `/remove` and `/404` both use the Grillz scene (different crops, different pages). One home crop is reused per page at most (`ev-spare`, `ev-step3` and `ev-tile-e`, `ev-tile-a`: `/privacy` reuses two, see the note).

Notes for the page plans:

- `/terms` header (`ev3-terms-a`, gradient) sits directly above the left margin (`ev-tile-a`, gradient). To keep the "never adjacent" rule, put the photo `ev3-terms-b` in the LEFT margin and `ev-tile-a` in the RIGHT margin (or the reverse of the UI-SPEC table). The crop set works either way.
- `/privacy` reuses two home crops (`ev-step3`, `ev-tile-e`) as the UI-SPEC table says; that exceeds "one home crop per page" but was fixed by the UI-SPEC before this plan.
- `ev3-404-c` is 700x720 (nearly 1:1), the UI-SPEC frame is 3:4: the page frame crops with `object-fit: cover`. `ev3-404-a` is a 225x300 source (3:4), about 105 css px at 2x, soft by nature.
- The `ev3-terms-a` crop is about two thirds near-black on the right; it reads as a header plate with text beside it, not behind it.

## Eye-check (contact sheets at 1000 and 390 wide, plus a recrop re-check)

All seven viewed. No face, logo, wordmark, platform UI or text on any crop. `ev3-404-a` first showed a sliver of navy cloth in its bottom-right corner at box (0,0,250,333) and then (0,0,240,320); the box was cut to (0,0,225,300) and the corner is gone. `ev3-remove` was first widths (480, 720): the 720 WebP was 64,940 B, over the 60,000 cap, so the large width was set to 640 rather than loosening the cap. At 390 wide every crop stays legible and clean (gems sharp, fruit soft, swirls smooth with fine grain).

## Wave B fix batch (plan 01.2-14, 2026-12-06): crops re-cut after the reviews

Darkness guard added to `scripts/art-crops.py`: at most 35% of pixels below L40 for every crop a Wave B route renders (`ROUTE_ART`), with an in-memory self-check control. Measured before: `ev-tile-d` 65.5%, `ev3-terms-a` 58.2%, `ev3-terms-b` 43.4%, `ev3-privacy` 33.4%. All re-cut through the script, every other assert unchanged (green 0.0000%), eye-checked on a contact sheet.

| name | source | box | widths | dark | olive | spill (saturation-weighted mean) |
|---|---|---|---|---|---|---|
| `ev3-terms-a` | listener_experience, `26W_Audiobooks_01` | (160, 1470, 890, 1713), 3:1, avoids icon rows, headline rows and the Next button | 480, 730 | 0.0% | 0.2% | #b5b1e5 (periwinkle, coral and mint) |
| `ev-tile-d` | same card, lower swirl (a region `sw-iris-top` does not use) | (160, 1350, 616, 1958), 3:4 | 456 | 6.0% | 5.8% | #b494ac |
| `ev3-privacy` | miscimages, Beanie Clean 9x16 | (100, 600, 1340, 1013): the whole candle flame, no frame cut | 640, 960 | 12.0% | 0.0% | #7a523c |
| `ev3-terms-b` | miscimages, Beanie Clean 1x1 | (0, 1260, 400, 1660): candlestick base, warm metal | 400 | 26.8% | 0.0% | #875d48 |

Per route (largest-width AVIF, budget 150,000 B): `/remove` 19+44+25 KB, `/privacy` 17+1+5 KB, `/terms` 11+4+6 KB, `/404` unchanged. The 404's `ev3-404-c` still shows the Grillz gems scene that `/remove` also shows (different crop, different page); left for the owner.
