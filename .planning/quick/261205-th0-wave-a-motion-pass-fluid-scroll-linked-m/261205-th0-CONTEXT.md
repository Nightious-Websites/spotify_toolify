# Quick Task 261205-th0: Wave A motion pass (fluid, scroll-linked motion on the home) - Context

**Gathered:** 2026-12-05
**Status:** Ready for planning
**Mode:** autonomous (config `mode: yolo`; gray areas resolved by the orchestrator and recorded here)

<domain>
## Task Boundary

Give the approved Wave A home (`/`, after quick 261205-q4k) fluid motion so it matches the Wrapped story-card vibe. Owner, verbatim (2026-12-05):
> "this looks good! i think the last part is some animations, and then you'll be all good, the page feels rather static, i think to match wit hte vibe it should feel very fluid"

01.2-CONTEXT D-24 records this and supersedes the UI-SPEC Motion Contract's "one authored moment" craft floor. In scope: `src/pages/index.astro` scoped styles, `src/styles/global.css` motion block, any small bundled script in `src/scripts/` if CSS alone cannot do it, the UI-SPEC Motion Contract, and motion evidence. Out of scope: Wave B routes, copy, frozen files, layout or art changes.
</domain>

<decisions>
## Implementation Decisions

### Motion character
- "Fluid" means liquid and continuous, like the swirl art itself: the swirls slowly drift, morph and shift hue as you move down the page; the hero colour field breathes; plates and story cards settle into place with soft depth; nothing snaps, bounces or flashes.
- One motion language across the page (the same slow, decelerating curves and long ranges), varied in what moves per section, so it never reads as one identical entrance repeated on every section.

### Driver: scroll-linked first (WCAG 2.2.2)
- Prefer scroll-driven animations (`animation-timeline: view()` / `scroll()`, named `view-timeline`s): motion happens only while the visitor scrolls, so it is not auto-playing content and WCAG 2.2.2 is not engaged, and no pause control or new copy is needed.
- A time-based effect is allowed only if it ends within 5 s of starting (for example a one-shot hero entrance or field bloom on load). No infinite loops. A loop would need a pause control, which is new copy and goes to the owner: do not add one.
- Pointer-driven effects (hover tilt or sheen on cards, plates) are allowed if subtle and not spatially large; never required to read anything.

### Candidates (Claude's discretion, pick a coherent set, not all)
- Swirl images (story-card swirls, opener cards, the `sw-pearl` and `sw-ember` bands): slow scroll-linked drift via `object-position`/`translate`/`scale` inside their clipped frames, optionally a gentle `filter: hue-rotate()` shift kept small enough that no crop turns platform green (hue 125-160) at any frame.
- Hero CSS field: its radial-gradient centres drift with scroll (registered custom properties via `@property` animated on a scroll timeline), plus at most one one-shot bloom under 5 s on load. The field is not an LCP candidate; the h1 and the cover image must not animate.
- Plates, story cards, opener cards: scroll-linked settle (small `translate` plus opacity or scale) as they enter; parallax depth between the three hero plates is allowed only below the fold or if it never moves `ev-cover` (the LCP image).
- Receipt print stays (now one motion among several, consistent curves); keep the shipped ranges unless the new language needs them retuned; the owner's pending easing confirmation is folded into this pass (record the final curve).
- Bands: the two bands move differently (drift direction or rate), which also helps them not read as stripes at 390.

### Hard rules
- Everything at rest and fully visible under `prefers-reduced-motion: reduce`, and for browsers without scroll-driven animation support (start states only inside `@supports` plus `@media (prefers-reduced-motion: no-preference)`).
- Compositor-friendly properties only (transform/translate/scale/rotate, opacity, filter on small elements); no layout-affecting animation; CLS stays 0 (the existing exact-zero flake aside); never animate or delay the LCP element (`ev-cover` or the masthead h1).
- `glass-scroll.cjs` (4x CPU, no long frames) must stay green. Glass elements and their ancestors never get transform, opacity or filter (backdrop rule); animate only children or siblings.
- CSP: stylesheet and bundled scripts only; no inline style or script; no `will-change` except where measured necessary and scoped.
- No copy change; copy-freeze passes unchanged. Frozen files untouched.

### Evidence and review
- Use `scripts/motion-capture.cjs` and `scripts/motion-film.py` (promoted in Plan 08) to capture normal and reduced pairs for each moving group (hero field, a story card, an opener card, each band, the receipt), plus 390 scroll frames. Captures must be taken after the final build.
- After the executor, the orchestrator runs `impeccable-motion-reviewer` on the captures (verdict `pass` expected; one fix round if `fix`).

### Claude's Discretion
- The exact effect set, ranges, curves and rates; whether a small script is needed (prefer none).
</decisions>

<specifics>
## Specific Ideas

- The swirl reference cards themselves are animated GIFs in places (`references/listener_experience/*.gif`, for example `intro_440bff61c9.gif`, `Sound_Status_*.gif`): the planner or executor may look at them for the motion feel (slow liquid morph), never ship them.
- Keep it calm: long ranges, low amplitude. Fluid, not busy.
</specifics>

<canonical_refs>
## Canonical References

- `.planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-CONTEXT.md` (D-24 and the 2026-12-05 amendments)
- `.planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-UI-SPEC.md` § Motion Contract (to be rewritten for D-24)
- `.impeccable/review/v3/a/motion.md`, `motion-recheck.md` (prior motion findings)
- `.claude/skills/impeccable/reference/animate.md`, `craft-floor.md`
- `scripts/glass-scroll.cjs`, `scripts/glass-layout.cjs`, `scripts/motion-capture.cjs`, `scripts/motion-film.py`
</canonical_refs>
