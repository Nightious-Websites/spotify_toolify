# Phase 02 — UI Review

**Audited:** 2026-12-07
**Baseline:** 02-UI-SPEC.md (approved)
**Screenshots:** existing final set `.impeccable/review/02-15/final/` read (feed, signed-out, post-create, requests-pending at 390 and 1440 where shown); no new capture, no server touched
**Interaction captures:** off (`workflow.ui_interaction_capture` is false). Interaction findings are code-derived.
**Repowise:** MCP tools were not callable in this agent, so Grep was used.

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Contract copy is intact, specific CTAs; fidelity to every string not re-diffed here |
| 2. Visuals | 3/4 | Clear hierarchy; feed top is heavy, mutual tint barely separates from case cards |
| 3. Color | 3/4 | No new tokens; ice is restrained; two off-palette literals remain |
| 4. Typography | 3/4 | Four sizes, two weights hold; one stray `1rem` textarea font |
| 5. Spacing | 3/4 | Scale mostly held; several off-scale literals and a 2px contact-panel inset |
| 6. Experience Design | 3/4 | States, dialogs, quota, errors covered; one reduced-motion block in finder CSS to verify |

**Overall: 18/24**

## Top Priority Fixes

1. **WARNING: textarea breaks the type contract** — `src/components/finder/CardDialogs.astro:189` sets `font: 400 1rem / 1.5 var(--font-ui)`. The spec says controls are Inter Tight 600 at `--fs-body`; this is the only finder control outside the token set, and the dialog textarea reads lighter than every other field. Change to `font: 600 var(--fs-body) / 1.5 var(--font-ui)`.
2. **WARNING: contact panel is inset 2px against its siblings at 390** — in `post-create-390x844.png` "How to reach you" sits at x=18 while About you / About your twin sit at x=16, and its inputs are narrower. Rules at `src/pages/finder/post.astro:158-165` only touch the 60rem layout; find what adds the extra inline offset to `#post-contact` below 60rem (likely a margin or border on `ContactFields.astro`) and make it match `.cases` children.
3. **WARNING: inbox and admin columns misalign with the sub-nav** — at 1440 the h1 "Requests" starts at x=368 while the sub-nav starts at x=160 (`src/pages/finder/requests.astro:109-110`, `margin-inline: auto`). Same for `src/pages/admin/reports.astro:158-159` and settings (`post.astro:173` family). Left-align the column under the 70rem frame (drop `margin-inline: auto`) or centre the sub-nav with the column. Recorded earlier as F5; still open.
4. **WARNING: off-scale spacing literals** — `src/pages/finder/post.astro:264` `calc(var(--space-sm) + 1.5rem - 10px)`, `src/pages/finder/index.astro:528` `margin-block-start: 0.4em`, `src/pages/finder/index.astro:357` `clamp(2rem, 6vw, 4rem)`, `src/pages/finder/index.astro:546` `clamp(4.5rem, …, 7rem)` and `clamp(8rem, …, 10rem)`. Only the Persuade clamps are plausible exceptions (declared chapter spacing); the `-10px` and `0.4em` are not in the spec's exception table. Express them with `--space-*` tokens or add them to the exception table.
5. **WARNING: feed top pushes results below the fold on a phone** — filters tile (Title legend, four 48px rows, button) precedes the first card; at 390 the first card starts near y=440 of 844 and the whole grid is ~4700px tall. Recorded earlier as F4; collapse the filter fieldset into a `<details>` (`src/components/finder/FeedFilters.astro`) and update the feed e2e that drives it.
6. **WARNING: mutual tint is nearly invisible** — `src/components/finder/EvidenceCard.astro:169` mixes `--accent` at 12% over `#0e0f13`. In `feed-1440x900.png` the mutual cards read almost the same as one-way cards; only the badge distinguishes them. The spec allows up to 20%; raise toward 16-20% (still `--text-2`/`--heading` text only, re-run the contrast gate).

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Headline contract strings match the screenshots: `Sign in to post your clues`, `Matches`, `Your post`, `Apply filters`, `Show the next 20` flow, `That's everyone for now.` / `New posts appear here as people join.`, `Send request`, `Accept request`, `Decline request`, `They sent you a request`, `Waiting for a reply`, `No longer available`.
- No generic labels: a grep for literal capitalised text nodes in `components/finder`, `pages/finder`, `pages/admin` found none (copy lives in `site.ts`).
- Mutual cards shown with a "They sent you a request" status next to the badge are correct per contract.
- Gap: the copy-freeze gate covers 5 pages, not the finder strings, so finder copy fidelity rests on `test/finder-copy.test.ts`; I did not re-diff all strings against the spec. Hence 3, not 4.
- The pip label "GENRE" alone under a lone square (feed cards) reads as a form control label until you read "0 of 1 clue agrees" above it; acceptable after R3 but still terse.

