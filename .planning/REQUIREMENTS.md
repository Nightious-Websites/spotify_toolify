# Toolify Requirements

Status: revised 2026-12-03 after the plan review (`.planning/research/2026-12-03-PLAN-REVIEW.md`). Nothing has been implemented or validated. "Amended" marks wording the user changed in review; new IDs were added in review.

## Brand and landing

- [x] BRAND-01 (new): The product is named Toolify (`toolify.services`). No name, domain, identifier, sender, cookie, API host or package contains "Spotify" or starts with "Spot". "for Spotify" may be used descriptively, with "Not affiliated with or endorsed by Spotify AB" on every surface. spotifyhub.com is not used. A trademark clearance search precedes launch.
- [x] HOME-01 (new; amended 2026-12-03, Phase 1 discussion): A Toolify landing page explains the Audio Twin finder and deploys together with the finder launch. It has one optional, unticked email opt-in for all future Toolify launches (single opt-in, stored in D1, no email sent) and a self-serve removal form. The page collects no Audio Twin clue data and has legal pages live before the first address is collected.

## Finder launch

- [x] FIND-01 (amended): Adults register by email OTP and create, edit and delete one post. The post holds their own details and the Wrapped clues about their twin, using the verified field set: "close to" city + country for both sides (required); and optionally Age as shown (account age, not Listening Age), Star sign, Usually listens, Joined month/year, and shared artists, genre and gift song. City input uses GeoNames cities15000 with a free-text fallback.
- [x] FIND-02: Visitors see a 3-card real-post preview that shows no clue, location, contact or playlist data. Authentication and a post are required for further scrolling and filtering, enforced on the server.
- [x] FIND-03 (amended): Browse cards ranked by directional matching (each direction scored separately; "Mutual" only when both agree). Filter only by location tier and "mutual only". Show a candidate's city and country, and their other clue values only where they agree with the viewer's own twin clues. Show agreeing, conflicting and missing evidence without claiming identity verification.
- [ ] FIND-04 (amended): Posts may include a validated Spotify playlist link, shown as a plain link with no Spotify embed or other Spotify-hosted content. Signed-in users with a post can add emoji reactions. *Slice 1B (not built in 1A).*
- [x] FIND-05: Users can send a connection request with an optional note. The recipient accepts or declines. Only the contact details the owner chose are revealed upon acceptance.
- [ ] FIND-06: Notify recipients of requests on site and by email (batched to at most 1 per recipient per hour). Users may opt in to a daily digest of strong new matches (both directions match on city + country, plus at least K agreeing clues). *Phase 2 slice 1A (2026-12-07): on-site badge and hourly-batched request mail built; the daily digest is slice 1B, so left open.*
- [x] SAFE-01: Participation is restricted to adults (18+ confirmation). Users can decline, block and report, and a repeat request after a decline is prevented.
- [x] SAFE-02: Named moderators review reports (24-hour target) and act on content or accounts. Moderators are notified by email and Discord webhook, with no PII in either. *Phase 2 slice 1A (2026-12-07): built; naming the moderators and the 24-hour commitment is an owner deploy stop.*
- [ ] ABUSE-01 (new): Anti-scraping and re-identification controls: *Finder scope done in Phase 2 slice 1A (2026-12-07; per-IP WAF rules are an owner deploy stop); partner-API scope is Phase 3, so left open.*
  - Turnstile on sign-in and post creation.
  - Per-account view and filter quotas, and capped cursor paging with no totals.
  - Evidence-only clue disclosure (FIND-03).
  - New posts are delayed before they appear.
  - Gated routes are `noindex`, with per-IP WAF limits and no bulk export.
  - Partner APIs expose no list endpoint and are capped per key.
- [x] DATA-01 (new): Each post expires 60 days after creation and is hard-deleted 30 days later. Posts carry `season` and `clue_schema_version`, and matching never crosses seasons. A deleted account leaves only the locked 30-day abuse tombstone, and backups age out within 30 days (D1 Time Travel on Workers Paid; D-07).
- [x] OPS-01 (new): Email and cost capacity: *Phase 2 slice 1A (2026-12-07): built (OTP, mail failover, cost model in README); budget alarms and a real mail sender are owner deploy stops.*
  - OTP sign-in with long sessions.
  - The Supabase auth email limit is raised above the expected peak hour, with an overflow provider ready.
  - Budget alarms are in place.
  - A low/base/spike cost model is maintained (about $65/month at the floor; $480–1,050 in a 200k-signup spike month).
- [ ] LEGAL-01 (new): Privacy and legal set, live before any data is collected: *Finder drafts and rights flow built in Phase 2 slice 1A (2026-12-07); not live until counsel review (02-QUAL02-REVIEW section 6, `{CONTROLLER}`, `{GOVERNING_LAW}`); partner disclosures are Phase 3. Left open.*
  - Privacy policy covering the controller, the data collected, lawful bases, processors with DPAs, US transfers, retention and rights.
  - Terms of service, a short DPIA, and a decision on the Art 27 EU/UK representatives (US operator).
  - A rights-request flow: self-serve deletion, plus export within one month.
  - Consent per named partner, and an Art 19 disclosure log for partner sharing.

