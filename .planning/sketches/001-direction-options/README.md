---
sketch: 001
name: direction-options
question: "Which aesthetic and page structure should the whole site use: Dark editorial, Ambient canvas or Bento board?"
winner: "A + bento section from C"
tags: [direction, home, revamp, 01.2]
---

# Sketch 001: Direction options

## Design Question
The 01.1 glass home was rejected for its stacked full-bleed art bands. Which of three structurally different directions should the revamp follow? Each shows the hero, two signature sections and the signup lead-in, with real crops and DRAFT copy.

## How to View
LAN: http://10.0.10.212:4323/001-direction-options/ (Orca terminal "sketch server :4323"). Desktop and phone views sit side by side, and the tabs switch direction.
Shots: `.impeccable/review/sketch-001/<direction>/` at 1440x900 and 390x844.

## Variants
- **A · Dark editorial** (`editorial.html`): a magazine long-read. A framed cover hero, numbered steps with framed plates, an annotated "Exhibit A" receipt. Glass on the receipt and signup only.
- **B · Ambient canvas** (`ambient.html`): one fixed listener-swirl field behind everything. Light frosted cards float over it, and sections change by composition only.
- **C · Bento board** (`bento.html`): a mixed-size tile grid on a plain ground. Art lives inside tiles; live mini-demos include a clue meter, overlap chips and a receipt tile.

## What to Look For
- Does scrolling feel varied without background stripes?
- Which art set and palette feels most like Toolify?
- Copy: see `COPY-DECK.md` (DRAFT). Comment per line or pick a deck.
- Open Plan 07 items still to decide: the sticker, the ticks, the Turnstile gap, and the consent "Optional." wording.

## Gates run before the owner saw it
Anti-stripe (`scripts/layout-stripes.cjs`), contrast on glass, an isolated Impeccable critique per tab (`.impeccable/review/sketch-001/critique-*.md`).

## Owner verdict (2026-12-05)
Winner: **A · Dark editorial**, with a **bento section** taken from C. The owner's words: "a bento board is simply just a section".
Changes asked for:
- The ground becomes a dark neutral **void**, not A's warm brown (#0e0b0b).
- Make full use of `references/`, with every image from a different source picture. A reused one Beanie photo three times, which "did not look good".
- Don't keep reusing the same references.
No comment on the copy deck or the open Plan 07 items; those carry into sketch 002.