### Pillar 2: Visuals (3/4)
- Signed-out: clear focal point (headline plus tall plate), three concealed cards with swirl tops, legend tile, gate band with panel. Matches the chapter table; art families vary.
- Feed: handle in Title tier, badge, dashed rule, label/value, pips, details, footer. Anatomy matches the contract. The heavy dashed-rule + label stack makes each card tall; `align-items: start` leaves the ragged 3-column grid visible (row 1 ends at three different heights).
- Mutual vs one-way vs country-only differ by badge and status icon, but not by surface (fix 6).
- Icons: badge sprite icons are 14px and legible; the filled/half/dashed status dots are tiny next to the 14px word. [owner taste call: kept] for the shared dot icons.
- Icon-only buttons: none found; chevrons are CSS masks on 48px summaries with text.

### Pillar 3: Color (3/4)
- Hex literals in finder files: `#0e0f13` (the mutual tint base, spec-declared), `--num` teal/periwinkle/amber on `ConcealedCard.astro:66-74` (spec-declared), `--spill` values per page (spec-declared; `#678280` on `sign-in.astro:86` is ~175 degrees, outside 125-160), `#000` alpha masks (false positives), `rgb(8 8 11 / 0.85)` on `CardDialogs.astro:185` and `post.astro:244` and `.8` on `finder.css:186`. The dialog backdrop is `.8` in the spec; two files use `.85`.
- `rgb(255 255 255 / 0.12)` at `index.astro:439` is the one off-palette highlight (DESIGN.md documents .08 and .22); previously recorded P3.
- Ice use in the screenshots: primary pill, links, current sub-nav chip border, focus. The 60/30/10 split holds: the void dominates, case tiles second, ice small. No platform green.
- Deduction: the destructive/danger colour is not visible in any captured shot (no error or delete state in the final set), so that part is code-checked only.

### Pillar 4: Typography (3/4)
- Sizes used in finder scope: `--fs-heading` (preview and sign-in), the Title clamp, `--fs-body`, `--fs-caption`. Four sizes, as contracted. Weights 400 and 600 only.
- The R1 and R2 fixes landed: labels are Caption 600 tracked, controls Body 600 (visible in the screenshots: tracked uppercase labels, bold button text).
- Violation: `CardDialogs.astro:189` `1rem` at 400 (fix 1).
- `font: 600 var(--fs-body) / 1.2` and `/ 1.4` variants and Caption `/ 1.3`, `/ 1` line heights are off the 1.5 body contract but are sizing, not size/weight drift.
- Filter legend "Location" in Title size [owner taste call: kept].

### Pillar 5: Spacing (3/4)
- Most finder CSS uses `--space-*` tokens (only 3 rem-based padding/margin/gap lines surfaced by grep in finder files, plus the calc and clamp cases above).
- Off-scale items: `post.astro:264`, `index.astro:528`, `post.astro:243` (`--space-lg + 1.5rem` padding for the select chevron, defensible as a control dimension), `SignInForm.astro:119` (`+ 0.35em`, spec-declared for OTP centring).
- Visual: card gaps and panel padding are consistent in the shots; the contact panel inset (fix 2) and left-edge mismatch of footer vs container at 1440 (footer text at x=94, content at x=157; global footer frame, not finder-specific) are the visible slips.

### Pillar 6: Experience Design (3/4)
- State coverage present in code: 12 hits for `aria-busy`, `Working…`, `role="alert"`, `role="status"` across finder components, pages and scripts. Dialogs use native `<dialog>`; delete/block dialogs have safe action first; no-post and expired gates, preview empty/error variants, quota alerts, "Request declined/sent/Connected" card states all rendered or specified.
- Inbox states in `requests-pending-1440x900.png` are correct: incoming with note and Accept/Decline, outgoing with "Waiting for a reply", and "No longer available" with only Report and Block.
- Gaps: feed top weight on mobile (fix 5); only one `prefers-reduced-motion` match in finder CSS/components/pages by my grep (dialog transition and D-24 guards may live in `global.css` or scripts; not confirmed here); WebKit behaviour of datalist, dialogs and OTP autofill is an open owner check (02-QUAL02-REVIEW section 10).
- Registry audit: skipped (`components.json` absent, no third-party registries).

## Registry Safety
Skipped: shadcn not initialised.

## Files Audited
`.planning/phases/02-free-audio-twin-finder/02-UI-SPEC.md` (lines 1-460 of 765 read), `02-QUAL02-REVIEW.md`, `src/styles/finder.css`, `src/components/finder/*` (grep), `src/pages/finder/*`, `src/pages/admin/reports.astro`, `src/layouts/FinderLayout.astro`; screenshots `feed-*`, `finder-signed-out-1440x900`, `post-create-390x844`, `requests-pending-1440x900`.
