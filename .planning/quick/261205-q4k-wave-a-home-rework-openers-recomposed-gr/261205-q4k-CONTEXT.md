# Quick Task 261205-q4k: Wave A home rework (openers recomposed, gradient bands, Wrapped-card swirl art) - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning
**Mode:** autonomous (config `mode: yolo`; gray areas resolved by the orchestrator from the owner's answer and recorded here, no extra owner questions)

<domain>
## Task Boundary

Rework the Wave A home (`/`, plus shared CSS) under the 01.2-CONTEXT "Amendment 2026-12-05" block (D-02 amended, D-03 re-scoped, D-14 opened, D-23 new, F12/O1 option A approved). Owner, verbatim:
> "A sure, and you can do B as well
> ensure you use the clor gradiant reference images as well ,i love those, theres alot of real life onces which is nice, but it should feel like those spotify wrap cards that are displayed"

In scope: section openers, full-bleed gradient surfaces, new swirl crops, the stat tiles as Wrapped-style story cards, the stripes gate re-scope, gates green, evidence recaptured. Out of scope: Wave B routes, copy changes, frozen files, Turnstile loading, image swaps of existing photo crops (O6 stays pending).
</domain>

<decisions>
## Implementation Decisions

### Which reference images count as "colour gradient"
- The iridescent liquid-swirl story cards in `references/listener_experience/`: `26W_MinsListened_00…06`, `26W_Genre_01_Intro`, `26W_Audiobooks_01_Intro`, `26W_Audiobooks_03_YourYear`, `26W_Podcasts_01_Intro`, plus the swirl bands of `references/other/{1.Reverb,2.Beat,3.Bass,4.Echo}-P_*.jpg` (rows clear of the lockup band 340–660 and any wordmark).
- Measured at planning: platform-green share (hue 125–160, s>.25, v>.2) is 0.0% on every MinsListened card and both Audiobooks cards, 3.8% on Genre_01 and 2.2% on Podcasts_01, so crop those two away from their green areas or skip them. `art-crops.py`'s `GREEN_MAX` 1.5% gate decides.
- Sources are low resolution: listener_experience cards are 777x1680 or 913x1974; the -P plates are 1920 wide. Crop only the swirl regions (top and bottom bands of each card, never the number, text, status bar, share button or avatar). For full-bleed use, prefer the 1920 -P swirl bands or a soft swirl crop scaled up (soft liquid gradients survive upscaling); never upscale a sharp photo.

### What "feel like Wrapped story cards" means here (D-23)
- The bento's stat facts become story cards: dark card, iridescent swirl at the top and/or bottom edge (each card a different colourway, as the MinsListened set does: teal, coral-red, violet, amber, lime-yellow, periwinkle), one huge coloured number (`60`, `18+`, `0`), small type under it. The visible strings stay exactly as baselined (no copy change).
- The numbers take a colour sampled from their card's swirl, and text contrast stays AA on rendered pixels (huge numbers count as large text, 3:1; small type 4.5:1 on a solid or scrimmed area, never directly on busy swirl).
- Photos stay as framed plates; swirls are the second family of art. Alternate photo and swirl across sections.

### Section treatment map (anti-monotony, D-02 amended / D-03 re-scoped)
Claude's discretion, recommended starting map (the planner may adjust as long as the rules hold):
- **Hero:** void masthead and the 3-plate strip stay; a swirl rises at the top edge or behind the strip like the top of a story card (counts as at most the one page-level field if it is fixed or tall, otherwise a section surface).
- **How (steps):** photo plates; recompose the opener so a plate or stat card sits beside the h2 at 960px and up (F12).
- **Fine (bento):** the Wrapped story cards (stat cards with swirl edges) plus the meter; colourways differ from the hero's.
- **Exhibit A:** candle photo plus the glass receipt; remove the warm grey-brown cast on its panel (finish re-check C) so it never reads as the rejected brown.
- **Updates (signup):** a full-bleed swirl band in a colourway different from its neighbours behind the glass signup panel; `ev-close` may stay inside it as a plate or be retired from this slot (retiring it is allowed under opened D-14; record the choice).
- Rules that must hold: no two adjacent full-bleed sections share a family or palette; at most one page-level field; at least 6 art families on `/`; every image once per page; no uniform per-section band layering (the 01.1 failure).

### Openers (F12 / O1 option A)
- At 960px and up, no opener h2 sits beside an empty column: a plate, swirl card or stat card rises into that column. Below 960px the stacked layout stays.

### Small re-check fixes
- Include, because the rework touches the same rules and they are CSS-only with no copy change: N2 (nested panel/frame/photo cards: drop the panel border or the panel), N3 (48px gap under the candle photo), N4 ("un-til" hyphenation at 390: no auto-hyphens in tile body), N5 (stale comment), finish B (the "differs" bar is the brightest mark: tone it down), the two chips wrapping at 390, and N1 (the Turnstile slot surface reads as an empty input: make it read as a reserved, labelled-by-context placeholder or a quieter dashed hairline; keep 65px, no `form.ts` change).
- Leave pending for the owner: receipt easing confirmation, CLS tolerance, `check-predeploy.sh` wiring, "0 logins" wording, CTA target, O6 photo swaps.

### Budgets and gates
- Keep the per-file 120 KB cap and the LCP rule (`ev-cover`, or the masthead h1 per the Plan 01 deviation). The HOME sum budget (350 KB) may be raised only if the swirl crops need it; record before and after in the SUMMARY.
- `layout-stripes.cjs` re-scoped per D-03: drop the full-bleed-section-art failure, add the adjacency check (no two adjacent full-bleed sections share a family or palette, palette = a coarse dominant-hue signature), keep at most one page-level field and the family minimums. Its `--self-check` must gain a bad case for adjacent same-family bands and still pass.
- Depth gate thresholds are minimums; they should pass more easily. Never loosen any gate silently: record every threshold change with before and after.
- Full Wave A suite, check, vitest, brand, crops, smoke (alone), copy-freeze against the 01.2 baseline all green.

### Claude's Discretion
- Exact colourway per section, swirl crop boxes, the card proportions, whether the hero swirl is a section surface or the single page field, motion (none new is the default; anything new is off under reduced motion).
</decisions>

<specifics>
## Specific Ideas

- Reference cards to imitate in feel (not copy): `26W_MinsListened_01_Nice` (teal 220), `_02_GoodJob` (coral 489), `_03_Bravo` (1,512), `_04_Stupendous` (violet 8,231), `_05_Wowooww` (amber 71,200), `_06_Uh_How` (lime 130,250): dark ground, swirl at top and bottom, one centred huge number, a small label above and below.
- No "Spotify" and no Wrapped wordmark or logo in any crop or surface name; crops are logo-, wordmark-, UI-, text- and face-free.
- These are Wrapped campaign artworks: they inherit the existing "license or replace before deploy" blocker (O15). Record provenance for each new crop in the manifest.
</specifics>

<canonical_refs>
## Canonical References

- `.planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-CONTEXT.md` (D-01 to D-23, Amendment 2026-12-05 wins on conflict)
- `.planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-UI-SPEC.md` (V3 contract; update the sections this task changes)
- `.planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-09-SUMMARY.md` and `.impeccable/review/v3/a/*-recheck.md` (open findings)
- `scripts/art-crops.py`, `scripts/layout-stripes.cjs`, `scripts/glass-layout.cjs`, `scripts/glass-suite.sh`
</canonical_refs>
