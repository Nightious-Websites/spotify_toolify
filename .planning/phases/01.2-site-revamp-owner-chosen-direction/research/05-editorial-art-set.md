# 05 · Dark editorial art set (12 crops, 12 source files, 9 families)

Owner pick: Dark editorial + bento section on a near-black void. Brief: use the references widely, never one picture over and over.
Every entry below was cut in memory through `scripts/art-crops.py` (module imported, `CROPS` swapped, `crop()` run so the exclude, avoid, opaque, size and green asserts all fire), rendered to `/tmp/ev/out/`, and checked by eye. Nothing in `public/` or the script was touched.

Not used: every 1920x1080 `-G`/`-R`/Red/`V3_*_Red` plate, all `WithText` files, all `Group_*` PNGs (pure logo lockups, no art), Top-* posters and receipts (text and album art on every region), `Podcasts_01` and `Genre_02` swirls (crop green 2.2% / 2.3%, over the gate). None of the 01.1 sources (Bass-P, Audiobooks_01, MinsListened_04, Blue, Pink bottom band, Beat-G, Reverb-P, Echo-G) is used. Pink is cut from its top band only.

## CROPS (paste into `CROPS` in `scripts/art-crops.py`)

```python
    # 01.2 Dark editorial art set (research/05): 12 crops, 12 different source files, 9 families.
    'ev-cover': _e(GRILLZ, (560, 430, 1580, 1705), folder='miscimages', size=(3840, 2160), widths=(600, 1020),
                   exclude=(), avoid=((1580, 780, 2260, 1440),)),  # avoid = the logo disc and its bezel
    'ev-step1': _e('2026_Wrapped_Static_Logo_Melon_Tease_Global_Clean_9x16_', (0, 40, 800, 640), folder='miscimages',
                   size=(2160, 3840), widths=(400, 800), exclude=(), avoid=((250, 1300, 1500, 2400),)),  # melon mark
    'ev-step2': _e('26W_Audiobooks_02_Books_', (440, 175, 912, 529), folder='listener_experience', size=(913, 1974),
                   widths=(400, 472), exclude=((0, 135), (680, 1974)), avoid=((70, 430, 440, 1200),)),  # status icons, book covers
    'ev-step3': _e('Pink_2026Wrapped_', (900, 0, 1340, 330), widths=(440,)),
    'ev-exhibit': _e('2026-Expressive-Logo-BTS-Clean-4x5_', (0, 0, 900, 900), folder='miscimages', size=(2160, 2700),
                     widths=(450, 900), exclude=(), avoid=((440, 900, 1660, 2120), (1580, 0, 2160, 980))),  # beanie mark, hand
    'ev-tile-a': _e('V3_Creators_Purple_', (1180, 830, 1680, 1080), widths=(400, 500), exclude=((250, 825),)),  # two-line lockup
    'ev-tile-b': _e('PR_WrappedParty_QUIZ_', (0, 0, 720, 1440), folder='wrapped_party', size=(3840, 2160),
                    widths=(400, 720), exclude=(), avoid=((720, 280, 3110, 1880), (3560, 40, 3820, 290))),  # phones, logo
    'ev-tile-c': _e('2026_Wrapped_Static_Logo_Ashtray_Tease_Global_Clean_1x1_653', (1580, 680, 2160, 1260),
                    folder='miscimages', size=(2160, 2160), widths=(400, 580), exclude=(),
                    avoid=((580, 520, 1570, 1520), (1150, 0, 2160, 610))),  # ashtray mark, sunglasses
    'ev-tile-d': _e('26W_Genre_04_LatinTrap_', (300, 160, 780, 400), folder='listener_experience', size=(913, 1974),
                    widths=(480,), exclude=((0, 158), (400, 1974))),  # track pill above, genre list below
    'ev-tile-e': _e('4.Echo-P_', (1300, 0, 1630, 330), widths=(330,)),
    'ev-close': _e('2.Beat-P_', ((300, 0, 1620, 330), (300, 680, 1620, 1080)), kind='stack', widths=(800, 1320)),
    'ev-spare': _e('2026_Wrapped_Static_Logo_Melon_Tease_Global_Clean_16x9_', (100, 0, 1700, 470), folder='miscimages',
                   size=(3840, 2160), widths=(800, 1600), exclude=(), avoid=((0, 470, 2400, 1100), (1100, 600, 3000, 2160))),  # arm, hand, melon
```

