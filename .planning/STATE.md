---
gsd_state_version: "1.0"
milestone: v1.0
current_phase: "01.1"
current_phase_name: Glass revamp
status: executing
stopped_at: Completed 01.1-06-PLAN.md
last_updated: "2026-12-05T05:35:20.887Z"
state_head: 1fde9556856ae8f279a8d5801c9e327ea308d91f
progress:
  total_phases: 5
  completed_phases: 1
  total_plans: 16
  completed_plans: 12
milestone_name: Toolify launch
---

# Project State

## Project Reference

See `.planning/PROJECT.md` for product decisions, `.planning/REQUIREMENTS.md` for requirements, and `.planning/research/2026-12-03-PLAN-REVIEW.md` for the plan review: ranked findings, the user's decisions and the BLOCK ledger.

**Core value:** Help people find and safely connect with their Audio Twin through explainable community matching, then offer privacy-first tools for their own Spotify data.
**Current focus:** Phase 01.1 — Glass revamp

## Current Position

Phase: 01.1 (Glass revamp) — EXECUTING
Plan: 7 of 10
Status: Ready to execute

## Next Action

1. **Waiting on the owner:** review home page round 2 (darker, depth, motion, blank space filled; 2026-12-04) live in Orca, and decide two things: keep or remove the "Audio Twin finder" sticker (the Impeccable craft floor bans an eyebrow above the h1; the direction contract pins it), and whether the rings' single arrival ripple plus scroll swell is enough "pulse" (an endless loop would need a pause control, which needs new copy). Round 1 is superseded. After approval, carry the look to `/remove`, the legal pages and the 404 page, then branch `gsd/phase-02-free-audio-twin-finder` from the Phase 1 branch and run `/gsd-autonomous --only 2`. Phase 2 is on hold until then.
2. Phases 2–4 must be **re-researched for Workers** at plan time. The pre-Workers research is archived at `.planning/research/pre-workers/` and serves as input only, not as the current RESEARCH.md.
3. The blockers below gate deploy or go-live only, not build. Autonomous runs continue past them, and no deploy happens without the owner.

Research and drafts are not approval to implement or deploy.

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

## Session

**Last session:** 2026-12-05T05:35:20.781Z
**Stopped at:** Completed 01.1-06-PLAN.md
**Resume file:** None

## Accumulated Context

### Roadmap Evolution

- Phase 1 inserted before the finder: Toolify Landing and Waitlist split out of the finder; phases renumbered (finder 2, partners 3, paid tools 4)
- Phase 1 edited (2026-12-03): reframed as an Audio Twin "finder coming soon" teaser with a waitlist; other tools teased as "coming" with an optional opt-in. Name and directory unchanged.
- Phase 01.1 inserted after Phase 1: Glass revamp: frosted over full art, Refero-led, references-diverse; home first then other pages (URGENT)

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
