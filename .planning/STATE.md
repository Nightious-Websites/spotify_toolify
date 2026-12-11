---
gsd_state_version: "1.0"
milestone: v1.0
current_phase: "02.1"
current_phase_name: Finder slice 1B
status: executing
stopped_at: "Paused at 02.1-22 Task 3/3: owner rendered review (impeccable shot + iPhone checklist) pending"
last_updated: "2026-12-11T04:21:31.223Z"
state_head: d4026f7da14c7f59e5b70efeac6feb7e72f2f980
progress:
  total_phases: 7
  completed_phases: 1
  total_plans: 72
  completed_plans: 72
milestone_name: Toolify launch
---

# Project State

## Project Reference

See `.planning/PROJECT.md` for product decisions, `.planning/REQUIREMENTS.md` for requirements, and `.planning/research/2026-12-03-PLAN-REVIEW.md` for the plan review: ranked findings, the user's decisions and the BLOCK ledger.

**Core value:** Help people find and safely connect with their Audio Twin through explainable community matching, then offer privacy-first tools for their own Spotify data.
**Current focus:** Phase 02.1 — Finder slice 1B

## Current Position

Phase: 02.1 (Finder slice 1B) — EXECUTING
Plan: 22 of 22
Status: Ready to execute

## Next Action

0. **Phase 01.2 is complete (2026-12-06).** The owner approved the whole site. Verification passed 12/12. UI review scored 17/24. The code review found no source bugs; WR-02 and WR-03 are fixed.
   - Follow-ups (for `/gsd-quick`, not blocking):
     - spacing literals outside the scale;
     - tokenise the `--spill` hex values;
     - gate hardening from `01.2-REVIEW.md`: WR-01, WR-04 to WR-07;
     - `build.format: 'file'`;
     - the three long gate scripts Repowise flags;
     - a Repowise re-index;
     - the hidden hero side plates load eagerly on phones.
   - Owner-only items:
     - the iPhone/WebKit check;
     - privacy "On this page" nav;
     - the Wave B art repeats (accepted).
   - Deploy blockers: `{CONTROLLER}`, `{GOVERNING_LAW}`, counsel notes, art licences, domain, trademark, and the Turnstile test key. `scripts/check-predeploy.sh` now fails on all of them.
1. **Phase 2 slice 1A is complete (2026-12-07).** Verification passed 8/8; UAT `02-UAT.md` 118 passed, 6 deferred, 0 issues. The owner approved the finder shot set, the D-14 amendment and the "Usually listens" labels ("approved"), and the iPhone/WebKit check ("looks good!").
   - Deferred owner deploy stops (not gaps; `scripts/check-predeploy.sh` fails until done): LEGAL-01 counsel review and the six privacy-text mismatches (02-QUAL02-REVIEW section 6); `{CONTROLLER}`, `{GOVERNING_LAW}`; real mail sender; production Turnstile keys; wrangler login, D1, secrets, Workers Paid; WAF rules and budget alerts; moderators and Cloudflare Access; trademark, domain, legal entity, art licences.
   - Still open in Phase 2: slice 1B (FIND-04, FIND-06 digest, notification centre, admin UI, extra locales, JSON export), planned for Jan 2027.
2. **Next phase:** Phase 3 (partner network), per `phase.complete` routing. Start with `/gsd-discuss-phase 3` when the owner says go; slice 1B may be taken first instead.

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

**Last session:** 2026-12-11T04:21:30.398Z
**Stopped at:** Paused at 02.1-22 Task 3/3: owner rendered review (impeccable shot + iPhone checklist) pending
**Resume file:** .planning/phases/02.1-finder-slice-1b/02.1-22-SUMMARY.md

## Accumulated Context

### Roadmap Evolution