## Table

| name | family | source file | box | output | green % | olive % | dominant hexes | slot | by-eye note |
|---|---|---|---|---|---|---|---|---|---|
| ev-cover | Grillz photo | miscimages/…Grillz…Clean_16x9_a885eeaf5f.png | 560,430,1580,1705 | 1020x1275 (4:5) | 0.00 | 0.00 | #8da3c1 #717691 #cdc3cd #44323a | hero cover | Ice-blue pavé teeth with motion streaks; disc fully clear; a little lip-brown between the teeth, no face |
| ev-step1 | Melon photo | miscimages/…Melon…Clean_9x16_347e6bbbd8.png | 0,40,800,640 | 800x600 (4:3) | 0.00 | 0.00 | #862921 #a5473d #651710 #380f0c | step 1 | Crate of red apples, soft focus, deep coral-red; no melon, no hands |
| ev-step2 | Listener swirl | listener_experience/26W_Audiobooks_02_Books_34210a4770.png | 440,175,912,529 | 472x354 (4:3) | 0.00 | 5.51 | #abc2e6 #6f5936 #1f1f1e | step 2 | Two cyan/violet/coral blobs on near-black; clear of icons and book covers |
| ev-step3 | Pink plate | other/Pink_2026Wrapped_f925c8c292.jpg | 900,0,1340,330 | 440x330 (4:3) | 0.00 | 6.15 | #bdebf7 #9cc6f2 #e47b7e #918278 | step 3 | Coral and cyan arcs, one thin olive band; top band only |
| ev-exhibit | Candle/Beanie photo | miscimages/2026-Expressive-Logo-BTS-Clean-4x5_1d8b7425b1.png | 0,0,900,900 | 900x900 (1:1) | 0.00 | 0.00 | #b3856f #78533f #553323 #241611 | exhibit (behind receipt) | Lit taper beside a toile plate; the set's only candlelight; dim red cloth blur at the top-left corner |
| ev-tile-a | Thermal (V3 Purple) | other/V3_Creators_Purple_9cecadd735.png | 1180,830,1680,1080 | 500x250 (2:1) | 0.00 | 7.24 | #fcc45f #d1e6d4 #719873 | bento wide | Amber blob in a pale-mint and olive ring, violet at the edge; below the two-line lockup |
| ev-tile-b | wrapped_party still | wrapped_party/PR_WrappedParty_QUIZ_80590c6e16.jpg | 0,0,720,1440 | 720x1440 (1:2) | 0.00 | 0.00 | #2c2950 #201f32 #141414 | bento tall | Quiet grainy indigo glow fading to void; no phone or UI; best under copy |
| ev-tile-c | Ashtray photo | miscimages/…Ashtray…Clean_1x1_653b08e6fd.png | 1580,680,2160,1260 | 580x580 (1:1) | 0.00 | 0.00 | #161616 #0f0f0f #070707 | bento square (numeral) | Wet black tabletop with fine droplet highlights, monochrome; ashtray and sunglasses clear |
| ev-tile-d | Listener swirl | listener_experience/26W_Genre_04_LatinTrap_8c05292f90.png | 300,160,780,400 | 480x240 (2:1) | 0.00 | 0.00 | #52579f #23222e #1b1b1c | bento wide | Violet-blue swirl streak on near-black; clear of the track pill and the genre list |
| ev-tile-e | -P thermal | other/4.Echo-P_0f60a81358.jpg | 1300,0,1630,330 | 330x330 (1:1) | 0.00 | 6.41 | #d0f1f0 #a9cebf #576a67 #1b1b1b | bento square | Violet rim over a mint-white field, a touch of amber at the base |
| ev-close | -P thermal | other/2.Beat-P_292aaff3c6.jpg | stack 300-1620 × (0-330, 680-1080) | 1320x610 (2.2:1) | 0.00 | 5.00 | #bdd8c8 #789d95 #4b468d #1e1e24 | closing (behind signup) | Violet and mint wave with an amber core; fold soft; lockup rows excluded |
| ev-spare | Melon photo | miscimages/…Melon…Clean_16x9_8d2c3fd5e9.png | 100,0,1700,470 | 1600x470 (3.4:1) | 0.00 | 0.00 | #cf8938 #8c4733 #90624a #36211c | spare | Top crates: red apples over a row of oranges across a wooden rail; arm, hand and melon clear |

