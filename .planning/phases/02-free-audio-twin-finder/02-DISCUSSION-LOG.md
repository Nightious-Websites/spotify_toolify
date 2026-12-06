# Phase 2: Free Audio Twin Finder - Discussion Log (Assumptions Mode)

> **Audit trail only.** Do not use this file as input to planning, research or execution agents.
> The decisions are captured in CONTEXT.md; this log preserves the analysis behind them.

**Date:** 2026-12-06
**Phase:** 02-free-audio-twin-finder
**Mode:** assumptions (`--auto`)
**Areas analyzed:** Auth and email; Data model and lifecycle; Matching, gate and anti-scraping; Rendering, design and scope

## Assumptions Presented

| Area | Assumption | Confidence |
|---|---|---|
| Auth | Better Auth email-OTP on D1, `/api/auth/*`, long session | Confident (owner-locked) |
| Auth | Turnstile, Rate Limiting binding and 18+ timestamp on OTP request | Confident |
| Auth | Qboxmail primary through one send function; overflow sender; transport undecided | Unclear |
| Data | One data-access module applies every visibility filter; conditional UPDATEs | Confident |
| Data | Typed clue columns; season, schema version and 60-day expiry; no brand-mark column names | Likely |
| Data | Expiry enforced at read time; cron for hard delete via a custom Worker entry | Likely |
| Data | Backups promise changes from 7 to 30 days (D1 Time Travel) | Likely |
| Matching | Pure TypeScript directional scoring on a pool narrowed by country in SQL; 60 km or same GeoNames id | Likely |
| Matching | Gate and disclosure enforced in the server response; conflicting values never sent | Confident |
| Matching | Bursts on Rate Limiting bindings; quotas as D1 counters; cursor paging | Likely |
| Matching | D1 `cities` table and typeahead seeded from GeoNames | Likely |
| Rendering | SSR under `/finder`, header middleware, `run_worker_first` | Likely |
| Rendering | V3 system reused; Operate mode; copy in `site.ts` | Likely |
| Scope | Slice 1A only | Confident |
| Scope | `legal-text.ts` unfrozen for LEGAL-01 | Confident |
| Scope | Moderation path without the 1B admin UI | Unclear |
| Scope | Everything built locally; owner stops listed | Confident |

Evidence for each assumption (file paths) is in CONTEXT.md and in the analyzer output.

## Corrections Made

None. The run used `--auto`.

## Auto-Resolved

- **Email transport:** keep Qboxmail, the owner's choice, as primary, with Cloudflare Email Sending as overflow. Research decides the transport and checks the cap. If the cap is too low, it becomes an owner stop.
- **Moderation:** a minimal `/admin/reports` page, gated by a moderator allowlist and Cloudflare Access in production. The alternative was audited `wrangler d1` scripts.

## External Research

Deferred to `/gsd-plan-phase 2` research. The topics are listed under the analyzer's "Needs External Research":
- Qboxmail caps and transport
- Cloudflare Email Sending
- Better Auth on workerd and D1
- D1 limits and Time Travel retention
- Rate Limiting binding behaviour
- cron with a custom Astro entry
- Astro `security.csp`
- GeoNames size and attribution
- WAF plan tiers
