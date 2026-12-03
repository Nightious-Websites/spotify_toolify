---
gsd_state_version: "1.0"
milestone: v1.0
current_phase: 1
current_phase_name: Toolify Landing and Waitlist
status: planning
stopped_at: "Paused before Phase 1 discussion: run /gsd-discuss-phase 1"
last_updated: "2026-12-03T23:43:00.695Z"
state_head: 913fedaf8bc153fdf0286d85511552dd168dbf5f
progress:
  total_phases: 4
  completed_phases: 0
  total_plans: 0
  completed_plans: 0
milestone_name: Toolify launch
---

# Project State

## Project Reference

See `.planning/PROJECT.md` for product decisions, `.planning/REQUIREMENTS.md` for requirements, and `.planning/research/2026-12-03-PLAN-REVIEW.md` for the plan review: ranked findings, the user's decisions and the BLOCK ledger.

**Core value:** Help people find and safely connect with their Audio Twin through explainable community matching, then offer privacy-first tools for their own Spotify data.
**Current focus:** Phase 1 (Toolify landing and waitlist), then Phase 2 finder slice 1A. Implementation has not started.

## Current Position

Phase: 1 of 4 (Toolify Landing and Waitlist)
Plan: none yet. Research-backed drafts exist for Phases 2–4 (`phases/0N-*/0N-DRAFT.md`); Phase 1 notes are in `phases/01-toolify-landing-and-waitlist/01-NOTES.md`.
Status: Planning. On 2026-12-03 the landing page was split into its own Phase 1 and the later phases renumbered (finder 2, partners 3, paid tools 4). Earlier, the review restructured the roadmap from 4 phases to 3: billing is folded into paid tools, and the partner network no longer gates the finder launch.

## Next Action

1. `/gsd-discuss-phase 1` (Audio Twin teaser). Open gray areas: (a) one email field with two separate unticked purposes ("finder launch" and "new tools") or two forms; (b) waitlist storage, D1 or KV; (c) email sender (Resend likely); (d) legal page drafting and the controller field while the entity is undecided; (e) whether the name "Toolify" still fits a twin-first site. Stack is already Astro on Cloudflare Workers.
2. `/gsd-ui-phase 1`, then `/gsd-plan-phase 1`, then execute. Launch blockers below gate deploy only, not build.
3. Finder (Phase 2): settle the "Before Phase 2 (finder) 1A launches" items, then `/gsd-discuss-phase 2` with re-research for Workers.

Research and drafts are not approval to implement or deploy.

## Decisions (2026-12-03 plan review, user)

Name Toolify / `toolify.services`. Order: landing → finder (launches alone) → partners → paid tools. Phase 1 is an Audio Twin "finder coming soon" teaser with a waitlist, and other tools are teased as "coming" with an optional opt-in (changed 2026-12-03; no clue data in Phase 1). Billing folded into the first paid tool. Narrowed filters with evidence-only disclosure. 60-day post expiry. Operator in the USA (Florida). Paid tools are upload-only and run in the browser; Spotify sign-in, API tools and live tracking are in the backlog. Downloader dropped. Plain playlist links, no embeds. Pricing decided before Creem go-live.

## Open Decisions and Blockers

**Before Phase 1 (landing) deploys**
- Trademark knockout search for TOOLIFY in classes 9, 35 and 42 (USPTO "TOOLIFY.AI" exists in 42/35).
- Confirm that the `toolify.services` registration at 2026-12-03 22:03Z (NameCheap) is the user's.
- Legal entity form (sole proprietor or LLC).

**Before Phase 2 (finder) 1A launches**
- Database, auth and email on Workers (D1 + Better Auth, or Supabase from Workers). Stack itself is decided: Astro on Cloudflare Workers + Turnstile.
- Art 27 EU/UK representatives, decided with counsel.
- Named moderator(s) and a backup.
- Budget caps.
- Account-inactivity deletion period (12 months proposed).
- Whether to add Google or Apple sign-in.
- Strong-match alert clue count K (default 1).

**Phase 3**
- Confirm that a two-way federated lookup satisfies "exchange posts in both directions" (PART-02).
- Counsel for the data-sharing agreement and the Art 26 arrangement.
- External reviewer for the v1 embed.

**Phase 4**
- Written legal opinion on charging for export analysis.
- Creem written pre-clearance; legal entity and tax residence on Creem's supported list.
- Pricing model and price.
- Whether to contact Last.fm about commercial use.
- Demand gate (count of "notify me" opt-ins).

**Day-0 task (no code):** the owner requests their own Spotify Account data and Extended streaming history now. Delivery takes up to 30 days, and Phase 4 launch needs real files.

## Session

**Last session:** 2026-12-03T23:43:00.654Z
**Stopped at:** Paused before Phase 1 discussion: run /gsd-discuss-phase 1
**Resume file:** `.planning/.continue-here.md`

## Accumulated Context

### Roadmap Evolution

- Phase 1 inserted before the finder: Toolify Landing and Waitlist split out of the finder; phases renumbered (finder 2, partners 3, paid tools 4)
- Phase 1 edited (2026-12-03): reframed as an Audio Twin "finder coming soon" teaser with a waitlist; other tools teased as "coming" with an optional opt-in. Name and directory unchanged.
