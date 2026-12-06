---
version: 1
slug: "src-pages-remove-astro"
primary_target: "src/pages/remove.astro"
related_targets: ["src/components/RemoveForm.astro", "src/components/Field.astro", "src/styles/global.css"]
---

# Remove your email (`/remove`)

**Mode:** Operate. **Visitor:** someone who joined the updates list and wants off it, often arriving from an email or the footer link on a phone. **Job:** type the address, press "Remove my email", and be told the request is received. **Proof:** the success copy gives the same answer whether or not the address was on the list, so the page cannot be used to check who signed up. **Constraints:** form behaviour (`src/scripts/form.ts`), `copy.remove`, `copy.errors`, IDs and `data-*` hooks frozen; `noindex`; no brand word in names; WCAG 2.2 AA.

**Unresolved:** the three plates are third-party campaign art (accepted risk, deploy blocker until cleared or replaced); the trailing-slash redirect (`/remove/` answers 307) is a known follow-up; the owner did not check the glass on an iPhone.

## Direction contract

THESIS: The task comes first. A short head, then one glass panel that overlaps the header plate by 4rem so the blur has a real picture to blur, then two quiet margin plates. It is the same gallery as the home page with the volume turned down: no masthead, no strip, nothing that competes with the field and the button.

OWN-WORLD: The void `#08080b` with the one static page glow in the header plate's amber (`#d68417`). Header plate: the apples-and-oranges photo (`ev-spare`, 3.4:1, the full 64rem band from 64rem; 2.2:1 below 48rem so 4rem of glass still leaves the plate readable). Panel: `.glass-3` holding the form; the submit is the outlined destructive button (`--danger` `#ff8f80`, used only for that action and for errors). Margin plates: a cool gems photo (`ev3-remove`) and a swirl (`ev-tile-d`); the swirl pans and swells below 64rem, and from 64rem the margin plates are sticky with no animation. League Gothic h1 in the Opener style, Source Serif 4 body, Inter Tight UI; ice is the one action colour.

STORY: Read the head ("Remove your email" and the one-line intro), type the address, press the outlined button, read "Request received." and the deliberately unrevealing sentence, follow the link back to the home page. The bot-check slot sits below the button and keeps its 65px reserve, so an interaction-only widget leaves no hole mid-form and the layout shift stays exactly 0.

FIRST VIEWPORT: Rail, the page head, the header plate and the glass panel with the email field and the button above the fold at 390x844 (button at about y 532-580) and at 1440x900. Margin plates follow, two-up below 64rem, flanking the panel from 64rem.

FORM: Plate page, Operate variant: head, header plate, glass panel overlapping it, two margin plates. seed: none (pinned) to the home page's V3 world. Owner-approved on the rendered route 2026-12-06. Motion is the calm scroll-linked pass on the margin plates only, below 64rem; text, panel, glass, h1 and header plate never move; all off under reduced motion; under forced colours the plates and glow are hidden and the overlap is 0.

FINISH: Reviewed (critique, audit, motion and finish re-checks) and approved by the owner on 2026-12-06; documented in DESIGN.md at phase close; every shipping raster carries its provenance.