## Partner network (after finder launch)

- [ ] PART-01 (amended): For each named partner, the author makes a deliberate yes/no choice to share a post with that partner, and can withdraw it in one click. A new partner requires a fresh opt-in. Shared data is clues and an optional playlist link, never private contact details.
- [ ] PART-02 (amended): A two-way partner exchange with manually approved partners and managed, rotatable credentials. v0 uses a federated match lookup (no copies), so edits, removals, withdrawals and expiry apply on the next query and unreachable partners are hidden. A replicated feed with tombstones is v1, only if needed.
- [ ] PART-03 (amended): Include partner results alongside local posts, label their source and link to the original. Cross-site connection requests come in v1 for partners that implement them; the link is the fallback.
- [ ] PART-04 (amended): v0 provides OpenAPI documentation, examples, a test partner double and test access. v1 adds a generated client and a full embeddable finder with Toolify-hosted sign-in. No live partner is required.

## Paid hub

- [ ] HUB-01 (amended): The hub offers paid tools that work from the user's own Spotify data export, processed in the user's browser and never uploaded. Listening statistics ("Toolify Stats") come first, then playlist CSV export with a duplicate report. No v1 tool calls the Spotify Web API.
- [x] HUB-02 (closed 2026-12-03, will not build): No downloader, ripper or audio-sourcing feature in any form, free or paid. Reasons: Creem's prohibited list, Spotify Developer Terms IV on stream ripping, and content rights. Metadata export is covered by HUB-01.
- [ ] HUB-03 (amended): One Creem subscription unlocks all available paid tools, including lifecycle management and entitlement changes. It goes live only together with the first cleared tool. Price and model (monthly by default) are decided before go-live.
- [ ] LEGAL-02 (new): Subscription consumer-law compliance: renewal terms at checkout, consent to immediate performance, an EU withdrawal button, a two-step cancel flow (DE §312k), California ARL consent records and annual reminders, and billing record retention.

## Cross-cutting

- [x] QUAL-01 (amended): Responsive, accessible (WCAG 2.2 AA) mobile-first design inspired by the supplied Wrapped references, with a distinct Toolify identity (no Spotify green or Wrapped wordmark). English at launch with all copy externalized; more languages follow traffic.
- [ ] QUAL-02: Review upstream licenses, platform terms, content rights, privacy, abuse prevention and operational needs before each release. *Done for Phase 1 and Phase 2 slice 1A (02-QUAL02-REVIEW.md); repeats before each release, so left open.*

## Backlog (v2)

- HUB-04 (moved from v1 on 2026-12-03): Spotify sign-in and API-dependent tools (live tracking, in-place dedup). Out of scope until Toolify is a registered organisation with an approved Spotify extended-quota application (current criteria include ≥250k MAU). No v1 feature uses the Spotify Web API, including development mode, or asks users for their own client IDs. Live tracking through Last.fm would need Last.fm's prior commercial consent.

## Traceability

| Requirement | Phase | Draft work package |
| --- | --- | --- |
| BRAND-01 | 1 (all surfaces in 2–4) | 01 NOTES; 02 Decisions + WP1; 03 WP4; 04 WP3 |
| HOME-01 | 1 | 01 NOTES |
| FIND-01 | 2 | 02 WP2 |
| FIND-02, FIND-03 | 2 | 02 WP3 |
| FIND-04 | 2 (1B) | 02 WP3 |
| FIND-05 | 2 | 02 WP4 |
| FIND-06 | 2 | 02 WP5 |
| SAFE-01 | 2 | 02 WP2, WP4 |
| SAFE-02 | 2 | 02 WP4 |
| ABUSE-01 | 2 (finder), 3 (partner API) | 02 WP3; 03 WP3 |
| DATA-01 | 2 | 02 WP2 |
| OPS-01 | 2 | 02 WP1 |
| LEGAL-01 | 1 (waitlist), 2 (finder), 3 (partners) | 01 NOTES; 02 WP6; 03 WP1, WP2 |
| PART-01 | 3 | 03 WP2 |
| PART-02, PART-03 | 3 | 03 WP1, WP3 |
| PART-04 | 3 | 03 WP4 |
| HUB-01 | 4 | 04 WP1, WP2, WP4 |
| HUB-02 | closed | 04 Decisions |
| HUB-03 | 4 | 04 WP3 |
| LEGAL-02 | 4 | 04 WP3 |
| QUAL-01 | 2 | 02 WP1, WP6 |
| QUAL-02 | All phases | 02 WP6; 03 WP5; 04 WP1 |
| HUB-04 | Backlog (v2) | — |