- Phase 1 inserted before the finder: Toolify Landing and Waitlist split out of the finder; phases renumbered (finder 2, partners 3, paid tools 4)
- Phase 1 edited (2026-12-03): reframed as an Audio Twin "finder coming soon" teaser with a waitlist; other tools teased as "coming" with an optional opt-in. Name and directory unchanged.
- Phase 01.1 inserted after Phase 1: Glass revamp: frosted over full art, Refero-led, references-diverse; home first then other pages (URGENT)
- Phase 01.2 inserted after Phase 01.1: Site revamp: owner-chosen direction (01.1 superseded at Plan 07) (URGENT)
- Phase 02.1 inserted after Phase 2: Finder slice 1B (owner: go 1b, 2026-12-08)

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
| Phase 02 P16 | 15 min | 2 tasks | 15 files |
| Phase 02 P17 | 12 min | 3 tasks | 7 files |
| Phase 02 P05 | 40 min | 3 tasks | 11 files |
| Phase 02 P01 | 8 min | 2 tasks | 14 files |
| Phase 02 P02 | 9 min | 2 tasks | 8 files |
| Phase 02 P03 | 19 min | 3 tasks | 14 files |
| Phase 02 P04 | 10 min | 2 tasks | 7 files |
| Phase 02 P06 | 9 min | 3 tasks | 10 files |
| Phase 02 P18 | 4 min | 2 tasks | 4 files |
| Phase 02 P09 | 8 min | 2 tasks | 13 files |
| Phase 02 P07 | 25 min | 2 tasks | 11 files |
| Phase 02 P08 | 15 min | 2 tasks | 6 files |
| Phase 02 P21 | 25 min | 2 tasks | 4 files |
| Phase 02 P10 | 25 min | 2 tasks | 8 files |
| Phase 02 P11 | 15 min | 3 tasks | 11 files |
| Phase 02 P19 | 8 min | 2 tasks | 3 files |
| Phase 02 P20 | 25 min | 2 tasks | 9 files |
| Phase 02 P12 | 62 min | 3 tasks | 17 files |
| Phase 02 P22 | 45 min | 2 tasks | 6 files |
| Phase 02 P13 | 17 min | 3 tasks | 15 files |
| Phase 02 P14 | 130 min | 3 tasks | 16 files |
| Phase 02 P15 | 14.5h wall | 3 tasks | 19 files |
| Phase 02.1 P01 | 9 min | 2 tasks | 7 files |
| Phase 02.1 P02 | 25 min | 3 tasks | 14 files |
| Phase 02.1 P03 | 8 min | 2 tasks | 11 files |
| Phase 02.1 P04 | 12 min | 3 tasks | 4 files |
| Phase 02.1 P05 | 25 min | 3 tasks | 8 files |
| Phase 02.1 P06 | 15min | 2 tasks | 6 files |
| Phase 02.1 P07 | 25 min | 3 tasks | 15 files |
| Phase 02.1 P08 | 8 min | 3 tasks | 12 files |
| Phase 02.1 P09 | 12 min | 2 tasks | 4 files |
| Phase 02.1 P10 | 25min | 3 tasks | 11 files |
| Phase 02.1 P12 | 20 min | 3 tasks | 12 files |
| Phase 02.1 P11 | 10min | 2 tasks | 8 files |
| Phase 02.1 P14 | 25 min | 3 tasks | 9 files |
| Phase 02.1 P13 | 12 min | 2 tasks | 13 files |
| Phase 02.1 P15 | 25 min | 3 tasks | 14 files |
| Phase 02.1 P16 | 45 min | 3 tasks | 17 files |
| Phase 02.1 P17 | 10 min | 3 tasks | 10 files |
| Phase 02.1 P18 | 75 min | 3 tasks | 15 files |
| Phase 02.1 P19 | 24 min | 3 tasks | 13 files |
| Phase 02.1 P20 | 35 min | 3 tasks | 16 files |
| Phase 02.1 P21 | 15min | 2 tasks | 8 files |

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
- [Phase 02]: Plan 16: waitlist.ts imports jsonResponse aliased as json; secrets only named in a wrangler.jsonc comment, vitest bindings fake
- [Phase 02]: 02-17: post.createdBody makes no expiry-email promise (D-14 amendment); flag for owner shot review
- [Phase 02]: 02-17: typegen reads types from .dev.vars.example via wrangler types --env-file
- [Phase 02]: 02-05: windowStart returns no-millisecond ISO (2026-12-06T13:00:00Z); counter keys are kind: + 32 hex of HMAC-SHA256(secret, rl:+raw)
- [Phase 02]: 02-05: GeoNames cities15000 seeded as 34,267 rows into ignored .wrangler/seed/cities.sql; zip sha256 a5ba7224...3cea recorded in SUMMARY
- [Phase 02]: 02-01: Better Auth spike P1-P8 all passed on workerd and D1; D-01 fallback not taken
- [Phase 02]: 02-01: sign-out accepts only an empty or {} JSON body or a form post; allowlist is three routes
- [Phase 02]: 02-02: mail provider stays an owner choice; MAIL_PRIMARY and MAIL_FALLBACK remain stub, qbox and cf adapters tested against mocks only
- [Phase 02]: 02-02: OTP burst keys and hour counters are HMAC digests; global send ceiling counted before Turnstile (plan order), move after if bots drain it
- [Phase 02]: 02-03: verify success reloads /finder/sign-in so safeNext is the only redirect implementation; harness runs on a throwaway D1 with a distinct client IP per fixture sign-in
- [Phase 02]: 02-04: post body is flat (own_*, twin_*, share_email, instagram, discord, other) and error keys reuse those names; renewal after expiry is delete-and-insert in one batch; create order is burst, parse, Turnstile, daily cap, insert
- [Phase 02]: 02-06: compare pre-record copy check against the 01.2 baseline (01.1 is stale for /); retention numbers in legal text come from finder.ts constants; legal-text.ts pinned by LEGAL_SHA256 in rule 9
- [Phase 02]: 02-18: loadViewer takes a defer callback (waitUntil in middleware) and the ban is read per request; liveWhere alias validated against /^[a-z_]+$/
- [Phase 02]: 02-09: edit mode is any unexpired post; geoname id sent as a number (02-04 int() rejects long digit strings); delete redirects to /finder?status=postDeleted
- [Phase 02]: Scoring weights: score = (agrees minus differs) forward plus reverse; city agrees only within one country
- [Phase 02]: getFeed keys = { cursor: CURSOR_HMAC_KEY }, cursor signature bound to the viewer; filter queries count unless the cursor is valid
- [Phase 02]: Card quota: a partly admitted page returns the admitted cards; only a fully refused page is the quota state and flags the day
- [Phase 02]: Artists agree-value shows only shared names; reverse counts are { agrees, comparable, differs, missing }
- [Phase 02]: 02-08: accept also requires the recipient to hold an unexpired, unhidden post with contacts and a non-banned sender (inside the conditional UPDATE), so an exchange is never one-way
- [Phase 02]: 02-08: every request refusal about the target is request_unavailable (404); inbox and pendingCount drop banned and blocked people; declined rows are state only
- [Phase 02]: 02-21: draft restore is event-free (no dispatched change); Clear draft empties allowlisted fields and key
- [Phase 02]: 02-21: forced-colours axe pass disables color-contrast only (axe 4.14 false positives); normal pass still checks contrast
- [Phase 02]: 02-10: country-only cards (tier 2) show no direction badge or line; Mutual and One way would overclaim
- [Phase 02]: 02-11: account deletion also removes verification rows holding the address; a repeat delete keeps max(banned) on the tombstone
- [Phase 02]: 02-11: retention windows (post +30d, tombstone 30d, inactive 12mo, counters 8d, card views 2d, sent mail 7d) enforced by tested cron jobs; reports and moderation_audit outlive deletion, flagged vs privacy text 'nothing else'
- [Phase 02]: 02-19: city radius compare adds a 1 mm tolerance so a point exactly on 60 km agrees (float haversine gave 60.00000000000007)
- [Phase 02]: 02-20: reports are scrubbed of free text and links in deleteAccount's batch and purged by purgeReports at the tombstone window (30 days from filing or resolution); open reports about live users wait for a moderator
- [Phase 02]: 02-20: reported_email_hmac reuses tombstoneHash; block by connection id twice answers 404, by post id 200
- [Phase 02]: 02-12: /admin/reports and its endpoint answer non-moderators with the built site 404 asset (404 status) and an empty 404, because Astro.rewrite cannot reach a prerendered page in the Worker
- [Phase 02]: 02-12: moderation_audit keeps no id or address of a deleted account (replaced by the keyed hash) and is purged at AUDIT_DAYS = TOMBSTONE_DAYS (30); open reports about live users have no time limit
- [Phase 02]: 02-22: preview ember band is 20rem (not the home's 28rem) so the deck above the gate panel stays on void; concealed-card swirls carry data-art-palette for the stripes gate
- [Phase 02]: 02-13: inbox cards come from cardsByPostId (feed scoring, no daily card quota); ?status= picks the Accepted or Declined tab after a plain-form decide; Report and Block stay on every inbox row except declined
- [Phase 02]: Sentinel probe reads the viewer's own served bytes with positive controls; signed-in glass pass runs on a throwaway D1 with the cookie as an env prefix
- [Phase 02]: a11y layout-shift ceiling is 0.0005 not 0 (deterministic 9.8e-6 italic font-swap shift on the signed-in gate; root fix flagged for 02-15)
- [Phase 02]: 02-21 dialog scroll chaining is not fixable in CSS (guide CSS already applied; root overflow lock forbidden by the guide): flagged for 02-15 as a dialogs.ts wheel/touchmove guard
- [Phase 02]: 02-15: dialog scroll chaining fixed with a wheel/touchmove guard (WebKit ignores overscroll-behavior on a non-scrolling dialog); owner iPhone/WebKit check still open
- [Phase 02]: 02-15: finder labels and controls scoped to UI-SPEC type in finder.css; global.css untouched; owner approved the shot set, D-14 copy, Usually listens labels and the four taste calls as built
- [Phase 02.1]: 02.1-01: notification.ref_id is the other user's id for all kinds; MATCH_WINDOW_DAYS = 29 keeps alert-once inside the 30-day purge; locale column has no CHECK
- [Phase 02.1]: Locale resolved once in middleware onto Astro.locals (locale, copy); Viewer.locale optional in type; smoke passes LOCALES_DRAFT explicitly because .dev.vars carries it
- [Phase 02.1]: 02.1-03: only the 22-character playlist id is stored; the card link is rebuilt from a constant; playlistId exists only on CardView behind mayBrowse
- [Phase 02.1]: 02.1-04: unban and restore write their audit row first in the batch, guarded by an EXISTS on the state the UPDATE clears (not changes() across statements); exactly one row under simultaneous calls
- [Phase 02.1]: 02.1-04: admin lists use OR-form keyset cursors bound to moderator key, tab, filters or account; oldestOpen.over is strictly greater than 24 h
- [Phase 02.1]: 02.1-05: runbook re-imports tombstones with INSERT OR REPLACE (live row is newer), drill uses --cwd for migrations apply, execute and export
- [Phase 02.1]: 02.1-06: OTP mail locale read from Better Auth hook ctx.request headers; mail builders take a locale validated by the caller against enabledLocales(env)
- [Phase 02.1]: 02.1-07: no font face swaps after first paint on the finder routes (FONTSWAP 0 late), so FinderLayout adds no preload and the a11y CLS ceiling stays 0
- [Phase 02.1]: 02.1-07: the en-XA crawl checks all rendered text (hidden and closed-dialog text included) and allowlists seeded user text read from the local D1; the skip link, header and footer carry lang=en
- [Phase 02.1]: 02.1-08: toCard starts CardView.reactions at zero and feed reads overwrite it after scoring; removal needs only a visible target, setting needs an own live post
- [Phase 02.1]: Export omits the accepted counterpart's email-kind contact (their account address); other contact kinds stay
- [Phase 02.1]: 02.1-10: inbox.asked takes whole hours; settings privacy/terms links are settings rows; copy.errors stays English
- [Phase 02.1]: 02.1-12: accepted notification is an INSERT OR IGNORE SELECT guarded by state and decided_at, after update and snapshot so res[0] stays the UPDATE; purge cutoff is created_at <= now - 30 days
- [Phase 02.1]: 02.1-11: es and pt-BR drafts keep Wrapped, Audio Twin and Listening Age untranslated, avoid the platform name, and phrase possibly-zero counts as 'Label: n'
- [Phase 02.1]: 02.1-14: strong match = tier 0 plus >= ALERT_MIN_CLUES agreeing clues summed over both directions; re-opting in clears opted_out_at
- [Phase 02.1]: 02.1-13: playlist panel strings live in copy.finder.playlist; the card row strings in copy.finder.card; the link is a server-built canonical href with fixed text
- [Phase 02.1]: 02.1-15: reaction row is interactive in the feed variant and read-only in the inbox variant with no extra flag; success clears the status region first and returns focus to the pressed chip
- [Phase 02.1]: 02.1-16: Updates badge and Mark all as read use unreadCount (all kinds); chip badge stays badgeCount; updates-read form 303 carries status=updatesRead
- [Phase 02.1]: 17: digest unsubscribe token is canonical-only (decode, re-encode, compare) because atob ignores spare trailing bits; digestMessage is async; no sender/postal line in the digest pending counsel
- [Phase 02.1]: 02.1-18: unsubscribe body cap is measured after buffering (formData parsed from the buffered copy), and the invalid redirect carries no token
- [Phase 02.1]: 02.1-19: rateLimited and server statuses render in the Match updates alert (shared status keys, so a data-request limit also shows there); the consent line renders from the frozen English string, never the locale deck
- [Phase 02.1]: 02.1-19: .btn-outline is now a general neutral outlined button in finder.css; one primary per Settings panel (R-55)
- [Phase 02.1]: 02.1-20: the admin post-status filter key is post (status is the flash key); the account page reads the newest event to tell Account unbanned from Post restored; ReportView carries accountId and playlistId
- [Phase 02.1]: 02.1-21: consentVersion 2026-12-v3; match-updates consent line hash pinned per version; LEGAL_SHA256 re-pinned; new copy baseline 02.1-copy-baseline.json
- [Phase 02.1]: 02.1-22: Requests chip = Pending + Updates badge; gone and request rows never New or counted; unread marker is a neutral New badge plus a full 1px heading border (R-36 changed)
