---
gsd_state_version: "1.0"
milestone: v1.0
current_phase: 1
current_phase_name: Toolify Landing and Free Audio Twin Finder
status: planning
stopped_at: "Plan review complete; research, findings and revised drafts committed; Phase 1 discussion still unfinished"
last_updated: "2026-12-03T23:00:00Z"
milestone_name: Toolify launch
---

# Project State

## Project Reference

See `.planning/PROJECT.md` for product decisions, `.planning/REQUIREMENTS.md` for requirements, and `.planning/research/2026-12-03-PLAN-REVIEW.md` for the plan review: ranked findings, the user's decisions and the BLOCK ledger.

**Core value:** Help people find and safely connect with their Audio Twin through explainable community matching, then offer privacy-first tools for their own Spotify data.
**Current focus:** Phase 1 slice 0 (Toolify landing page), then finder slice 1A. Implementation has not started.

## Current Position

Phase: 1 of 3 (Toolify Landing and Free Audio Twin Finder)
Plan: none yet. Research-backed drafts exist for all three phases (`phases/0N-*/0N-DRAFT-PLAN.md`).
Status: Planning. The review restructured the roadmap from 4 phases to 3: billing is folded into paid tools, and Phase 2 no longer gates the finder launch.

## Next Action

1. The user settles the open launch blockers below, starting with the trademark search and domain ownership.
2. Finish the Phase 1 discussion: carry forward `01-DISCUSSION-NOTES.md` and the review decisions without re-asking, then decide the remaining Phase 1 items.
3. Run `/gsd-ui-phase 1`, then `/gsd-plan-phase 1` to produce executable plans (slice 0 first).

Research and drafts are not approval to implement or deploy.

## Decisions (2026-12-03 plan review, user)

Name Toolify / `toolify.services`. Order: landing → finder (launches alone) → partners → paid tools. Landing page only, with no Audio Twin content. Billing folded into the first paid tool. Narrowed filters with evidence-only disclosure. 60-day post expiry. Operator in the USA (Florida). Paid tools are upload-only and run in the browser; Spotify sign-in, API tools and live tracking are in the backlog. Downloader dropped. Plain playlist links, no embeds. Pricing decided before Creem go-live.

## Open Decisions and Blockers

**Before slice 0 launches**
- Trademark knockout search for TOOLIFY in classes 9, 35 and 42 (USPTO "TOOLIFY.AI" exists in 42/35).
- Confirm that the `toolify.services` registration at 2026-12-03 22:03Z (NameCheap) is the user's.
- Legal entity form (sole proprietor or LLC).

**Before 1A launches**
- Approve the stack (recommended: Next.js + Supabase Pro + Vercel Pro + Resend Pro + Turnstile).
- Art 27 EU/UK representatives, decided with counsel.
- Named moderator(s) and a backup.
- Budget caps.
- Account-inactivity deletion period (12 months proposed).
- Whether to add Google or Apple sign-in.
- Strong-match alert clue count K (default 1).

**Phase 2**
- Confirm that a two-way federated lookup satisfies "exchange posts in both directions" (PART-02).
- Counsel for the data-sharing agreement and the Art 26 arrangement.
- External reviewer for the v1 embed.

**Phase 3**
- Written legal opinion on charging for export analysis.
- Creem written pre-clearance; legal entity and tax residence on Creem's supported list.
- Pricing model and price.
- Whether to contact Last.fm about commercial use.
- Demand gate (count of "notify me" opt-ins).

**Day-0 task (no code):** the owner requests their own Spotify Account data and Extended streaming history now. Delivery takes up to 30 days, and Phase 3 launch needs real files.

## Session

**Last session:** 2026-12-03T23:00:00Z
**Stopped at:** Plan review complete; see `.planning/research/2026-12-03-PLAN-REVIEW.md`
**Resume file:** `.planning/.continue-here.md`
