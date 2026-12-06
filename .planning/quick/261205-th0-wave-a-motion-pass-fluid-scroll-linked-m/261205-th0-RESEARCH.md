# Quick Task 261205-th0: Wave A motion pass - Research

**Researched:** 2026-12-05
**Domain:** CSS scroll-driven animation (Astro, Cloudflare Workers, CSP `style-src 'self'`, `script-src 'self'`)
**Confidence:** HIGH on gates, CSP and measured numbers (read or run this session). MEDIUM on Safari and Firefox behaviour (support dates come from the modern-web-guidance guide, no browser run).

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions
**Motion character**
- "Fluid" means liquid and continuous, like the swirl art itself: the swirls slowly drift, morph and shift hue as you move down the page; the hero colour field breathes; plates and story cards settle into place with soft depth; nothing snaps, bounces or flashes.
- One motion language across the page (the same slow, decelerating curves and long ranges), varied in what moves per section, so it never reads as one identical entrance repeated on every section.

**Driver: scroll-linked first (WCAG 2.2.2)**
- Prefer scroll-driven animations (`animation-timeline: view()` / `scroll()`, named `view-timeline`s): motion happens only while the visitor scrolls, so it is not auto-playing content and WCAG 2.2.2 is not engaged, and no pause control or new copy is needed.
- A time-based effect is allowed only if it ends within 5 s of starting (for example a one-shot hero entrance or field bloom on load). No infinite loops. A loop would need a pause control, which is new copy and goes to the owner: do not add one.
- Pointer-driven effects (hover tilt or sheen on cards, plates) are allowed if subtle and not spatially large; never required to read anything.

**Hard rules**
- Everything at rest and fully visible under `prefers-reduced-motion: reduce`, and for browsers without scroll-driven animation support (start states only inside `@supports` plus `@media (prefers-reduced-motion: no-preference)`).
- Compositor-friendly properties only (transform/translate/scale/rotate, opacity, filter on small elements); no layout-affecting animation; CLS stays 0 (the existing exact-zero flake aside); never animate or delay the LCP element (`ev-cover` or the masthead h1).
- `glass-scroll.cjs` (4x CPU, no long frames) must stay green. Glass elements and their ancestors never get transform, opacity or filter (backdrop rule); animate only children or siblings.
- CSP: stylesheet and bundled scripts only; no inline style or script; no `will-change` except where measured necessary and scoped.
- No copy change; copy-freeze passes unchanged. Frozen files untouched.

**Evidence and review**
- Use `scripts/motion-capture.cjs` and `scripts/motion-film.py` (promoted in Plan 08) to capture normal and reduced pairs for each moving group (hero field, a story card, an opener card, each band, the receipt), plus 390 scroll frames. Captures must be taken after the final build.
- After the executor, the orchestrator runs `impeccable-motion-reviewer` on the captures (verdict `pass` expected; one fix round if `fix`).

### Claude's Discretion
- The exact effect set, ranges, curves and rates; whether a small script is needed (prefer none).
- Candidates (pick a coherent set, not all): swirl drift via `object-position`/`translate`/`scale` inside clipped frames with an optional small `hue-rotate()` (no crop may turn platform green, hue 125-160, at any frame); hero CSS field centres drifting via `@property` on a scroll timeline plus at most one one-shot bloom under 5 s; scroll-linked settle for plates, story cards, opener cards (parallax between the three hero plates only below the fold or if it never moves `ev-cover`); receipt print stays, easing confirmation folded in (record the final curve); the two bands move differently.

### Deferred Ideas (OUT OF SCOPE)
None listed. Task Boundary excludes Wave B routes, copy, frozen files, layout or art changes.
</user_constraints>

## Summary

Everything CONTEXT asks for is doable in plain CSS under the current CSP, with no script and no new dependency. I prototyped the three risky pieces in headless Chromium 156 behind a server that sends the repo's CSP (`default-src 'self'; script-src 'self'; style-src 'self'`). The test stylesheet loaded with 0 CSP violations. A mixed animation list (a time-based bloom plus a `scroll(root)` `@property` drift on one pseudo-element) worked. Under `reduce`, `document.getAnimations()` was empty. A one-shot bloom was `finished` by 5.5 s and left 0 running time-based animations.

