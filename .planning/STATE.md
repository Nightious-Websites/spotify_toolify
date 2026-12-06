---
gsd_state_version: "1.0"
milestone: v1.0
current_phase: "01.2"
current_phase_name: "Site revamp: owner-chosen direction"
status: executing
stopped_at: Completed 01.2-15-PLAN.md (phase close; verify-work, ui-review, code-review next, orchestrator)
last_updated: "2026-12-06T14:57:38.857Z"
state_head: b8e94b542b7be097997f8505f072d21bc97ed4b0
progress:
  total_phases: 6
  completed_phases: 1
  total_plans: 28
  completed_plans: 28
milestone_name: Toolify launch
---

# Project State

## Project Reference

See `.planning/PROJECT.md` for product decisions, `.planning/REQUIREMENTS.md` for requirements, and `.planning/research/2026-12-03-PLAN-REVIEW.md` for the plan review: ranked findings, the user's decisions and the BLOCK ledger.

**Core value:** Help people find and safely connect with their Audio Twin through explainable community matching, then offer privacy-first tools for their own Spotify data.
**Current focus:** Phase 01.2 — Site revamp: owner-chosen direction

## Current Position

Phase: 01.2 (Site revamp: owner-chosen direction) — EXECUTING
Plan: 15 of 15
Status: Plan 15 done (phase close: ev-tile-b pruned, og.png re-rendered, four briefs, DESIGN.md and design.json rewritten, every gate green). Next: the orchestrator runs verify-work, ui-review and code-review, then closes the phase. Earlier: Plan 14 done and approved by the owner on 2026-12-06 (Wave B fix batch plus regression patch; both suites and all gates green; owner reply "approved"; defaults kept: no On this page nav, repeated art accepted, iPhone not checked by owner). Next: Plan 15, phase close (prune unused crops, re-render og.png, regenerate DESIGN.md), then verify-work, ui-review, code-review.

## Next Action

