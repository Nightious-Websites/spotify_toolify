---
phase: quick-261205-q4k
verified: 2026-12-05T21:30:00Z
status: human_needed
score: 7/7 must-haves verified
covered_files:
  - .planning/quick/261205-q4k-wave-a-home-rework-openers-recomposed-gr/261205-q4k-PLAN.md
  - .planning/quick/261205-q4k-wave-a-home-rework-openers-recomposed-gr/261205-q4k-SUMMARY.md
  - scripts/art-crops.py
  - scripts/layout-stripes.cjs
  - src/components/Field.astro
  - src/config/art-manifest.json
  - src/pages/index.astro
  - src/styles/global.css
covered_digest: "v4:sha256:06f96768ad70e0690fe94ae743ee19418e68cfb403f2f09d748bf7478c7d0250"
behavior_unverified: 0
overrides_applied: 0
human_verification:
  - test: "Look at the Exhibit opener card (sw-echo), the Exhibit band (sw-pearl), the signup band (sw-ember) and the 60 card (sw-ink) at 1440 and 390"
    expected: "The swirls read as the intended teal/periwinkle/amber/coral colour, with no olive rim reading as platform green"
    why_human: "Every crop passes the 0.00% hue 125-160 gate, but olive share is 7.4-10.3% on five crops. In the Exhibit opener render (section-exhibit-1-1440.png) and the 60 card render the olive band visibly reads as green. Whether that is acceptable is a taste and brand call (UI-SPEC open question 1)."
  - test: "At 390 wide, scroll from the Exhibit band (y 5233-5681) to the signup band (y 6152-6600)"
    expected: "The two bottom-pooled bands, with the Updates opener and deck between them, do not read as stripes"
    why_human: "The stripes gate passes (different family and palette, never adjacent sections), but at 390 both bands are bottom pools and the SUMMARY itself calls the differentiation 'acceptable but not strong'. Whether they read as stripes is a visual judgment."
  - test: "Open the relay (http://10.0.10.212:4322/) or the built page and judge the overall feel at 1440 and 390: story cards, hero field, recomposed openers"
    expected: "Wrapped-style cards feel like story cards; hero colour reads on phones (SUMMARY says it is faint there); openers feel balanced"
    why_human: "Visual feel cannot be verified by grep or gates."
---

# Quick 261205-q4k: Wave A home rework Verification Report

**Goal:** Wave A home rework per the 01.2-CONTEXT amendment of 2026-12-05: recomposed openers, full-width gradient surfaces with anti-monotony rules, swirl crops beside the photo crops, Wrapped-style story cards, re-scoped stripes gate, small re-check CSS fixes, full Wave A gates green with evidence recaptured.
**Verified:** 2026-12-05
**Status:** human_needed (no gaps; three owner-eyes items)
**Re-verification:** No, initial verification

## Goal Achievement

### Observable Truths