Four findings change the plan, and CONTEXT does not anticipate any of them:
1. The stripes gate reads `getBoundingClientRect()` of `<img>`s at scroll 0 with motion on, so a scale above 1 on a plate image can flip it to "full-bleed" and fail.
2. The depth shots in glass-layout also run with motion on (`reduced: false`). Only glass-contrast runs reduced, so it never sees an animated state.
3. `check-glass-css.sh` greps `src/` for the literal text `will-change` (comments included) and for `.drift`, so no class, selector or keyframes may be named `drift*` or `field-drift`.
4. WCAG 2.2.2: scroll-linked motion has no autonomous duration, so the 5 s clause cannot apply to it. W3C does count "scrolling an element into view" as an indirect start, so any time-based effect fired by scroll would need to stay under 5 s. Use only scroll-linked effects, plus the one load bloom.

**Primary recommendation:** Ship five motions, all inside the existing `@media (prefers-reduced-motion: no-preference) { @supports ((animation-timeline: view()) and (animation-range: entry)) {...} }` block, each at identity or at its designed pose where the gates look.

1. Hero field: a 2.4 s load bloom plus an `@property` centre drift on `scroll(root)`.
2. Swirl `<img>`s in cards and openers: translate and scale with a ±12° hue shift, on an anonymous `view()`.
3. The two bands: `translate`/`scale` only, different axis and rate, no hue shift.
4. Plates below the fold, and the story-card numbers: a small translate settle.
5. The receipt print stays as shipped (linear).

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary | Rationale |
|---|---|---|---|
| Scroll-linked drift, settle, hue shift | Browser (CSS animation engine) | none | Declarative `animation-timeline`; no JS, no server |
| Static CSS delivery under CSP | CDN / Static (Worker assets, `public/_headers`) | none | `style-src 'self'` allows only the bundled stylesheet |
| Gate evidence | Local headless Chromium scripts | none | `scripts/*.cjs` |

## Standard Stack

No packages. CSS only: `animation-timeline: view()` / `scroll(root)`, `animation-range`, `@property`, individual transform properties (`translate`, `scale`), `filter: hue-rotate()`, `opacity`. Package Legitimacy Audit: no packages are installed, so the audit is not applicable. Do not add `scroll-timeline-polyfill`; the guide says it is incomplete [VERIFIED: modern-web-guidance `parallax-scroll-effects`, "DO NOT use the `scroll-timeline-polyfill` package"].

## 1. Browser support and fallback

| Feature | Chromium | Safari/WebKit | Firefox | Source |
|---|---|---|---|---|
| `animation-timeline` `view()`/`scroll()`, named `view-timeline`, `animation-range` | 115 (Jul 2023) | 26 (Sep 2025) | 159 (Oct 2026) | [VERIFIED: modern-web-guidance guides `parallax-scroll-effects`, `scroll-entry-exit-effects`: "Baseline since 2026-10-27. Supported by: Chrome 115 (Jul 2023), Edge 115 (Jul 2023), Firefox 159 (Oct 2026), and Safari 26 (Sep 2025)"] |
| `@property` | all three engines | | | [CITED: web.dev/blog/at-property-baseline, "Baseline Newly available on July 9, 2024"] |
| `@property` animated on a scroll timeline | Run in Chromium 156: `--hf-x1` read back `24.963%` mid-range and `30%` at the end | [ASSUMED] works (interpolation is engine-generic) | [ASSUMED] | [VERIFIED: prototype this session] |

- The repo's guard `@supports ((animation-timeline: view()) and (animation-range: entry))` is exactly what the guide prescribes, and the `entry` half filters partial implementations [VERIFIED: guide text, "The `(animation-range: entry)` check **MUST** be included"].
- Fallback is nothing. Firefox older than 159 and Safari older than 26 fail the `@supports` test, no start state exists, and the page renders at rest. The guide says to skip the fallback for decorative effects: "opt for Progressive Enhancement and **DO NOT** provide a fallback" [VERIFIED: guide].
- The `.mwgrc` baseline is `newly`, so do not add an `@supports not` branch.
- Put `@property` and the bloom keyframes inside the same `@supports` block, so nothing about motion exists outside it. `@property` nested in `@media` and `@supports` registered correctly in the prototype.

## 2. Recipes (all verified to parse and run under the CSP unless marked)

Naming: Astro scopes `@keyframes` names in `<style>`, but the existing `print-row` works, so keep keyframes in the page `<style>`. Swirl `<img>`s are rendered inside `Field`, so the selector needs `:global(...)`, as the repo already does: `.card :global(picture.field.card-art)`. Avoid names starting `drift` (see Pitfall 1).

**A. Hero field: bloom plus drift (one pseudo-element, `.ch-hero::before`)**

