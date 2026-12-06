---
version: 1
slug: "src-layouts-legalpage-astro"
primary_target: "src/layouts/LegalPage.astro"
related_targets: ["src/pages/privacy.astro", "src/pages/terms.astro", "src/components/Field.astro", "src/styles/global.css"]
---

# Legal pages (`/privacy`, `/terms`)

**Mode:** Read. **Visitor:** someone checking what happens to their email or what the terms say, on a phone or a laptop, who will scroll a long page. **Job:** read the notice at a comfortable measure and find the section they came for. **Proof:** plain dense text on a quiet panel, a "last updated" line, a draft note per section where the text is still pending review. **Constraints:** `src/config/legal-text.ts`, `copy.legal`, `copy.privacy`, `copy.terms` and the draft banners are frozen; the `{CONTROLLER}` and `{GOVERNING_LAW}` placeholders stay (a legal-entity deploy blocker); no brand word in names; WCAG 2.2 AA.

**Unresolved:** an "On this page" nav on `/privacy` was not added (owner-only, default kept); the placeholders and draft banners are owner-only; at 320px the frozen version string "Version 2026-12-v1." can wrap at its hyphen; the art is third-party campaign art (accepted risk, deploy blocker until cleared or replaced); the trailing-slash redirect is a known follow-up.

## Direction contract

THESIS: Reading is the job, so art never sits behind text. The layout is a plate page: a head, a header plate, one dense panel and two margin plates that bracket the read. It is the home page's gallery with the lights down; the panel is solid, not glass, so a long read has nothing moving behind it.

OWN-WORLD: The void `#08080b` with one static page glow in the header plate's colour. The panel is the dense variant: `rgb(18 19 23 / .96)`, no backdrop blur, 20px radius, a 1px glass rim, a 65ch measure, edge to edge below 48rem (about 40 characters at 390). Header plate 3:1; `/privacy` is warm (the candle photo) with a pink gradient plate and an echo plate in the margins, `/terms` is cool (a 3:1 swirl) with a creators gradient plate and a candlestick-base photo. From 64rem the margin plates are sticky, so a long read keeps art in view; below 64rem they settle (photo and gradient) or pan and swell (swirl), with no hue shift. Chapter accent: lilac `#c3b4ff` on the opener rule. League Gothic h1, Source Serif 4 text, Inter Tight caption.

STORY: Head with the h1 and the "last updated" caption, header plate, then the panel with its sections and draft notes, closed by the right margin plate. Below 64rem `/privacy` puts its left plate beside the head (full row below 26rem); `/privacy` passes `split` so its two gradient plates never sit side by side; `/terms` does not need it (one gradient plate, one photo).

FIRST VIEWPORT: Rail, the h1 and caption, the header plate and the first lines of the panel; at 1440 the margin plates flank the panel and stick at the top, at 390 the panel runs full width.

FORM: Plate page, Read variant: dense panel, margin plates, sticky from 64rem. seed: none (pinned) to the home page's V3 world. Owner-approved on both routes 2026-12-06. Calm scroll-linked motion on margin plates only and only below 64rem; the h1, header plate, text and panel never move; everything off under reduced motion; hidden plates and glow under forced colours.

FINISH: Reviewed (critique, audit, motion and finish re-checks) and approved by the owner on 2026-12-06; documented in DESIGN.md at phase close; every shipping raster carries its provenance.