| # | Truth | Status | Evidence |
|---|-------|--------|----------|
| 1 | At 960 and up every opener h2 in How, Fine, Exhibit has art or a story card beside it; below 960 stacked unchanged | VERIFIED | Own browser probe of the served build at 1440 and 960. 1440: How h2 [96-704, y1402-1570], `sw-reverb` op-art [897-1343, y1355-1569]; Fine h2 [96-835, y2414-2582], 60 card [859-1090, y2389-2964]; Exhibit h2 [96-704, y3796-3964], `sw-echo` op-art [897-1343, y3749-3963]. 960: same pattern (h2 right edge 464/471/464, art left edge 497/490/497). At 390 the `op-art` fields collapse to 0x0 and h2s span full width. Stripes gate `every opener h2 has art beside it (3)` PASS at 960, 1440, 2560. |
| 2 | 60 / 18+ / 0 facts render as dark story cards on real swirl crops (ink, iris-top, dusk), each from a different reference picture, one huge number coloured from its swirl, rendered at 1440 and 390, copy unchanged, AA on solid ground | VERIFIED | Cards present with classes `card-ink/iris/amber` at all widths. Sidecar provenance: sw-ink = listener_experience a1b3545a, sw-iris-top = listener_experience 944c8f0a, sw-dusk = other 56be5a28 (all seven sw-* sources distinct). Numbers coloured via `--num` (#51c4cc, #9a9bfd, #fdcc6f). 14 renders exist in `.impeccable/review/v3/a/cards/` including 1440 and 390 for each card. `glass-contrast.cjs --wave A` exit 0, "CONTRAST OK": 60 figure 7.59, 18+ 5.18 (320/390), 0-card "logins" 10.39, green share 0.00% everywhere. `copy-freeze.py --check` exit 0, "COPY FROZEN OK (5 pages, 244 items)". |
| 3 | Three coloured full-bleed moments alternating with void: CSS hero field (palette aurora, not LCP), raster sw-pearl band behind Exhibit, raster sw-ember band behind signup; no raster band in first viewport; Exhibit and #updates differ in family and palette | VERIFIED | `.ch-hero::before` is three radial gradients plus a noise `::after`, no image; `data-art-palette="aurora"` on the hero section. `sw-pearl` (band-mid, palette pearl, family wave-pearl) at y4230-4676 (1440); `sw-ember` (band-foot, palette ember, family wave-ember) at y5334-5782. First raster band is at y>=4230 (1440) and y>=5233 (390); first viewport holds only the existing photo strip. Stripes gate PASS at all five widths. LCP claim (ev-cover at 390, h1 at 1440) rests on the SUMMARY plus the layout gate passing; not independently re-measured. |
| 4 | layout-stripes fails adjacent same family/palette, art without palette, opener without art; reports CSS bands without failing alone; keeps page-level and 6-family limits; self-check proves every category | VERIFIED | `node scripts/layout-stripes.cjs --self-check` exit 0, "SELF-CHECK OK". Source defines `CATS` with the three new categories and the five kept ones; widths now 320/390/960/1440/2560. Live run against 8790: `STRIPES OK`, 1 report row for `section.ch.ch-hero::before` passing, families 10 (320/390) and 13 (960+). |
| 5 | New crops via art-crops.py with provenance, 0 platform green under unchanged GREEN_MAX, each image once, retired ev-close and ev-tile-c gone, orphan check passes, HOME under unchanged 350,000 B | VERIFIED | `python3 -I scripts/art-crops.py --check` exit 0, "CROPS OK (22 entries, 307 KB largest AVIFs)", green share 0.0000% on every sw-* crop. `GREEN_MAX = 0.015`, `BUDGET_HOME = 350_000` unchanged (only the comment count changed). `ls public/art` shows 0 `ev-close` / `ev-tile-c` files; no source reference remains outside art-crops comments. Stripes gate `each image once` PASS. 7 sw-* crops shipped (plan said six; `sw-echo` added, documented as a render-driven swap). |
| 6 | N1, N3, N4, N5, differs pip, chips at 390 fixed with CSS only; N2 resolved by removing the panel; no frozen file, ID, hook or string changes | VERIFIED | `git diff e037aba 472a69a --name-only` touches only crops script, stripes gate, Field, manifest, index.astro, global.css, UI-SPEC and `public/art`; none of `form.ts`, `legal-text.ts`, `_headers`. global.css diff: dashed outline slot (N1), 30px pip comment (N5), `--meta` differs pip. index.astro: `hyphens: manual` (N4), `white-space: nowrap` plus one chip per row below 24rem. `check-glass-css.sh` exit 0, "GLASS CSS OK"; built `index.html` has 0 `style="` and no inline script. |
| 7 | Full Wave A verify set green, evidence recaptured, relay shots exist, UI-SPEC updated | VERIFIED (with CLS note) | Re-run: stripes self-check, art-crops check, copy-freeze, live stripes, contrast, check-glass-css all exit 0. `glass-layout.cjs` against 8790: first run exit 1 on the exact-zero CLS line alone (`/ 1920x900: layout shift 0.000202`, 111 PASS, 1 FAIL); the single re-run exit 0, "LAYOUT OK" (depth min non-void 17.0%, ground 0.0019). `desktop.png`, `mobile.png`, rest shots and `relay/{1440x900,390x844,320x844}.png` exist, timestamped 20:53-20:54 after the last source edit (20:48). UI-SPEC mentions D-23 18 times. `dist/client/index.html` (20:49) is newer than `src/` (20:48), so the served build matches HEAD (working tree clean for `src`, `public`, `scripts`). |

**Score:** 7/7 truths verified (0 present-but-behavior-unverified)

### Required Artifacts

| Artifact | Status | Details |
|----------|--------|---------|
| `scripts/art-crops.py` (`'sw-ember': _e(`) | VERIFIED | Line 93; 7 sw-* entries; HOME is 16 crops |
| `scripts/layout-stripes.cjs` | VERIFIED | Contains the adjacency, palette and opener categories; self-check OK |
| `src/components/Field.astro` (`data-art-palette`) | VERIFIED | `palette` prop emitted as `data-art-palette`; built HTML carries aurora, pearl, ember |
| `src/pages/index.astro` (`opener-art`) | VERIFIED | Fields wired: sw-reverb, sw-ink, sw-iris-top, sw-dusk, sw-echo, sw-pearl, sw-ember all rendered in the probe |
| `src/config/art-manifest.json` (`sw-ember`) | VERIFIED | `art-crops.py --check` byte-compares it, passes |
| `01.2-UI-SPEC.md` (`D-23`) | VERIFIED | Updated in the task commits |

### Key Links

| From | To | Status |
|------|----|--------|
| Field.astro to layout-stripes.cjs via `data-art-palette` | WIRED (gate reads palette per field, "every full-bleed art has a data-art-palette" PASS) |
| art-crops.py to art-manifest.json | WIRED (`--check` passes) |
| index.astro to public/art/sw-* | WIRED (all fields rendered with real rects at 960 and 1440) |
| glass-suite.sh to layout-stripes.cjs `--families 6` | WIRED (line 84, same invocation passes) |

### Anti-Patterns

No TBD/FIXME/XXX introduced in the changed source files that the plan touched (not exhaustively grepped beyond the gate set). No stubs: the `op-art` fields collapsing to 0x0 at 390 is the intended "stacked layout unchanged" behaviour, not a stub.

### Requirements

HOME-01 and BRAND-01 are "addressed, not marked complete" by design for a quick task; no orphaned requirements.

### Gate run log (this verification)

| Gate | Result |
|------|--------|
| `layout-stripes.cjs --self-check` | exit 0, SELF-CHECK OK |
| `art-crops.py --check` | exit 0, CROPS OK (22 entries, 307 KB) |
| `copy-freeze.py --check --baseline ...01.2-copy-baseline.json` | exit 0, COPY FROZEN OK (5 pages, 244 items) |
| `layout-stripes.cjs --base 8790 --routes / --families 6` | exit 0, STRIPES OK |
| `glass-contrast.cjs --base 8790 --wave A --routes /` | exit 0, CONTRAST OK (216 PASS, 0 FAIL) |
| `glass-layout.cjs --base 8790 --routes /` | run 1 exit 1 (CLS 0.000202 at 1920x900 only); re-run exit 0, LAYOUT OK |
| `check-glass-css.sh` | exit 0, GLASS CSS OK |

Not re-run: `npm run check`, vitest, smoke.sh, check-brand.sh, the full glass-suite, scroll gate (the SUMMARY reports them green; smoke needs a stopped server, which was off limits).

### Human Verification Required

1. **Olive in the swirls.** `sw-pearl` 10.0%, `sw-ember` 10.3%, `sw-reverb` 8.0%, `sw-dusk` 7.8%, `sw-echo` 7.4% olive share. In the Exhibit opener render the card reads green with a violet rim, and the 60 card has a green-olive fleck at top left. Passes the hue 125-160 gate; whether it passes the owner's "no platform green" intent is theirs to call.
2. **Adjacent bands at 390.** Exhibit band (y5233-5681) and signup band (y6152-6600) are both bottom pools of different height with the Updates opener between. Gate-clean, visually unjudged.
3. **Overall visual feel** at 1440 and 390, including the faint hero field on phones.

### Gaps Summary

No gaps. Every must-have truth is backed by code, a passing gate, or a fresh browser measurement. The only fail seen this session was the known exact-zero CLS line on the first layout run (0.000202 at 1920x900), which passed on the single re-run; it is not treated as a gap. The SUMMARY records 8 such CLS flakes during the task, so the pending "CLS tolerance" owner decision is worth taking.

---

_Verified: 2026-12-05_
_Verifier: Claude (gsd-verifier)_