At-rest gradient with fallbacks, so it also renders without registration:
```css
radial-gradient(ellipse 52% 34% at var(--hf-x1, 22%) var(--hf-y1, 76%), var(--hf-teal), transparent 72%),
radial-gradient(ellipse 50% 36% at var(--hf-x2, 70%) var(--hf-y2, 72%), var(--hf-iris), transparent 72%),
radial-gradient(ellipse 36% 24% at var(--hf-x3, 48%) var(--hf-y3, 90%), var(--hf-coral), transparent 70%)
```
Inside the motion block:
```css
@property --hf-x1 { syntax: '<percentage>'; inherits: false; initial-value: 22%; }  /* repeat for y1 76%, x2 70%, y2 72%, x3 48%, y3 90% */
@keyframes field-bloom { from { opacity: 0; scale: 0.94; } }
@keyframes field-breathe { to { --hf-x1: 30%; --hf-y1: 79%; --hf-x2: 62%; --hf-y2: 75%; --hf-x3: 56%; --hf-y3: 92%; } }
.ch-hero::before {
  animation: field-bloom 2.4s cubic-bezier(0.16, 1, 0.3, 1) both, field-breathe linear both;
  animation-timeline: auto, scroll(root);   /* after the shorthand, or it is reset */
  animation-range: normal, 0px 90vh;
}
```
- Bloom is `opacity` plus `scale`, so compositor-only. The drift animates registered custom properties, which repaint that one layer. See pitfall 5 for the measurement.
- Total bloom time is 2.4 s with no delay. That is under the 5 s WCAG line and finishes before the gates' rests (5.5 s in glass-layout, 4.2 s in motion-capture).
- Verified in the prototype: bloom `finished` at 5.5 s, 0 running time-based animations, `breathe` progress 0 at scroll 0, 0.37 at 300 px, 1 at 810 px (90vh of 900).
- Y drift goes down only (+3 to +4 points). Measured text positions in the built page: at 1440, deck 346 to 445 px, CTA 477 to 525 px and note 541 to 558 px against a 1110 px hero. At 390 the note sits at 47% of a 991 px hero. The teal gradient's top edge is about 51% of hero height at rest (76% minus 34% x 0.72). Any upward drift moves colour toward the note and deck, where the contrast gate (which never sees animation) cannot catch it.
- Hue is unchanged: the field colours stay teal 183°, periwinkle and coral, so nothing can drift into 125-160.
- `.ch-hero::after` (the grain, `mix-blend-mode: overlay`) is not animated.

**B. Swirl drift inside a clipped frame (story cards, opener arts): the "identity at centre" pose**

The frames are already `overflow: clip` [VERIFIED: src/components/Field.astro:42 `/* clip, not hidden: a scroll container would capture the view() timelines of descendants. */`]. `overflow: hidden` on any ancestor would capture the timeline and freeze the effect at start, so `grep` for it before adding any wrapper. Today only `.sprite` and `.skip-link:not(:focus)` use `hidden`, and neither wraps content.
```css
@keyframes swirl-pan {
  from { translate: -4% 3%; scale: 1.12; filter: hue-rotate(-12deg); }
  50%  { translate: 0 0;    scale: 1;    filter: hue-rotate(0deg); }
  to   { translate: 4% -3%; scale: 1.12; filter: hue-rotate(12deg); }
}
.card :global(picture.field img), .opener-art :global(picture.field img) {
  animation: swirl-pan linear both;
  animation-timeline: view();            /* anonymous: the img box equals the picture box */
  animation-range: cover 0% cover 100%;
}
```
- Overscan rule: at scale s the safe translate is at most (s-1)/2 per axis (6% at 1.12). The keyframes keep translate at or below 4% x |2t-1| against an allowance of 6% x |2t-1|, so every intermediate pose is in-bounds. If you raise the scale or translate amplitude, keep that inequality.
- The crop is exactly the approved art when the card is centred in the viewport (cover 50%). Verified in the prototype that cover 50% is the element centred in the viewport (progress 0.5 at the centred scroll position). Reduced-motion and unsupported browsers also show the approved crop.
- The animated element is the `<img>`, never the `.tile`, the `picture`, or any glass surface.
- The card numbers keep their sampled colours (`--num`, e.g. `#51c4cc`). A 12° shift in the swirl is too small to need a colour change.

**C. Hue-shift safe range (measured with PIL, CSS `hue-rotate` matrix, gate thresholds S > 0.45, V > 0.35, hue 125-160)**

