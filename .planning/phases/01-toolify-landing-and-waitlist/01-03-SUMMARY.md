---
phase: 01-toolify-landing-and-waitlist
plan: 03
subsystem: ui
tags: [astro, css, design-system, impeccable, persuade, og-image]

requires:
  - phase: 01-01
    provides: src/config/site.ts (brand, routes, legal, copy), tracer index.astro with the signup form and script, scripts/smoke.sh
provides:
  - src/styles/global.css (UI-SPEC tokens, base type, focus ring, reduced-motion and forced-colors rules, grain, .btn-primary and .btn-outline-danger, shared form-control rules)
  - src/layouts/Base.astro (head meta and OG, self-hosted font preloads, skip link, header, main, footer; props title, description, path, noindex)
  - SiteHeader and SiteFooter (non-affiliation and trademark lines first on every page)
  - Persuade-mode home page (hero, how it works, example card, privacy list, #updates panel around the unchanged signup form)
  - OrbArt twin-orb SVG art and an original 1200x630 public/og.png with its HTML source
affects: [01-04, 01-05, 01-06, phase-02]

actuals:
  tokens: 7956
  tasks: 2
  commits: 2
plan_head_before: 7751dfea7ad41cdbb84a1ab437669c9f900d1755
plan_head_after: 496404792da661fe8ed636e37fe1eb8621a78d9f

tech-stack:
  added: []
  patterns:
    - One global stylesheet of CSS custom properties; page-specific rules in scoped style blocks
    - Icons as a three-symbol inline SVG sprite in index.astro, referenced with use (no icon component, no package)
    - Font preloads via ?url imports of the same fontsource files the CSS references, so hashed URLs match

key-files:
  created:
    - src/styles/global.css
    - src/layouts/Base.astro
    - src/components/SiteHeader.astro
    - src/components/SiteFooter.astro
    - src/components/OrbArt.astro
    - scripts/og-image.html
    - public/og.png
  modified:
    - src/pages/index.astro

key-decisions:
  - "Icons live in a three-symbol sprite inside index.astro instead of an Icon component, keeping the file list to the plan and the repo at three icons so far"
  - "Grain is a body overlay at 6% opacity, absolutely positioned (not fixed), pointer-events none, hidden under forced-colors"
  - "Footer contact line splits copy.footer.contact on legal.contactEmail so the address becomes a mailto link without inlining copy"
  - "Hero overflow-x is clipped so the blurred art can bleed without causing horizontal scroll; the 320px H1 needed no overflow-wrap fallback"

patterns-established:
  - "Shared classes for later plans: .container, .section, .stack, .panel, .caption, .label, .tap, .btn, .btn-primary, .btn-outline-danger"

requirements-completed: [HOME-01, BRAND-01]

coverage:
  - id: D1
    description: "Base layout renders skip link, header wordmark and the footer band with the non-affiliation and trademark lines first on every page"
    requirement: BRAND-01
    verification:
      - kind: other
        ref: "npm run build && grep 'Not affiliated with or endorsed by Spotify AB.' dist/client/index.html"
        status: pass
    human_judgment: false
  - id: D2
    description: "Home page explains the Audio Twin finder: one h1, amber CTA to /finder, three steps, labelled example card, four-point privacy list, #updates with the working form"
    requirement: HOME-01
    verification:
      - kind: other
        ref: "HOME OK python check over dist/client/index.html plus bash scripts/smoke.sh"
        status: pass
    human_judgment: false
  - id: D3
    description: "Visual quality of the landing page (hero art, rhythm, Persuade tone) and the keyboard focus ring and skip link as painted"
    verification: []
    human_judgment: true
    rationale: "Orca's embedded browser could not paint a frame in this session, so focus-visible rendering was not observed; layout was reviewed from impeccable shots at 320 and 1280 only"
  - id: D4
    description: "public/og.png is an original 1200x630 render from CSS/SVG with no references/ content"
    requirement: BRAND-01
    verification:
      - kind: other
        ref: "PNG header read gives (1200, 630); git ls-files references prints nothing"
        status: pass
    human_judgment: false

duration: 14min
completed: 2026-12-04
status: complete
---

# Phase 1 Plan 03: Landing Page Shell and Home Sections Summary

**Toolify landing page in the UI-SPEC identity: token-driven global CSS, a Base layout with a non-affiliation footer on every page, a Persuade-mode home page with twin-orb art, and an original 1200x630 share image, with signup still working.**

## Performance

- **Duration:** about 14 min
- **Completed:** 2026-12-04
- **Tasks:** 2 of 2
- **Files:** 8 (7 created, 1 modified)

## Accomplishments

- Design tokens from UI-SPEC (colours, 4 to 64 px spacing, radii, four type sizes, two weights, containers), a 3px aqua focus ring with 2px offset, reduced-motion and forced-colors blocks, static grain, and the amber and coral-outline pill buttons that Plans 01-04 and 01-05 reuse.
- `Base.astro` with canonical, theme-color, OG and Twitter tags, optional noindex, and two latin woff2 preloads whose hashed URLs match the CSS. No request goes to a third-party font host; Turnstile remains the only third-party origin.
- Home sections in UI-SPEC order, every string from `copy`: hero (single Display h1, CTA to `/finder`, aria-hidden OrbArt), three numbered steps, one example card (chip, dl rows with icon plus visible status text, caption, no avatar or name), four trust points, and `#updates` holding the existing form block with only classes added.
- `scripts/og-image.html` and `public/og.png`, drawn from scratch (rings, blobs, Unbounded wordmark and tagline).

## Task Commits

1. **Task 1: Branded shell** - `a60f01f` (feat)
2. **Task 2: Home sections, OrbArt, OG image** - `4964047` (feat)

## Verification

- `npm run check`: 0 errors. `npm run build`: passes. SHELL OK and HOME OK commands pass.
- `bash scripts/smoke.sh`: SMOKE OK after each task. `npx vitest run`: 49 passed.
- Acceptance greps: `#5CE1E6` in global.css 2, `prefers-reduced-motion` 1, `forced-colors` 1, `googleapis` in the built home 0, `SiteFooter` in Base 2, `aria-hidden="true"` in OrbArt 1, `aria-labelledby` in index.astro 4, `git ls-files references` empty.
- `impeccable shot` of `/` at 320x800 and 1280x900 reviewed (`/tmp/toolify-01-03-shots`). At 320px the H1 "Audio" does not clip, steps stack, example rows wrap value under label, footer links wrap, and the page does not scroll horizontally (scrollWidth equals clientWidth). The 320px render stands in for 400% zoom.
- Impeccable `detect` on the served page and on `src`: no findings. The CLI has no `critique` subcommand (it is an agent reference), so the critique was an inline review of the shots; no changes resulted beyond the hero overflow clip.
- Loaded fonts in the browser are the two self-hosted variable fonts; the only non-local host requested is `challenges.cloudflare.com`.

## Deviations from Plan

### Auto-fixed Issues

**1. [Rule 3 - Blocking] OG render fell back from Orca's browser to `impeccable shot`**
- **Found during:** Task 2
- **Issue:** Orca's browser tab loaded the page at 1200x630 but `screenshot` failed twice with "the browser page did not draw a frame".
- **Fix:** Served the repo root with `python3 -m http.server --bind 127.0.0.1` (stopped by PID) and captured the 1200x630 viewport with `impeccable shot`. The PNG header reads exactly 1200x630, so no PIL crop was needed.
- **Files modified:** public/og.png
- **Commit:** 4964047

**2. [Rule 1 - Bug] OG art clipped at the SVG box edge**
- **Found during:** Task 2
- **Issue:** First render showed a hard vertical edge where the blurred blob met the SVG boundary.
- **Fix:** `overflow: visible` on the art element and re-render.
- **Files modified:** scripts/og-image.html, public/og.png
- **Commit:** 4964047

**Total deviations:** 2 auto-fixed. **Impact:** none on scope; the OG tool path differs from the plan text only.

### Not completed as written

- The plan asked to confirm the footer, focus ring and skip link in Orca's browser. The browser could not paint, and Tab key events did not move focus there, so the focus-visible ring and skip-link reveal were not observed. The footer was confirmed in the shots. The CSS follows the contract (`:focus-visible` 3px `#5CE1E6`, 2px offset; skip link clips until focused). Flagged as human judgment (coverage D3) for the phase-end `impeccable shot` review.
- `get_risk` and `get_change_risk` Repowise tools were not exposed in this agent session, so they were not run. `.claude/CLAUDE.md` says the index is already stale at HEAD.

## Authentication Gates

None.

## Known Stubs

None. The hero CTA targets `/finder`, which does not exist until Phase 2 (D-06, recorded deploy gate); it is intentional, not a stub in this plan.

## Threat Flags

None. No new endpoint, auth path or trust boundary; fonts are self-hosted and all copy renders through Astro's escaping (T-01-13, T-01-14 mitigated). No packages were added (T-01-SC).

## Issues Encountered

None beyond the deviations above. The user's uncommitted files (`.codex/hooks.json`, `.gitignore`, skills, agents, CLAUDE files, `.mwgrc`, `skills-lock.json`) were not staged.

## Next Phase Readiness

Ready for 01-04: Base, global.css, `.panel`, `.btn-primary`, the form-control rules and the `#signup-panel` slot are in place for the SignupForm component. 01-05 can reuse `.btn-outline-danger` and `noindex` on Base.

## Self-Check: PASSED

- Files present: global.css, Base.astro, SiteHeader.astro, SiteFooter.astro, OrbArt.astro, og-image.html, og.png, index.astro.
- Commits `a60f01f` and `4964047` are ancestors of HEAD.