Palette across the set: cool blue and violet (cover, tile-b, tile-d, tile-e, close), coral and red (step1, step2, step3), amber (tile-a, spare), one candlelight plate (exhibit), one monochrome texture (tile-c).

## ev2: real-subject photos replace look-alike gradients (sketch 002 critiques)

Two critiques found 6 of 11 plates read as one blurred cyan/olive/violet gradient. Only `ev-step2` (swirl) and `ev-close` (Beat-P) stay as gradients; these five photo crops replace `ev-step3`, `ev-tile-a/b/d/e`. All sources were viewed and every crop rendered and checked by eye. None of the on-page files is reused (Grillz 16x9, Melon 9x16/16x9, BTS 4x5, Ashtray 1x1_653, Audiobooks_02, Beat-P). Rejected: the OOH boards (they are ad art with lockups, not street scenes; the melon board repeats the apples), the Creators globe (blurred, sits on UI), the SUPERLATIVES heart keychain (green 1.56%), the Beanie candelabra/cutlery (brown candlelight), and the Ashtray lighter (a third monochrome Ashtray tile).

| name | source | box | output | green % | subject | slot | by-eye note |
|---|---|---|---|---|---|---|---|
| ev2-step3 | miscimages/…Melon…Clean_1x1_ca52bcff44.png | 1180,1440,1980,2040 | 800x600 (4:3) | 0.00 | yellow foam nets on cantaloupes, wood crate rail | step III | Sharp graphic yellow mesh over the rind texture; the mark melon (avoid 600,500-1560,1440) and hands are out of frame; the crate rail is a thin warm strip at the base |
| ev2-tile-a | wrapped_party/PR_WrappedParty_OUTRO_1709e52268.jpg | 1200,1125,1820,1435 | 620x310 (2:1) | 0.00 | 3D mirror disco ball on its chain | bento wide | Violet and ice-blue tiles glowing on a dark violet ground; clear of the card text above and below and the phone frames; a few lime tiles (olive 0.55%) |
| ev2-tile-b | miscimages/…Ashtray…Clean_16x9_6e0bd3f66c.png | 3080,220,3740,1540 | 660x1320 (1:2) | 0.00 | glass of ice and its reflection on a wet table | bento tall | Strong monochrome subject with bright ice highlights; a dark sunglass-lens blur sits in the top-left corner; ashtray mark and hand are clear |
| ev2-tile-d | wrapped_party/PR_WrappedParty_SUPERLATIVES_78ad10756e.jpg | 2795,1010,3225,1235 | 430x225 (1.9:1) | 0.00 | chrome charm chain: puzzle heart, disco charm, paint palette | bento wide | Crisp chrome links on black; the clock charm (numerals) and the #&$! glyph charm are cut off at x 3226; heart top slightly cropped |
| ev2-tile-e | miscimages/…Melon…Clean_4x5_a6be11c26a.png | 0,790,420,1210 | 420x420 (1:1) | 0.00 | magenta/black tie-dye knit cuff | bento square | Close knit texture in pink, plum and black with an orange fruit blur at the top edge; skin, hand and the melon mark are clear |

Palette across the replacements: yellow (step3), violet/ice blue (tile-a, tile-d), monochrome (tile-b), magenta (tile-e). Risks: a disco ball appears twice (big in tile-a, as a charm in tile-d); tile-d is only 430 px wide; the Melon shoot now gives three on-page subjects (apples, nets, knit) and the Ashtray shoot two (tabletop, glass).