Green share of the whole crop at each rotation, in percent (step 5° between -40° and +40°; only the interesting entries shown):

| Crop | -25° | -20° to +15° | +20° | +25° | +30° |
|---|---|---|---|---|---|
| sw-ink-480 | 1.65 | 0.00 | 0.00 | 0.00 | 0.00 |
| sw-iris-top-480 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| sw-dusk-480 | 0.00 | 0.00 | 0.00 | 0.60 | 1.81 |
| sw-echo-480 | 0.00 | 0.00 | 0.02 | 0.48 | 1.69 |
| sw-reverb-480 | 0.00 | 0.00 | 0.04 | 1.00 | 3.02 |
| sw-pearl-1600 | 0.00 | 0.00 | 0.00 | 0.99 | 3.96 |
| sw-ember-1600 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |

- Every crop has 0.00% green at 0° [VERIFIED: PIL run this session over `public/art/sw-*-480.webp`, `sw-pearl-1600.webp`, `sw-ember-1600.webp`, thumbnailed to 96 px].
- Gate definition: [VERIFIED: scripts/lib/browser.cjs:110 `// Platform-green pixels: hue 125-160 degrees, S > 0.45, V > 0.35 (D-07).`] and [VERIFIED: scripts/glass-contrast.cjs:12 `const GREEN_MAX = 0.015; // D-07`], that is 1.5% per glass surface.
- ink fails first on the negative side (-25° gives 1.65%, above 1.5%). dusk, echo, reverb and pearl cross 1.5% between +25° and +30°.
- **Safe range: ±12°.** That keeps at least 13° of margin on the near side (ink at -25°) and about 13° on the positive side. Never exceed ±15° on any crop.
- Do not hue-shift the bands: it is not needed for "bands move differently", and in the A/B run at 4x CPU a hue-rotate on both 1440x448 bands moved rAF p50 from 16.7 to 20.1 ms and p95 from 20.2 to 29.1 ms (max 37 ms, against the 50 ms gate), roughly halving the headroom. The cards and openers are small, so hue is cheap there.
- glass-contrast measures the green share with animation off (reduced), so it will not catch an animated hue. The ±12° range is the guard. If the executor changes it, re-run the PIL measure.

**D. Bands move differently (no filter, no hue, `translate`/`scale` on the `<img>`)**

The pose is identity at the middle of the range, as in B.
```css
@keyframes band-sweep { from { translate: -5% 0; scale: 1.14; } 50% { translate: 0 0; scale: 1; } to { translate: 5% 0; scale: 1.14; } }  /* pearl: horizontal */
@keyframes band-rise  { from { translate: 3% 4%; scale: 1.1; }  50% { translate: 0 0; scale: 1; } to { translate: -3% -4%; scale: 1.1; } }  /* ember: diagonal, opposite sign */
.ch-exhibit > :global(picture.field.band img) { animation: band-sweep linear both; animation-timeline: view(); animation-range: cover 0% cover 100%; }
.ch-next > :global(picture.field.band img)    { animation: band-rise linear both;  animation-timeline: view(); animation-range: cover 25% cover 100%; }
```
- Different axis, sign, amplitude and range start, so they read as different, which also stops them reading as same-speed stripes at 390.
- Overscan check: 5% against 7% allowance (1.14), 4% against 5% (1.10).
- The ember band sits at the page foot, so its range may not reach 100% at maximum scroll. Any intermediate pose is valid by the inequality, so that is fine.

**E. Plates and cards settle**
```css
@keyframes settle { from { translate: 0 1.25rem; scale: 0.975; } }
.plate:not(.plate-left, .plate-centre, .plate-right) { animation: settle cubic-bezier(0, 0, 0.58, 1) both; animation-timeline: view(); animation-range: entry 0% entry 80%; }
```
- The selector `.plate:not(.plate-left, .plate-centre, .plate-right)` covers the below-fold plates (`.r-a`, `.r-d`, `.exhibit-plate`). Scale at or below 1 only on plates. Scale above 1 would inflate the plate `<img>` rect (Pitfall 2).
- Do not use opacity on `.plate`, `.tile`, `.ch`, `.glass-*`, `.r-quote` or `.plate-caption`, or on anything that contains one of those (Pitfall 3).
- For the story cards, animate the children (the `.fig` number, the swirl `<img>`) and leave the `.tile` box still. If the box must move, use translate at or below 1rem and re-run the stripes gate at 960 and 1440.
- Hero plates are above the fold, so entry ranges would already be part-spent at load. Only `.plate-left` and `.plate-right` may move, on `scroll(root)`: `animation-range: 0px 100vh`, `translate: 0 0` to `0 2.5rem` (left) and `0 1.5rem` (right). They are at identity at scroll 0. `ev-cover` and the h1 never animate. Both side plates are hidden below 30rem.
- Easing: recommend `linear` for drift and pan (position follows the hand), `ease-out` (`cubic-bezier(0, 0, 0.58, 1)`, about 0.69 at half range) for settles, and `cubic-bezier(0.16, 1, 0.3, 1)` only for the time-based bloom. The reviewer already said a gentler curve than the spec one would work [VERIFIED: .impeccable/review/v3/a/motion-recheck.md, "`ease-out` keyword (`cubic-bezier(0,0,.58,1)`, about 0.69 at half-range)"]. This is the final-curve record the owner asked for. The curve choice is taste, so tag it `[ASSUMED]` for owner confirmation.

