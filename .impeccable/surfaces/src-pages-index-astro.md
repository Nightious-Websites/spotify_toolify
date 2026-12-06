---
version: 2
slug: "src-pages-index-astro"
primary_target: "src/pages/index.astro"
related_targets: ["src/components/SiteHeader.astro", "src/components/SiteFooter.astro", "src/components/SignupForm.astro", "src/components/Field.astro", "src/styles/global.css"]
---

# Home (`/`)

**Mode:** Persuade. **Visitor:** an adult who just saw an anonymous Audio Twin in their year-end listening recap, often on a phone in an in-app browser. **Job:** understand the finder in seconds and tap "Find your Audio Twin"; optionally join the updates list. **Proof:** the three-step mechanism, the fine-print facts as story cards, a labelled example match (Exhibit A), four privacy promises. **Constraints:** copy, IDs, `data-*` hooks and form behaviour frozen; no brand word in names; non-affiliation line first in the footer; dark only; WCAG 2.2 AA.

**Unresolved:** shipped crops are third-party campaign art (accepted risk, deploy blocker until cleared or replaced); the finder CTA goes to a route that does not exist until Phase 2; `updates.consentNote` says "Optional." while the checkbox is required (owner decision, needs a `consentVersion` bump); the olive rims on the swirl bands were not separately ruled on.

## Direction contract

THESIS: The page is a quiet gallery after dark, not a recap story slide. A cool near-black void holds one centred League Gothic masthead and a strip of three framed plates; everything else is contained depth (tiles, cases, glass) so the page never reads as one black sheet and never as a stack of coloured stripes. It refuses the category default of a split hero (copy left, product mock right) over a row of icon cards, and it refuses the 01.1 direction (lime lockup, outline echo, ripple rings).

OWN-WORLD: The ground is the void `#08080b` with 4% grain, lifted by a ramp of case `#121317` / `#0b0c0e`, raised `#1a1c22` and lift `#23262e`. Plates are framed photographs and swirl crops, each throwing its own colour as light spill in three tiers (A strong, B mid, C faint). League Gothic uppercase for the masthead, openers and the wordmark; Source Serif 4 for body and the serif accents; Inter Tight for the UI. One action colour, ice `#a9cdf5`, fills the buttons; chapter accents (lilac, citron, cyan, coral) only colour an opener rule, a numeral or a focus ring, never a fill larger than a tile. Glass (`.glass-1/2/3`) is used where it blurs something real: the sticky rail, the receipt, the signup panel. Three coloured full-bleed swirl moments (the hero field, the Exhibit band, the signup band) alternate with void chapters.

STORY: Five chapters. Masthead and strip ("Somewhere out there, someone listened like you.", three plates, ice CTA). Steps: three framed plates with lilac numerals (post, compare, connect). Fine print, in large print: story cards for 60 days, 18+, 0 logins, a pull quote, the example clue meter with four pressable chips. Exhibit A: the candle plate and a glass receipt showing what agrees, differs and is not shared. Signup: coral-ruled opener, then the glass panel over the ember band. The visitor taps the finder CTA or leaves an email; the footer carries the non-affiliation line first.

FIRST VIEWPORT: Rail (wordmark left on phones and centred from 48rem, "Get updates" right) over the cool void with a soft aurora field rising behind the strip. The League Gothic masthead is centred at up to 112px, the deck below at 40ch, the ice pill CTA with the "Read how it works" text link beside it, then the strip: left plate, cover plate (the LCP, `ev-cover`), right plate, the cover's top edge at or above y = 720 at 1440x900. At 390x844 the side plates drop out, the masthead runs four lines and the CTA sits above y = 720 even at 320 wide.

FORM: Masthead over a strip of three framed images (sketch 002 V3 Masthead, the owner's pick of 2026-12-05, pinned; rejected: the 01.1 recap-slide lockup). seed: none (pinned) — "The direction is the owner's V3 pick, built whole; no concept-seed roll of competing worlds." Motion is one calm, scroll-linked pass (owner approval 2026-12-06): plates settle and swirls pan and swell as they cross the viewport, openers rise in; nothing loops, so WCAG 2.2.2 needs no pause control; everything is off under reduced motion. Owner-approved on the rendered site 2026-12-06 (home including the Wave A rework and the D-24 motion).

FINISH: Reviewed and approved by the owner on 2026-12-06 after the finish review, the critique and audit re-checks and the motion review; DESIGN.md and `.impeccable/design.json` are rewritten from this shipped build at phase close, and every shipping raster carries its provenance.
