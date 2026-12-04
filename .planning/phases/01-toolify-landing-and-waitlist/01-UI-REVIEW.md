# Phase 1 — UI Review

**Audited:** 2026-12-04
**Baseline:** 01-UI-SPEC.md (approved 2026-12-03)
**Screenshots:** Not captured by this audit (Orca browser cannot paint). Used existing full-page shots at 320px and 1280px in `/tmp/toolify-phase-01-shots/{home,remove,privacy,terms,notfound}/`. I viewed home (both widths), remove 320, privacy 1280 and 404 1280. I did not open terms or the other remaining shots; they share the LegalPage layout.
**Interaction captures:** off (not run; interaction findings are code-derived)

---

## Pillar Scores

| Pillar | Score | Key Finding |
|--------|-------|-------------|
| 1. Copywriting | 3/4 | Copy matches the contract; hero CTA points at `/finder`, which does not exist yet |
| 2. Visuals | 3/4 | Strong focal point and clear hierarchy; clipped hero blob, dead Turnstile gap, lopsided legal layout |
| 3. Color | 2/4 | Amber leaks onto DraftNote (9 times on privacy), outside the contract's exhaustive accent list |
| 4. Typography | 3/4 | Exactly 4 sizes and 2 weights, all in rem; only small deviations |
| 5. Spacing | 3/4 | Tokens used throughout; chip padding and the 128px section rhythm deviate |
| 6. Experience Design | 2/4 | Success state likely never hides the form (CSS beats `hidden`); live behaviour unverified |

**Overall: 16/24**

---

## Top Priority Fixes

1. **BLOCKER (code-derived, not seen rendered): the form body will not hide on success.** `src/styles/global.css:323-327` sets `[data-form-body]{display:flex}`. `src/scripts/form.ts:143` hides it with `body.hidden = true`. An author `display` rule beats the UA `[hidden]{display:none}`, and no `[hidden]` override exists anywhere in `src/`. Result: after a successful signup or removal the form stays visible next to the success panel, and the contract's "form is gone, resubmission impossible" is broken. Fix: add `[hidden]{display:none !important}` to global.css, or change the rule to `[data-form-body]:not([hidden])`. Check it live in a browser. Plan 04's summary claims this was tested, so the rule may have been added after that test.
2. **WARNING: accent used outside its reserved list.** `src/components/DraftNote.astro:154` (border) and `:162` (icon stroke) use `var(--accent)`. UI-SPEC Color lists three accent uses, "exhaustive": primary buttons, the checkbox, and the agrees icon. Nine amber callouts stack down the privacy page and compete with the real CTA colour. Fix: use `--text-2` or `--control-border` for the border and icon. Keep the callout readable by its text and icon shape.
3. **WARNING: hero art has a hard vertical edge at 1280px.** The blurred blob is cut flat at about x=1137 in `home/1280x900-full.png`. Cause: `overflow-x: clip` on `.hero` (`src/pages/index.astro:142`) clips the SVG's `overflow: visible` blur (`OrbArt.astro:44`). Fix: add inline padding to the art box, or enlarge the blur filter region and keep the ellipse inside the viewBox. Remove the clip if the 320px check allows.
4. **WARNING: empty Turnstile slot reads as a layout hole.** Both forms show about 110px of void above the button (65px slot plus 24px gaps on each side; see `remove/320x800-full.png` and the home signup panel). With `interaction-only` the widget stays invisible for most users, so this is permanent dead space. Fix: keep CLS 0 but drop the extra flex gap around the empty slot. For example, give `.turnstile-slot` a negative margin or `:empty` styling, then let the widget grow into it.
5. **WARNING: hero CTA is a dead end.** `routes.finder` (`/finder`) renders the 404 page until Phase 2 ships. This is the known deploy blocker and is accepted in the spec. Keep it on the release checklist.
6. **WARNING: legal pages are left-heavy at 1280px.** The 65ch panel sits left with about 45% blank space on the right (`privacy/1280x900-full.png`, `LegalPage.astro:257-260`). Nothing in the contract centres it, but the page looks unfinished. Fix: add `margin-inline: auto`, or keep it left-aligned deliberately and balance it with a side table of contents.
7. **MINOR: chip padding differs from the contract.** `index.astro:130` uses `--space-xs` (4px) block padding. The spec says the chip padding-block is sm (8px).
8. **MINOR: section rhythm is 128px on desktop.** Adjacent sections get 64px plus 64px, as the spec describes. Between the hero and "How it works" it looks like a gap rather than a pause. Optional: use `padding-block-start` only, between sections.
9. **MINOR: draft callout repeats under all 9 privacy headings.** This is per spec (D-07), but it adds noise. Consider one callout at the top once counsel review is near.

---

## Detailed Findings

### Pillar 1: Copywriting (3/4)
- Strings in the shots match the contract for hero, steps, example card, trust list, signup, remove, footer and 404. Copy lives in `src/config/site.ts`; components contain no inline strings.
- Button labels are specific ("Join the list", "Remove my email", "Back to Toolify"). No generic Submit, OK or Cancel in the UI.
- Footer shows the literal placeholder `© 2026 {CONTROLLER}` and legal pages show `{CONTROLLER}` in running text. Expected while `legal.reviewed` is false, but it is visible to anyone who loads the page. It is a deploy blocker, not a UI bug.
- Hero CTA targets a non-existent route (see fix 5).
- Error copy and success copy were not seen rendered. Only the code paths were checked (`form.ts:57-58`, `126-135`), and they map to the contract's keys.