**F. Receipt print**

Keep the shipped block unchanged (`view-timeline: --receipt block`, rows `entry 10% cover 30%` ... `entry 22% cover 42%`, linear) [VERIFIED: src/pages/index.astro:1146-1165].

**Compositor-only property list** (nothing outside this list may be animated):
- Compositor: `translate`, `scale`, `rotate`, `opacity`, and `filter` on small `<img>`s only [CITED: modern-web-guidance `motion`: "Prefer to animate `opacity` and `transform` (including individual transform properties, e.g. `translate`...)"].
- Repaint, one element only: the six registered custom properties on `.ch-hero::before`.
- Never animate: `background-position`, `object-position`, `mask-image`, `width`/`height`/`inset`/margins, `box-shadow`, `backdrop-filter`.

## Architecture Patterns

```
scroll position (root)  --scroll(root), 0..90vh-->  .ch-hero::before  --@property centres--> repaint one masked layer
scroll position (root)  --scroll(root), 0..100vh--> .plate-left/.plate-right translate (ev-cover never moves)
element enters viewport --view(), cover 0..100%-->  swirl <img> in clipped picture/card: translate+scale+hue (identity at centre)
element enters viewport --view(), entry 0..80%-->   plates (below fold): settle translate+scale<=1
page load --time, 2.4 s one-shot--> .ch-hero::before bloom (opacity+scale)
```
- Everything lives in the single motion block of `src/pages/index.astro` (around line 1133), replacing the "one authored moment" comment. `src/styles/global.css` needs no new motion, because its reduced-motion block (`animation: none !important; scroll-behavior: auto !important;` [VERIFIED: global.css:836-841]) already backs up the opt-in.
- **Anti-patterns:** start states outside the `@supports`/`no-preference` block; `animation-timeline` written before the `animation` shorthand (the shorthand resets it); a named timeline on an element inside a clipped `overflow: hidden` wrapper; `infinite` anything.

## Don't Hand-Roll

| Problem | Don't build | Use instead | Why |
|---|---|---|---|
| Scroll-driven motion | An IntersectionObserver or scroll listener | `animation-timeline` | Off-main-thread where supported; no CSP or script surface |
| Gradient drift | JS rAF or a canvas | `@property` plus `scroll(root)` | One layer, no script |
| Reduced-motion handling | A global `animation-duration: 0.01ms` | The existing opt-in block | The guide says it makes some animations more jarring |
| Fallback for old browsers | A polyfill | Nothing (page at rest) | Decorative; guide says no fallback |

## Common Pitfalls