0. **Phase 01.2 close, orchestrator: `/gsd-verify-work`, `/gsd-ui-review`, `/gsd-code-review`, then ROADMAP and phase complete.** Plan 15 done (`01.2-15-SUMMARY.md`): Earlier item, done: **Plan 15 next (phase close).** Plan 14 done (`01.2-14-SUMMARY.md`): Wave B approved by the owner 2026-12-06; HOME-01 and BRAND-01 ticked (BRAND-01's trademark clearance still gates deploy). Earlier item, done: **Plan 13 next, then Plans 14-15.** Plan 12 done (`01.2-12-SUMMARY.md`): /remove and 404 shipped on `.plate-page`; a swirl header plate needs `palette` on its Field. Earlier item: **Plan 12 (/remove on the plate page, forms panel `.glass-3` over the header plate).** Plan 11 done: frame classes, dense legal panel and legal plates shipped; Plans 12-14 reuse `.plate-page`, `.is-swirl`, `.align-end` (see `01.2-11-SUMMARY.md`). Earlier item: **Plan 11 (Wave B `.panel` glass).** Plan 10 is done: the owner chose option A (photos + swirls) on 2026-12-05; crops and per-route plan are in `research/07-wave-b-art.md`. Earlier item, done: **Plan 10 Task 1: owner decides the Wave B photo pool (A/B/C).** The owner approved the round-3 motion ("looks good!", 2026-12-05). Earlier item, done: **Owner check of the D-24 motion pass (quick 261205-th0, relay `http://10.0.10.212:4322/`), then Plan 10 (Wave B photo-pool decision).** Owner approved the reworked home 2026-12-05 and asked for fluid motion (D-24). The motion shipped is scroll-linked plus a 1.8 s bloom, everything at rest under reduced motion. Owner taste items: amplitude, bloom feel, fluid enough. Not tested: iOS/WebKit, Safari, Firefox. Earlier item, done: **Owner re-review of the reworked Wave A home (quick 261205-q4k done, relay `http://10.0.10.212:4322/`), then Plan 10.** Rework shipped: Wrapped story cards on swirl crops, swirl cards beside the How/Fine/Exhibit openers, CSS hero field, Exhibit `sw-pearl` and signup `sw-ember` bands, 7 new `sw-*` crops, `ev-close` and `ev-tile-c` retired, stripes gate re-scoped; review fixes WR-01/WR-02 in b72aa33. Open for the owner: hero field strength, olive rims in the swirls (7-10%), whether the two bottom-pool bands read as stripes at 390. Previous item, kept for reference: **`/gsd-quick`: Wave A home rework (openers recomposed, D-02 bands reopened, gradient-swirl Wrapped-card art) → owner re-review → Plan 10.** Owner answer (2026-12-05, Plan 09 Task 3, verbatim in `01.2-09-SUMMARY.md` and the `01.2-CONTEXT.md` amendment): O1 options A and B both approved; D-02 amended, D-03 re-scoped, D-14 opened for the colour-gradient swirl crops, D-23 added (Wrapped story-card feel: dark card, iridescent swirl at the edges, one huge coloured stat number, small type; keep the real-life photo crops). Defaults kept for a-d. Still pending for the next owner stop: iOS/WebKit check (not checked), receipt easing, CLS tolerance, wiring `check-predeploy.sh`, "0 logins" wording, CTA target, O6 image swaps, N1-N5 and Finish A-C CSS fixes. Do not start Wave B before the re-review. The relay `10.0.10.212:4322` may keep serving.
1. **Phase 01.2 Step 1:** build three direction mockups (Dark editorial, Ambient canvas, Bento board) at `.planning/sketches/001-direction-options/`. Each gets fresh Refero references (none from 01.1, and not Partiful, Frame.io or Bento), its own `references/` art set (at least 3 families, new `art-crops.py` entries) and a DRAFT copy deck. Pre-check each with an isolated Impeccable critique plus the anti-stripe and contrast checks, then **stop for the owner**: serve on `10.0.10.212:4323`, share 1440/390 shots and the reference lists.
2. Then Step 2 (discuss, variant sketches `002-*`, UI-SPEC, copy re-baseline) and Step 3 (plan and execute Waves A and B, each ending at an owner stop). The plan is in the 2026-12-05 decision below.
3. Phase 2 stays on hold until the owner approves 01.2. Phases 2–4 must be **re-researched for Workers** at plan time; the pre-Workers research at `.planning/research/pre-workers/` is input only.
4. The blockers below gate deploy or go-live only, not build.

Research and drafts are not approval to implement or deploy.

## Decisions (2026-12-05, user): variant pick (sketch 002)

Winner: **V3 · Masthead** (League Gothic, Source Serif 4, Inter Tight; ground #08080b; centred masthead over a strip of three framed images; magazine bento with a citron "60 days" tile; one action colour). Owner: "still missing some robustness because the entire page is black… you'll be able to fix it as time goes on". So the UI-SPEC must add a depth and tonal system (light spill from plates, contained panels, tonal lifts, more colour tiles) with no full-bleed section bands.
Recorded by Claude (defaults; the owner saw these twice without objection and can change them at the Wave A review):
- Copy deck A is the approved baseline (`sketches/001-direction-options/COPY-DECK.md`).
- The "Audio Twin finder" sticker stays dropped.
- The hero CTA goes to `/finder`.
- The consent wording and the required checkbox stay frozen until the owner rules (open item).
- The trust ticks follow the UI-SPEC.
- Losing-direction crops (ed-/am-/bn-, unused ev-) get pruned in Wave A.

## Decisions (2026-12-05, user): direction pick (sketch 001)

Winner: **Dark editorial**, plus a **bento section** from the Bento board ("a bento board is simply just a section"). The ground is a dark neutral void, not the warm brown #0e0b0b. Every image must come from a different reference picture, using the full breadth of `references/` (A reused one Beanie photo three times, which "did not look good"). Don't keep reusing the same references. Next: sketch 002 shows variants of palette, type and hero composition on this base, with a new distinct-source art set; the owner picks and approves the copy.

## Decisions (2026-12-05, user): full revamp (Phase 01.2), 01.1 superseded

At the Plan 07 review the owner rejected the 01.1 glass home. The per-section full-bleed art bands read as "striped layers" with no variation, and the backgrounds look unappealing. The frosted glass cards were liked. Verbatim feedback is in `phases/01.1-glass-revamp/01.1-07-SUMMARY.md`. Plans 08–10 are superseded.
Owner answers: compare live mockups of **Dark editorial, Ambient canvas, Bento board**; use varied references (both `references/` art and Refero picks; "you keep using the same ones"); Claude drafts new copy, which the owner approves at the mockup stage, while legal, consent and form wording stay frozen.
Process: direction sketches (owner pick) → variant sketches (owner pick and copy approval) → UI-SPEC → Wave A (tokens and home, owner live review) → Wave B (`/remove`, legal, 404, header, footer). The orchestrator spawns the Impeccable reviewers, because executors have no Agent tool.
New gate (anti-stripe): at most one page-level art field; no section paints its own full-bleed background image; at least 3 art families per page.
Kept from 01.1: copy-freeze, check-brand, smoke, the art-crops pipeline, `Field.astro` and the manifest, the rendered harness (`scripts/lib/browser.cjs`, glass-contrast/layout/scroll/suite), and the `.glass-*` tokens if the chosen direction uses glass.

## Decisions (2026-12-04, user): glass revamp (Phase 01.1)

Owner after round 2 review: (1) remove the art band behind the receipt so the privacy band is the only separator (done, bd2544b); (2) run the work through GSD; (3) keep generating new ideas with Impeccable and Refero; (4) glassmorphism revamp, "frosted over full art": thermal art as a large backdrop behind whole sections, panels/receipt/chips/form as frosted glass (blur, translucent tint, bright rim) with the art glowing through. Scope: home first, owner review in Orca, then `/remove`, legal and 404 in the same phase.
**Refero rule changed:** Refero now drives design across styles, screens and flows (`refero_search_styles` / `refero_get_style` allowed and expected); `references/` stays the aesthetic source for art, imagery, colour and mood, used broadly with varied palettes per section. Reference lock stays on `references/`. CLAUDE.md updated; DESIGN.md's "Refero informs layout anatomy only" is replaced in the 01.1 documentation step.

## Decisions (2026-12-04, user): home page round 2

Owner: "good, almost there". Answers: near-black ground (#060606) plus glow (lifted panels, top highlights, soft shadows, art-coloured light spill); fill blank space with art and layout only, no new copy (site.ts strings may be reused aria-hidden); motion "lively but calm", all off under reduced motion. DESIGN.md's Still Field Rule retired.
Recorded by Claude (defaults, no owner input needed): drift, ticker and reveals are scroll-linked (`animation-timeline: view()`) and the rings ripple once (<5s), so nothing loops endlessly (WCAG 2.2.2) without a pause control; the ticker shows clue + status only, never values, so nothing reads as a real person's data; slide "tilt" is the numeral (slides aren't links); grain lowered to 0.05 because 0.09 lifted the ground to ~#0d0d0d; `fetchpriority=high` moved to the swirl band (the measured LCP).
Reviews: critique 24/32 (Good), audit 16/20, motion reviewer ship, finish reviewer fix → all build items fixed; sticker owner-pending. Commits 058a99f..HEAD on `gsd/phase-01-toolify-landing-and-waitlist`; shots in `.impeccable/review/r8/`, motion evidence in `.impeccable/review/motion/`.

## Decisions (2026-12-04, user): home redesign around `references/`

Phase 1 reopened for the home page only. Ship real logo-free crops of the reference art (custom pieces only where a crop cannot work); redesign the home page first, owner reviews it, then carry the look to `/remove`, legal and 404; Phase 2 stays on hold until the owner approves. Accepted risk: the crops are third-party campaign art, now a deploy blocker next to the trademark item (README item 6). Built on `gsd/phase-01-toolify-landing-and-waitlist`; see the 01-UI-SPEC addendum and `DESIGN.md`.

## Decisions (2026-12-03 plan review, user)

Name Toolify / `toolify.services`. Order: landing → finder (launches alone) → partners → paid tools. Phase 1 is an Audio Twin "finder coming soon" teaser with a waitlist, and other tools are teased as "coming" with an optional opt-in (changed 2026-12-03; no clue data in Phase 1). Billing folded into the first paid tool. Narrowed filters with evidence-only disclosure. 60-day post expiry. Operator in the USA (Florida). Paid tools are upload-only and run in the browser; Spotify sign-in, API tools and live tracking are in the backlog. Downloader dropped. Plain playlist links, no embeds. Pricing decided before Creem go-live.

**Automation (2026-12-03, user):** run autonomously through all 4 phases (`mode: yolo`, `auto_advance`, gates off, discuss in `assumptions` mode, `git.branching_strategy: phase`). Stop for logins and secrets, deploys, decisions with no default, and the `impeccable shot` review at UI phase ends.

**Phase 2 stack (2026-12-03, user):** finder sign-in is **email OTP** as FIND-01 states (supersedes the earlier 'no OTP' note). The OTP sender is **Qboxmail**: verify SMTP from Workers (`cloudflare:sockets` on port 465/587) or an HTTP API during Phase 2 research. Database and auth: **D1 + Better Auth**.

**Phase 1 discussion (2026-12-03, `01-CONTEXT.md`):** one optional, unticked opt-in for all future Toolify launches; single opt-in (supersedes double opt-in); D1, no email sender; self-serve removal form; Claude drafts legal pages with a `{CONTROLLER}` placeholder; keep Toolify; Phase 1 built now, deploys with the Phase 2 finder (no teaser deploy).

## Open Decisions and Blockers

**Before Phase 1 (landing) deploys**
- Home page imagery: `public/art/*` and `public/og.png` are crops of third-party campaign art (accepted risk 2026-12-04); license or replace before launch.
- Trademark knockout search for TOOLIFY in classes 9, 35 and 42 (USPTO "TOOLIFY.AI" exists in 42/35).
- Confirm that the `toolify.services` registration at 2026-12-03 22:03Z (NameCheap) is the user's.
- Legal entity form (sole proprietor or LLC).

**Before Phase 2 (finder) 1A launches**
- Qboxmail account, sending domain (SPF/DKIM/DMARC on toolify.services) and SMTP credentials (owner action; local dev uses a stub sender).
- Art 27 EU/UK representatives, decided with counsel.
- Named moderator(s) and a backup.
- Budget caps.
- Account-inactivity deletion period: build with 12 months (default; owner may change before launch).
- Google or Apple sign-in: not in 1A (default); revisit after launch.
- Strong-match alert clue count K: build with 1 (default).

**Phase 3**
- PART-02: build the two-way federated lookup as the reading of "exchange posts in both directions" (default); owner confirms before partner go-live.
- Counsel for the data-sharing agreement and the Art 26 arrangement.
- External reviewer for the v1 embed.

**Phase 4**
- Written legal opinion on charging for export analysis.
- Creem written pre-clearance; legal entity and tax residence on Creem's supported list.
- Pricing model and price: build with config placeholders; owner sets them before Creem go-live. Creem test-mode keys are an owner action.
- Whether to contact Last.fm about commercial use.
- Demand gate (count of "notify me" opt-ins).

**Day-0 task (no code):** the owner requests their own Spotify Account data and Extended streaming history now. Delivery takes up to 30 days, and Phase 4 launch needs real files.

### Quick Tasks Completed

| # | Description | Date | Commit | Status | Directory |
|---|-------------|------|--------|--------|-----------|
| 261205-q4k | Wave A home rework: openers recomposed, gradient bands, Wrapped-card swirl art | 2026-12-05 | b72aa33 | Needs Review | [261205-q4k-wave-a-home-rework-openers-recomposed-gr](./quick/261205-q4k-wave-a-home-rework-openers-recomposed-gr/) |
| 261205-th0 | Wave A motion pass: fluid scroll-linked motion on the home (D-24), 3 rounds, owner approved | 2026-12-05 | 6e55ab5 | Verified (owner) | [261205-th0-wave-a-motion-pass-fluid-scroll-linked-m](./quick/261205-th0-wave-a-motion-pass-fluid-scroll-linked-m/) |

## Session

**Last session:** 2026-12-06T14:57:38.720Z
**Stopped at:** Completed 01.2-15-PLAN.md (phase close; verify-work, ui-review, code-review next, orchestrator)
**Resume file:** None

## Accumulated Context

### Roadmap Evolution

- Phase 1 inserted before the finder: Toolify Landing and Waitlist split out of the finder; phases renumbered (finder 2, partners 3, paid tools 4)
- Phase 1 edited (2026-12-03): reframed as an Audio Twin "finder coming soon" teaser with a waitlist; other tools teased as "coming" with an optional opt-in. Name and directory unchanged.
- Phase 01.1 inserted after Phase 1: Glass revamp: frosted over full art, Refero-led, references-diverse; home first then other pages (URGENT)
- Phase 01.2 inserted after Phase 01.1: Site revamp: owner-chosen direction (01.1 superseded at Plan 07) (URGENT)

## Performance Metrics

| Plan | Duration | Tasks | Files |
|------|----------|-------|-------|
| Phase 01 P01 | 15 min | 2 tasks | 14 files |
| Phase 01 P02 | 10 min | 2 tasks | 9 files |
| Phase 01 P03 | 14 min | 2 tasks | 8 files |
| Phase 1 P04 | 15 min | 2 tasks | 9 files |
| Phase 01 P05 | 6 min | 2 tasks | 8 files |
| Phase 01 P06 | n/a | 3 tasks | 3 files |
| Phase 01.1 P01 | 9 min | 2 tasks | 16 files |
| Phase 01.1 P02 | 10 min | 3 tasks | 5 files |
| Phase 01.1 P03 | 12 min | 2 tasks | 70 files |
| Phase 01.1 P04 | 20 min | 2 tasks | 2 files |
| Phase 01.1 P05 | 25 min | 2 tasks | 5 files |
| Phase 01.1 P06 | 45min | 3 tasks | 5 files |
| Phase 01.2 P01 | 8 min | 2 tasks | 11 files |
| Phase 01.2 P02 | 5 min | 3 tasks | 2 files |
| Phase 01.2 P03 | 8 min | 3 tasks | 4 files |
| Phase 01.2 P04 | 12 min | 3 tasks | 4 files |
| Phase 01.2 P05 | 5 min | 3 tasks | 8 files |
| Phase 01.2 P06 | 30min | 2 tasks | 4 files |
| Phase 01.2 P07 | 55 min | 2 tasks | 5 files |
| Phase 01.2 P08 | 25min | 3 tasks | 3 files |
| Phase 01.2 P09 | about 40min | 3 tasks | 7 files |
| Phase 01.2 P10 | 55min | 3 tasks | 52 files |
| Phase 01.2 P11 | 70min | 2 tasks | 6 files |
| Phase 01.2 P12 | 40min | 2 tasks | 4 files |
| Phase 01.2 P13 | ~25min | 2 tasks | 0 files |
| Phase 01.2 P14 | ~3h (two sessions, incl. gates and re-check) | 3 tasks | 40 files |
| Phase 01.2 P15 | 35min | 3 tasks | 18 files |

## Decisions

- [Phase 01]: Package legitimacy via exact pins plus registry provenance command (no blocking checkpoint in yolo mode)
- [Phase 01]: handleForm(request, deps, {prefix, requireConsent, run}) is the shared signup/removal pipeline; Turnstile fails closed with hostname allowlist
- [Phase 01]: removeEmail never reads the D1 change count; one DELETE on both branches so hit and miss answer identically (T-01-09)
- [Phase 01]: 01-03: icons live in a three-symbol SVG sprite in index.astro; grain is an absolute 6% body overlay hidden under forced-colors; footer contact email linked by splitting copy.footer.contact
- [Phase 1]: 01-04: Turnstile renders compact when its slot is under 300px (flexible has a 300px minimum and overflowed the 320px panel)
- [Phase 1]: 01-04: static CSP style-src 'self' and no assetsInlineLimit change needed; Turnstile callbacks show messages without taking focus
- [Phase 01]: 01-05: legal-text.ts holds no trademark (interpolates brand.nonAffiliation); privacy notice names rate-limit use of visitor IP; cookie claim scoped to Toolify itself (Turnstile storage left to counsel); brand guard Rules A/B/C proven by mutation probes
- [Phase 01]: Smoke footer checks scoped to the footer element; DraftNote is an inline callout (no nested cards); home example caption sits beside the card
- [Phase 01.1]: Hero backdrop selector is picture.field.backdrop: element type lifts specificity over Field's scoped position: relative
- [Phase 01.1]: bd-hero stack uses 120px ramp plus seam blur (RESEARCH Pattern 1) over the UI-SPEC 60px crossfade; output 1600x508
- [Phase 01.1]: Green share is judged on the art behind each panel (glass layers stripped), because L2 glass cannot render any pixel above V 0.35
- [Phase 01.1]: Glass forced-colors art assertion targets picture.field (div.field is the form-row class); tilted text is measured on isolated glyph pixels
- [Phase 01.1]: art-crops.py sidecar provenance check covers bd-* only; legacy field-* sidecars carry raw names and Plan 05 deletes them
- [Phase 01.1]: art-crops.py check fails if a HOME backdrop has no CROPS entry; home largest-AVIF sum gated at 350 KB (191 KB at Plan 03)
- [Phase 01.1]: Step art mask is closest-side 80% (not the UI-SPEC's literal 55% farthest-corner), which left hard 65% edges; #how bottom padding 64px for the bleed; forced-colors status colours follow CanvasText
- [Phase 01.1]: Plan 05: trust section is the isolated parent holding one glass-2 panel; signup section lost its container class and gained an inner container updates-grid so the bd-signup backdrop runs full-bleed
- [Phase 01.1]: Plan 05: trust rows slide in with new 24px translate-only row-in keyframes (no opacity); old from-left/from-right deleted
- [Phase 01.1]: Plan 05: scripts/og-image.html repointed to bd-hero-1600 (field-dusk/swirl deleted); public/og.png not re-rendered
- [Phase 01.1]: Plan 06: step art mask is a bleed-only linear feather (not radial closest-side 80%); step cards 20rem phone / 30rem desktop; Turnstile slot left empty by design (interaction-only); blur budget 6/6 desktop, 4/4 phone accepted for Wave A
- [Phase 01.2]: 01.2-01: Inter Tight is preloaded as well (three preloads): unpreloaded it swapped in after first paint and the layout gate (CLS exactly 0) failed at every width
- [Phase 01.2]: 01.2-01: layout gate LCP accepts the ev-cover img or the masthead h1; at 1440x900 the h1 box (~181k px2) beats the visible cover (~100k px2), so the UI-SPEC claim is wrong
- [Phase 01.2]: 01.2-01: font-synthesis-weight none on body so League Gothic is never faux-bolded while 01.1 sections remain
- [Phase 01.2]: 01.2-02: no --focus token; the focus ring reads --acc directly so it follows the chapter accent (a root var(--acc) would stay ice)
- [Phase 01.2]: 01.2-02: check-glass-css rule 12 rejects brightness() in any backdrop-filter; glass is a near-opaque ink tint, never a dimmed backdrop
- [Phase 01.2]: 01.2-03: 18+ tile line separator uses --hairline-strong because --hairline is invisible on the violet tint
- [Phase 01.2]: 01.2-03: chip script ships bundled via vite.build.assetsInlineLimit 0; tile fills use two-class selectors so they beat .tile-tint/.tile-fact regardless of stylesheet order
- [Phase 01.2]: 01.2-04: global .unit scoped to .fig .unit so Exhibit A's .unit layout wrapper is not typeset as a figure unit
- [Phase 01.2]: 01.2-04: receipt rows stagger by per-row animation-range offset (view timeline), not animation-delay; phone caption sits above the exhibit picture because the receipt covers the plate's lower third
- [Phase 01.2]: 01.2-04: smoke.sh flaked once (CSS-rule assertion, line 65) right after the glass-suite, not reproducible standalone; run smoke alone, not chained after rendered suites
- [Phase 01.2]: Footer grid keeps DOM order; from 60rem notes left, links right, contact and copyright span below
- [Phase 01.2]: art-crops.py orphans() check fails --check on any file in public/art without a CROPS entry; 17 crops remain, Wave B spares go at phase close
- [Phase 01.2]: Font-swap gate ceiling 0.001 (measured 0.0004 / 0.0002), not exactly 0: whole-pixel hinted advances make exact 0 unreachable with font-display swap; owner may choose optional
- [Phase 01.2]: Depth gate thresholds frozen from first render: non-void 14%/15%, hue 2 bins at 0.3%, void run 385/290, first step 425/350, last step 390 non-void 4%; ch measures on swapped faces replaced by em
- [Phase 01.2]: Plan 07: contrast gate reads colours at rest, clears the sticky rail, skips .sr-only text and uses forced colour for icons; depth gate gets an Exhibit A override (hue bins 1, 390 non-void 14%) after the poster-unit fix shortened the home
- [Phase 01.2]: Plan 08: review findings triaged into 27 fixable-inside items (Plan 09 Task 1) and 15 owner items; finish P1-2 (55% near-black vs D-02 band ban) is the headline owner question
- [Phase 01.2]: Plan 08: evidence captures for reviewers must run reduced motion, force lazy imgs eager, step the page and decode all images (original desktop/mobile shots were invalid)
- [Phase 01.2]: Owner Wave A review: changes first. O1 A and B approved (recompose openers; D-02 band ban reopened, D-03 re-scoped); gradient-swirl Wrapped-card art direction (D-23); a-d defaults kept
- [Phase 01.2]: Owner approved the reworked Wave A home; asked for fluid motion (D-24); motion pass via /gsd-quick before Plan 10
- [Phase 01.2]: Plan 10: owner chose Wave B option A (photos + swirls); gradient plates ev3-terms-a (MinsListened_05) and ev3-404-b (Beat-P) come from the liked story-card swirls
- [Phase 01.2]: Plan 10: ev3-remove large width 640 (720 WebP exceeded the 60 KB cap); per-route 150 KB budget enforced by ROUTE_ART in art-crops.py
- [Phase 01.2]: Plan 11: legal pages use a 38.5rem centre track (65ch plus panel padding) with 1fr margin tracks, same as the 12-column grid at 1440; Field styles live in global.css so the shared component sheet is not split out (home CLS stays exactly 0)
- [Phase 01.2]: Plan 12: a swirl header plate declares data-art-palette (Plate.palette) because the swell scales it past 90% of a narrow viewport; 404 centre plate is the swirl between two photos
- [Phase 01.2]: 01.2-13: legal pages keep calm D-24 motion (margin plates settle, margin swirls pan; text, panels, glass, h1, header plates static); build.format 'file' deferred; privacy in-page nav owner-only
- [Phase 01.2]: Wave B plate pages: margin plates move only below 64rem (sticky and static from 64rem); header plates, h1, 404 strip, text and panels never move
- [Phase 01.2]: Bot-check slot sits below the submit button (65px reserve kept) in the remove and signup forms
- [Phase 01.2]: Darkness assert: every crop a Wave B route renders has at most 35% of pixels below L40
- [Phase 01.2]: Owner approved Wave B on 2026-12-06 with defaults: no On this page nav, repeated art accepted, iPhone not checked by owner
- [Phase 01.2]: Plan 15: only ev-tile-b pruned (the one crop no built page renders); og.png label is brand.tagline, not the dropped 'Audio Twin finder' string
- [Phase 01.2]: Plan 15: DESIGN.md and design.json overwritten from the shipped build; spill-gems differs between /remove (#83a8c9) and /404 (#6f82a9), recorded and left