### Pillar 2: Visuals (3/4)
- Focal point is clear. At 1280px the Display H1 with the twin-orb art leads, and the single amber CTA sits directly under the H1 block. At 320px the art falls below the text, as specified.
- Aesthetic fits `references/`: near-black grainy base, lavender Unbounded headings, ring motif, charcoal 24px cards, pill buttons.
- Hierarchy through weight and colour works (label over value in the example card; status has icon plus text).
- Defects: clipped blob (fix 3), dead Turnstile gap (fix 4), legal layout imbalance (fix 6).
- Hero art is `aria-hidden` (`OrbArt.astro:6`). Icons in the example and trust list are `aria-hidden` and paired with text. Icon-only controls: none.
- At 320px the footer "Remove my email" link wraps alone onto its own line, which leaves a ragged footer. This is harmless.

### Pillar 3: Color (2/4)
- Dominant and secondary surfaces follow the 60/30/10 split: ink page, surface panels and footer, hairlines.
- Hardcoded hex values appear in `global.css` `:root` only, where they define tokens. None in components (checked `Base.astro`, OrbArt uses tokens). Good.
- Accent (`--accent`) appears on: the hero CTA, signup submit, 404 button (`btn-primary`), the checkbox (`accent-color`), the agrees icon (`index.astro:264`), and DraftNote (border and icon). The 404 button is spec'd ("primary-style button"). The DraftNote use is not in the list (fix 2).
- Lavender is used for headings, links and trust-list check icons (`index.astro:287`); the contract limits it to H1, H2 and link text. The trust-list checks should be `--text-2`. Minor, but worth fixing together with fix 2.
- Coral appears only on the remove button and errors. Matches.
- Not verified: contrast of each pair (taken from the contract, not measured), forced-colors rendering.

### Pillar 4: Typography (3/4)
- Sizes: 0.875, 1, 1.75, 3 rem only (`global.css:40-43`). Weights: 400 and 700 only. Matches the contract.
- One H1 per page; `text-wrap: balance` on headings and `pretty` on paragraphs. Letter-spacing -0.01em on Display and Heading.
- At 320px the Display H1 wraps to three lines ("Look / for your / Audio Twin") with no clipping. This satisfies the E4 backstop at 320px.
- `.display` overrides the `h1` rule by class specificity. This works but depends on the class being present. Home is the only user.
- The label style for field labels is declared at `global.css:279-283` and a checkbox-label override at `:306`. The consent label is 16px/400, which the contract allows (body).
- Not verified: 400% zoom reflow (rem sizing and wrap-friendly flex suggest it will pass).

### Pillar 5: Spacing (3/4)
- All spacing values come from the token set. Declared exceptions (65px, 20px, 360px, 64px) match the contract's "dimensions, not spacing" list.
- Panel padding 24px, then 32px at 768px; gutters 16/24/32. Matches.
- Chip padding-block 4px vs the contract's 8px (fix 7).
- Hero text gap and `gap: var(--space-2xl)` sections look consistent in the shots.
- 48px minimum targets are set on `.btn`, `input`, `.tap` and the consent label. The checkbox itself is 20px inside a 48px row, as allowed.

### Pillar 6: Experience Design (2/4)
- Strengths in code: native form with `novalidate`, own validation, `aria-invalid` and `aria-describedby` management (`form.ts:44-52`), alert region present at load (`FormStatus.astro:131`), `aria-busy` plus `aria-disabled` rather than `disabled`, double-submit guard (`form.ts:106`), 10s timeout mapped to network error, widget reset after each response, focus to first invalid field or alert, compact Turnstile at narrow widths (`form.ts:77`). No destructive confirm on removal, per contract.
- Blocker: success-state hide bug (fix 1).
- Turnstile failure and expiry callbacks show the alert without moving focus (`form.ts:84,87,91`). That is acceptable (not a submit result), but a screen-reader user hears it only through the live region.
- `role="alert"` also carries `tabindex="-1"`, and the success `role="status"` wrapper starts `hidden`. Hidden-then-revealed live regions are announced inconsistently; the focus move to the heading covers it.
- `@media (scripting: none)` hides the form body and the `<noscript>` message shows. Unverified in a browser.
- Loading, empty, error and success are all designed in the contract; none were seen rendered.

---

## Could not be verified
- Focus-ring paint (aqua 3px, 2px offset) on ink and surface; only the CSS (`global.css:176-179`) was read.
- 400% zoom reflow and text-spacing overrides.
- JS-off behaviour (`scripting: none` rule and `<noscript>` text).
- Screen-reader output (alerts, status, success focus).
- Live Turnstile widget: render size, 320px fit, interaction-only escalation, token flow.
- Any rendered form state (invalid, busy, error, success), including whether fix 1 actually occurs.
- Colour contrast values (contract figures were not measured).
- Terms page and the remaining shots, plus the 1280px remove page.
- Registry audit: skipped (no `components.json`).

## Files Audited
- `src/pages/index.astro`, `src/pages/404.astro`
- `src/components/` (SignupForm, RemoveForm, TurnstileField, FormStatus, DraftNote, OrbArt, SiteHeader, SiteFooter)
- `src/layouts/LegalPage.astro`
- `src/styles/global.css`, `src/scripts/form.ts`
- Contract and summaries: `01-UI-SPEC.md`, `01-0*-SUMMARY.md` (grepped for success-state test claims)
- Shots: home 320 and 1280, remove 320, privacy 1280, 404 1280