1. **`check-glass-css.sh` rule 6 trips on wording.** [VERIFIED: scripts/check-glass-css.sh:42 `grep -rnE 'will-change|@keyframes field-drift|animation(-name)?:[^;]*field-drift|\.drift\b|class="[^"]*\bdrift\b|[" ]drift"' src`]. It matches comments too, so never write `will-change` in `src/`. `\.drift\b` also matches `.drift-band`, so do not name a class, selector or keyframes `drift*`. Use `swirl-pan`, `band-sweep`, `field-breathe`, `settle`. Chromium composites running `translate`/`scale`/`opacity` animations without a hint [ASSUMED], so no hint is needed.
2. **The stripes gate measures transformed `<img>` rects with motion on.** [VERIFIED: scripts/layout-stripes.cjs:63 `full: r.width >= 0.9 * vw`]. The page is scanned at scroll 0 in no-preference [VERIFIED: layout-stripes.cjs:208 `B.context(browser, { viewport: ... })` with no `reducedMotion`], so below-fold elements are in their start state. Built-page image widths as a share of the viewport, measured this session: the plate images are 0.82 (320) and 0.84 (390), so `scale` 1.08 or more pushes them to 0.9 or above and they become "full-bleed art without data-art-palette" failures. The swirl images in cards and openers measured below 0.72 at all five scan widths, so 1.12 is safe on them. The bands are already 1.0. Rule: scale above 1 only on swirl `<img>`s and bands, never on `ev-*` plate images; plates use scale at or below 1.
3. **Opener check and `SEL` surfaces.** [VERIFIED: layout-stripes.cjs:69,72 `beside = ... 'picture.field, .tile'` ... `c.left >= r.right - 1 && c.top < r.bottom && c.bottom > r.top`]. Moving a `.tile` or `.opener-art` box vertically shrinks the vertical overlap with the h2 in the start state. Animate the children. In glass-layout, `structure()` flags an `opacity`, `filter`, `mask-image`, `clip-path`, `mix-blend-mode`, `backdrop-filter` or `will-change` on any ancestor of a surface in `.glass-1, .glass-2, .glass-3, .tile, .r-quote, .plate-caption, .ch, .site-footer`, and flags keyframes animating `opacity|clipPath|filter|backdropFilter|mask*` on the surface itself [VERIFIED: glass-layout.cjs:46-53 and :58]. `.plate` is an ancestor of `.plate-caption`, so no opacity on `.plate`. `.ch` is a surface, so no opacity or filter on a section element. Pseudo-element animations (`::before`) are not returned by `el.getAnimations()`, so they are not flagged.
4. **Depth shots run with motion on.** [VERIFIED: glass-layout.cjs:353 `open(browser, a, route, w, { reduced: false, bypass: true })`]. They step every half viewport and wait 500 ms. The frozen thresholds (non-void share, hue bins, void run, glow) are therefore measured on animated poses. Keep settles finished by `entry 80%`, so a plate at mid-viewport is already at identity, and keep opacity out of anything that carries lit pixels. Never loosen a threshold.
5. **`@property` repaint cost.** Prototype at 1440x1100 (the real hero is 1440x1110 and 390x991, measured), three gradients plus the real mask, six registered props, 94 scroll steps at 4x CPU, headless Chromium 156: static p95 17.5 ms; `@property` drift p95 17.7 ms, max 34.5 ms, 0 long animation frames; three separate translated gradient layers each with their own mask were worse (p95 36.3 ms). So one masked layer with `@property` is the right shape, and a single hero-sized field is affordable. It is software compositing and does not prove phone GPU cost, the same limit glass-scroll states. Do not add `@property` gradient drift to bands or cards, and keep to one registered-prop element on the page.
6. **LCP.** The LCP candidate must stay the `ev-cover` img or the h1 [VERIFIED: glass-layout.cjs:150 `LCP element is the ev-cover img or the masthead h1`]. A CSS gradient is not an LCP candidate, so the field and bloom are safe, but nothing on `.wrap`, `.strip .plate-centre`, `ev-cover` or the h1 may carry animation.
7. **CLS.** Transforms do not shift layout [CITED: web.dev/articles/cls, "CSS transform property lets you animate elements without triggering layout shifts"]. The gate requires exactly 0 [VERIFIED: glass-layout.cjs:180 `t(p.cls === 0, ...)`], so add no layout-affecting property to any animation, and give no animated image a changed box (the `<img>` has width and height attributes and the picture has a fixed box).
8. **`view()` context.** View ranges derive from the subject's untransformed box, so translating or scaling it never feeds back into its own range [CITED: developer.chrome.com/docs/css-ui/scroll-driven-animations, "derived from the untransformed principal box"]. The timeline binds to the nearest scroller, so a `hidden`, `auto` or `scroll` ancestor would capture it and, with no overflow, leave the animation inactive (the element stays at rest, a safe failure). `overflow: clip` and `overflow-x: clip` (on `main`) do not create scrollers [VERIFIED: Field.astro:42 comment; global.css `main { overflow-x: clip; }`]. The only sticky element is the rail (`SiteHeader.astro:23`), which is not a subject.
9. **Lazy images.** Field images are `loading="lazy"` with `width` and `height` attributes, so the box is reserved and the timeline is stable before the bitmap decodes [VERIFIED: Field.astro:25-35]. The un-decoded frame shows the plate colour, not a jump.
10. **Declaration order.** Write `animation-timeline` and `animation-range` after the `animation` shorthand [VERIFIED: guide, "DO use the correct declaration order"]. In a multi-animation list, give a comma-list for each: `animation-timeline: auto, scroll(root)` and `animation-range: normal, 0px 90vh` (verified).

## WCAG

- SC 2.2.2 applies to "moving, blinking or scrolling information that (1) starts automatically, (2) lasts more than five seconds, and (3) is presented in parallel with other content" [CITED: w3.org/WAI/WCAG22/Understanding/pause-stop-hide.html]. The same page says scrolling an element into view counts as an indirect interaction that "starts automatically". A scroll-linked animation has no duration of its own: it moves only while the visitor scrolls and stops when they stop. That is why the 5 s clause cannot be reached by it, and no pause control is needed. That is my reading of the criterion, not a statement in the W3C page, so tag it `[ASSUMED]`.
- A time-based effect that starts by itself is out of 2.2.2 if its total running time is at most 5 s. The 2.4 s bloom (no delay, no iteration count above 1) qualifies. Do not add a time-based effect fired by scroll that runs over 5 s.
- SC 2.3.3 (Level AAA) says "Motion animation triggered by interaction can be disabled" and names parallax scrolling as non-essential. C39 (`prefers-reduced-motion`) is listed as a sufficient technique [CITED: w3.org/WAI/WCAG22/Understanding/animation-from-interactions.html]. The opt-in `no-preference` block meets it.
- SC 2.3.1: nothing flashes; every animation is a slow interpolation.

## Gate impact and how to keep each green without loosening

| Gate | What reacts | Keep it green |
|---|---|---|
| `glass-scroll.cjs` (4x CPU, long animation frames over 50 ms, 60 px steps) [VERIFIED: glass-scroll.cjs:14,24-36] | Anything that repaints or re-blurs per frame | One `@property` element; no hue on bands; run it after the hero and again after the whole set |
| `glass-layout.cjs` | (a) no running time-based animation at 5.5 s (`:140-141`); (b) reduced run needs `getAnimations()` empty (`:186-196`); (c) structure and keyframes check (`:34-63`); (d) CLS exactly 0; (e) depth shots with motion on (`:350-370`); (f) LCP element | Bloom 2.4 s and no `infinite`; all start states inside the motion block; follow Pitfalls 3, 4, 6, 7 |
| `glass-contrast.cjs` | Runs `reducedMotion: 'reduce'` for the normal, dense and forced passes [VERIFIED: glass-contrast.cjs:412,421,433], so it never measures an animated frame and cannot go red because of motion | Guard by design: text never sits on animated art (no text on art anywhere, UI-SPEC). Hero drift is downward only, with colours unchanged. A one-off check for the hero: capture `.deck`, `.actions`, `.note` regions at scroll 0 and 300 and compare their sampled luminance extremes to rest |
| Stripes `layout-stripes.cjs` | `<img>` rects (scale above 1 on plates), `picture.field, .tile` rects (box moves), new gradient or `url()` elements | Pitfalls 2 and 3; add no new full-width gradient element or `url()` background; keep `data-art-family` and `data-art-palette` attributes unchanged |
| `check-glass-css.sh` | Forbidden words in `src/` | Pitfall 1; run it against a fresh build |
| Copy-freeze, frozen files | None (no copy or frozen file edited) | Touch only `index.astro` styles and the UI-SPEC |

## Code Examples

The recipes in sections 2A to 2F are the examples. They use the shipped receipt block as the style reference (`src/pages/index.astro:1133-1168`).

## State of the Art

| Old | Current | When | Impact |
|---|---|---|---|
| Scroll listeners, IntersectionObserver parallax | CSS `animation-timeline` | Baseline 2026-10-27 | No JS, no CSP surface |
| UI-SPEC "one authored moment" | Fluid, several scroll-linked motions (D-24) | 2026-12-05 | UI-SPEC Motion Contract must be rewritten, including the easing record |

## Assumptions Log

| # | Claim | Section | Risk if wrong |
|---|---|---|---|
| A1 | Safari 26 and Firefox 159 animate registered `@property` values on scroll timelines | 1 | The drift would not move there; the page stays at its rest gradient (safe) |
| A2 | Running compositor animations need no `will-change` hint in Chromium | Pitfall 1 | A layer may promote late; measure with glass-scroll |
| A3 | Scroll-linked motion has no duration, so SC 2.2.2's 5 s clause cannot apply to it | WCAG | The owner may want it recorded as an accepted interpretation |
| A4 | Final curves: linear for drift and pan, `ease-out` for settles, `cubic-bezier(0.16, 1, 0.3, 1)` for the bloom | 2E | Taste; owner confirmation is pending |
| A5 | Pseudo-element `scroll(root)` timelines behave the same in WebKit and Gecko as in Chromium | 2A | The hero drift is static there; safe |

## Open Questions

1. Does the final amplitude read as "fluid" rather than subtle?
   - Known: ±4% pan, 1.12 end scale, ±12° hue, 8 points of hero drift were chosen for safety margins, not taste.
   - Unclear: whether the owner wants more.
   - Recommendation: build at these values and let the motion reviewer and the `impeccable shot` stop judge; the only hard ceilings are the overscan inequality and ±15° hue.

## Environment Availability

| Dependency | Required by | Available | Version | Fallback |
|---|---|---|---|---|
| Headless Chromium | all gates, motion-capture | yes | headless shell 156.0.8078.4 at `~/.cache/ms-playwright/chromium_headless_shell-1248` | none needed |
| playwright-core | scripts/lib/browser.cjs | yes (npx cache) | resolved at runtime | `PLAYWRIGHT_CORE` |
| wrangler | `glass-suite.sh` (serves the build with `_headers`) | yes | `node_modules/.bin/wrangler` | none |
| Node, Python/PIL | build, gates, hue check | yes | Node 26.13.1; Python 3.14.4, Pillow 12.1.1 | none |

No numpy; the hue check uses PIL and `colorsys` only.

## Validation Architecture

| Property | Value |
|---|---|
| Framework | repo gate scripts, plus `vitest run` (`test/*.test.ts`, no motion tests) |
| Quick run | `bash scripts/check-glass-css.sh` after `npx astro build` |
| Full suite | `bash scripts/glass-suite.sh` (layout, contrast, scroll, stripes) |

| Behaviour | Type | Command | Exists |
|---|---|---|---|
| Reduced or unsupported shows rest | gate | `glass-layout.cjs` reduced run: `getAnimations()` empty | yes |
| No running time-based animation at rest, CLS 0, LCP | gate | `glass-layout.cjs` | yes |
| No long frames at 4x | gate | `glass-scroll.cjs` | yes |
| No green or contrast regression at rest | gate | `glass-contrast.cjs` | yes |
| No stripe or full-bleed regression | gate | `layout-stripes.cjs` | yes |
| Motion visible, normal vs reduced pairs | evidence | `node scripts/motion-capture.cjs <url> <region> <anim-sel> <out> <0\|1> [W H]` then `python3 -I scripts/motion-film.py <dir>` | yes |
| Hue stays inside ±12° and 0% green | one-off | PIL script from section 2C, re-run if amplitudes change | no (inline, not a repo file) |

Wave 0 gaps: none. Run the whole suite once after the hero is done and once at the end. Captures must follow the final build.

## Security Domain

| ASVS | Applies | Control |
|---|---|---|
| V5 Input validation | no | no input surface |
| V14 Config (CSP) | yes | Keep `style-src 'self'` and `script-src 'self'`: no inline style, no inline script, no `style` attributes. Verified the prototype's external stylesheet raised 0 violations under that policy [VERIFIED: public/_headers CSP line quoted from the file, `style-src 'self'`]. Rule 5 of `check-glass-css.sh` already forbids `style="` in built pages |

Threats: none introduced. The only risk is a regression to inline styles, which the existing gate catches.

## Sources

- Primary: modern-web-guidance guides `motion`, `parallax-scroll-effects`, `scroll-entry-exit-effects` (retrieved this session; project baseline `newly`).
- Primary: in-repo files read this session: `CONTEXT.md`, `src/pages/index.astro`, `src/components/Field.astro`, `src/styles/global.css`, `scripts/glass-scroll.cjs`, `scripts/glass-layout.cjs`, `scripts/glass-contrast.cjs`, `scripts/layout-stripes.cjs`, `scripts/lib/browser.cjs`, `scripts/check-glass-css.sh`, `public/_headers`.
- Secondary: W3C Understanding SC 2.2.2 and SC 2.3.3; web.dev CLS and `@property` Baseline; developer.chrome.com scroll-driven animations.
- Measured this session: PIL hue spread; headless Chromium 156 prototypes (`@property` hero, hue-rotate bands, CSP, mixed animation lists); built-page widths at 5 viewports.

## Metadata

**Confidence:** gates and measurements HIGH; Safari and Firefox runtime MEDIUM (versions from the guide, not run); curve taste LOW (owner decision).
**Valid until:** 30 days (Firefox 159 support was only 5 weeks old).
