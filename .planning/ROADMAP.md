# Toolify Roadmap

Revised 2026-12-03 after the plan review (`.planning/research/2026-12-03-PLAN-REVIEW.md`). The order agreed with the user is: landing page → finder (launches on its own) → partner network → paid tools, with billing folded into the first paid tool. Estimates are for a solo developer and are not commitments. On 2026-12-03 the landing page was split out of the finder phase into its own Phase 1, so it ships in days and isn't blocked by finder decisions. Later that day Phase 1 became an Audio Twin teaser; the Phase 1 discussion then replaced the teaser-first deploy with a joint launch: Phase 1 is built now and deploys together with the Phase 2 finder (`phases/01-toolify-landing-and-waitlist/01-CONTEXT.md`). Stack: Astro on Cloudflare Workers (`PRODUCT.md`). Phase 1 was built and verified on 2026-12-04 (not deployed). Phase 2 slice 1A was built and verified on 2026-12-07 (not deployed; slice 1B still open).

## Phase 1: Toolify Landing and Waitlist

**Goal:**
- Build the Toolify landing page explaining the Audio Twin finder, with one optional, unticked email opt-in for all future Toolify launches (single opt-in, stored in D1, no email sender). Its count is the Phase 4 demand signal.
- A self-serve removal form (email + Turnstile) deletes an address.
- Turnstile, the signup privacy notice and terms, and the non-affiliation footer.
- No Audio Twin clue data is collected. "Audio Twin" and "Spotify Wrapped" appear only as descriptive text, not as a brand.

**Success:**
- The page explains the Audio Twin finder.
- A visitor can join the list under published legal terms; a submission without a valid Turnstile token is rejected.
- Legal pages are live before the first email address is collected.
- No surface, identifier, cookie or sender uses the Spotify mark.

**Estimate:** 1–2 pd. Deploys together with the Phase 2 finder launch, and waits for the trademark search, domain confirmation and legal entity.

**Depends on:** Nothing

**Requirements:** HOME-01, BRAND-01, LEGAL-01 (waitlist scope). **UI hint:** yes.

**Plans:** 6/6 plans complete

Plans:
**Wave 1**
- [x] 01-01-PLAN.md — Pinned toolchain and the signup tracer: home page to Worker to Turnstile to local D1 (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01-02-PLAN.md — Self-serve removal endpoint and the full server test suite: edges, abuse paths, rate limit (wave 2)
- [x] 01-03-PLAN.md — Design tokens, shared layout and footer, and the home page that explains the finder, plus the OG image (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01-04-PLAN.md — Complete signup form states, the /remove page and the static security headers (wave 3)
- [x] 01-05-PLAN.md — Draft privacy notice and terms, 404 page, brand guard script and README (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 01-06-PLAN.md — Phase smoke over all pages, Impeccable audit and the owner's screenshot review (wave 4)

### Phase 01.1: Glass revamp (INSERTED)

**Status:** Wave A delivered, then superseded by 01.2 (owner rejected the per-section art bands at Plan 07, 2026-12-05; see 01.1-07-SUMMARY.md).

**Goal:**
- Glassmorphism revamp across the site, "frosted over full art": thermal art from `references/` becomes a large backdrop behind whole sections; panels, the receipt, chips and the form become frosted glass (blur, translucent tint, bright rim) with the art glowing through.
- Refero-led (styles, screens, flows) and references-diverse: a distinct reference set and palette per section, not one scheme.
- Home first, owner review live in Orca, then `/remove`, legal, 404, header and footer in the same phase.

**Success:**
- The owner approves the home page in Orca before the other pages are carried over.
- Text on glass meets WCAG 2.2 AA measured over the brightest art behind each panel; motion is off under reduced motion.
- `backdrop-filter` stays within the spec's budget; CLS 0, LCP stays the hero crop, no horizontal scroll at 320–2560.
- IDs, data hooks, form behaviour and copy unchanged; no platform green, no "Spotify" in any surface name.

**Requirements:** HOME-01, BRAND-01 (design revamp; no new requirements). **UI hint:** yes.
**Depends on:** Phase 1
**Plans:** 6/10 plans executed; 07 not approved (direction change); 08–10 superseded

Plans:
**Wave A (home)**
- [x] 01.1-01-PLAN.md — Tracer: hero glass card over bd-hero end to end (copy-freeze baseline first, crop pipeline, manifest, Field, glass core), drift removed; static gate check-glass-css.sh
- [x] 01.1-02-PLAN.md — Rendered verification harness: browser lib, glass-contrast, glass-layout, glass-scroll, glass-suite.sh (self-checked)
- [x] 01.1-03-PLAN.md — Crop pipeline asserts (--check, --self-check) and seven Wave A backdrops, eye-checked
- [x] 01.1-04-PLAN.md — Steps triptych, ticker band and example receipt on glass
- [x] 01.1-05-PLAN.md — Trust panel and signup panel on glass; legacy field crops and depth tokens removed
- [x] 01.1-06-PLAN.md — Wave A suite and contrast ladder; Impeccable review batch (critique A/B, audit, motion, finish) and fix batch
- [x] 01.1-07-PLAN.md — (not approved: direction change → 01.2) Owner review of the home page in Orca via the LAN relay (blocking; Wave B waits)

**Wave B (rest of site, after approval)**
- [~] 01.1-08-PLAN.md — (superseded by 01.2) Tracer: /remove glass panel via the Base backdrop slot; 404 panel, legal glow, glass header chips; footer unchanged
- [~] 01.1-09-PLAN.md — (superseded by 01.2) Wave B suite and tuning; Impeccable review batch and fix batch
- [~] 01.1-10-PLAN.md — (superseded by 01.2) Final gates and site health, phase-end shot review, DESIGN.md / design.json / surface briefs / STATE.md

### Phase 01.2: Site revamp: owner-chosen direction (INSERTED)

**Goal:**
- Full site revamp in a direction the owner picks from live mockups (Dark editorial, Ambient canvas, Bento board), refined through a variant round, then applied consistently to home, `/remove`, legal, 404, header and footer.
- Refero-led with fresh references per direction (none reused from 01.1); a distinct `references/` art set per direction, at least 3 art families per page.
- Owner-approved new copy (legal, consent and form wording stay frozen).

**Success:**
- The owner approves the direction sketches, the variant sketches, the Wave A live review and the phase-end shots.
- Anti-stripe: at most one page-level art field; full-bleed swirl surfaces allowed (D-02/D-03 amended 2026-12-05) but no two adjacent full-bleed sections share a family or palette.
- WCAG 2.2 AA on rendered pixels; motion off under reduced motion; CLS 0; LCP is the intended hero asset; no horizontal scroll at 320–2560.
- IDs, data hooks and form behaviour unchanged; no platform green, no "Spotify" in any surface name.

**Requirements:** HOME-01, BRAND-01 (design revamp; no new requirements). **UI hint:** yes.
**Depends on:** Phase 1
**Plans:** 15/15 plans complete

Plans:
**Wave 1**
- [x] 01.2-01-PLAN.md — Tracer: V3 masthead and three plates in self-hosted V3 type; gate rails (frozen set, inline-script rule, copy-freeze routes)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 01.2-02-PLAN.md — V3 glass levels and rule 12, controls and alert, chapter accents, depth vocabulary

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 01.2-03-PLAN.md — Steps chapter, fine-print bento, chip script bundled and never inlined

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 01.2-04-PLAN.md — Glass receipt exhibit, signup on glass, 01.1 cleanup, rules 10 and 7

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 01.2-05-PLAN.md — Glass rail and V3 footer, og-image source on League Gothic, Wave A art prune

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 01.2-06-PLAN.md — Layout gates: blur cap, fold, dense run, font-swap CLS, frozen depth gate

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 01.2-07-PLAN.md — Hardened anti-stripe gate, suite wiring, V3 contrast, full Wave A suite green

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 01.2-08-PLAN.md — Two-step copy re-baseline, review evidence, Wave A reviewer batch (orchestrator)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 01.2-09-PLAN.md — Wave A fix batch, reviewer re-check, owner live review (blocking)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 01.2-10-PLAN.md — Owner decision on the thin photo pool (blocking), Wave B art research and ev3 crops

**Wave 11** *(blocked on Wave 10 completion)*
- [x] 01.2-11-PLAN.md — Plate-page frame and V3 panels; /privacy and /terms with three plates each

**Wave 12** *(blocked on Wave 11 completion)*
- [x] 01.2-12-PLAN.md — /remove and 404 on glass over their plates; full Wave B suite green

**Wave 13** *(blocked on Wave 12 completion)*
- [x] 01.2-13-PLAN.md — Whole-site gates, Wave B evidence, Wave B reviewer batch (orchestrator)

**Wave 14** *(blocked on Wave 13 completion)*
- [x] 01.2-14-PLAN.md — Wave B fix batch, re-check, owner review of every route with phase-end shots (blocking)

**Wave 15** *(blocked on Wave 14 completion)*
- [x] 01.2-15-PLAN.md — Final prune, og.png re-render, surface briefs, DESIGN.md via documenter, final gates

## Phase 2: Free Audio Twin Finder

**Goal:**
- Launch the finder (slice 1A), with:
  - email OTP accounts, adult participation, and structured directional clues;
  - a concealed preview and a server-enforced post gate, evidence-based ranking and narrowed filters;
  - private connection requests, block/report and moderation;
  - anti-scraping controls, 60-day post expiry, and the legal and privacy set.
- Complete reactions, playlist links, alerts, admin UI and i18n in slice 1B.

**Success:**
- A user can create a post, discover and assess candidates with directional evidence, and privately connect after mutual acceptance.
- An administrator can handle reports.
- Scripted enumeration is stopped by quotas, and expired posts disappear.
- The finder does not depend on the Spotify API, and no surface uses the Spotify mark in its name.

**Estimate:** 1A is ≈9.5 pd; 1B is 12–16 pd (Jan 2027). Re-estimate after re-research for Workers.

**Depends on:** Phase 1

**Requirements:** BRAND-01 (finder surfaces), FIND-01–06, SAFE-01–02, ABUSE-01, DATA-01, OPS-01, LEGAL-01 (finder), QUAL-01, QUAL-02. **UI hint:** yes.

**Plans:** 22/22 plans complete in 10 waves (slice 1A; FIND-04 is 1B)

Plans:
**Wave 1**
- [x] 02-16-PLAN.md — Worker rails: wrangler config, custom entry with cron, header mirror, viewer seam, finder constants, shared JSON helpers, vitest bindings (wave 1)
- [x] 02-17-PLAN.md — Finder copy deck in site.ts, brand Rule D, predeploy guards and typegen inputs (wave 1)
- [x] 02-05-PLAN.md — GeoNames cities seed, cities table and lookup endpoint; exact D1 rate counters (wave 1)

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02-01-PLAN.md — Tracer: emailed-code sign-in on Better Auth to /finder/settings; spike checks P1-P8, sign-in fixture, signed-in header parity (wave 2)

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 02-02-PLAN.md — Mail transports (Qboxmail HTTP, Cloudflare Email, stub) with failover; OTP limits and global ceiling; cost model (wave 3)
- [x] 02-03-PLAN.md — Finder shell and nav, sign-in UI, rendered harness runner (wave 3)
- [x] 02-04-PLAN.md — Finder schema, post create/edit/delete/renew API with write limits (wave 3)
- [x] 02-06-PLAN.md — Finder privacy and terms drafts, DPIA draft, DATA-01 30-day backups, freeze re-pins (wave 3)

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 02-09-PLAN.md — Post editor with city typeahead and shared dialogs (wave 4)
- [x] 02-18-PLAN.md — Shared live filter, ban-aware viewer, DAL grep gate (wave 4)

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 02-07-PLAN.md — Directional scoring, disclosure, signed cursor, quotas, preview data (wave 5)
- [x] 02-08-PLAN.md — Requests, accept/decline with contact snapshots, outbox and drain, inbox data (wave 5)
- [x] 02-21-PLAN.md — Editor draft (no contacts), long text, 320px and forced-colours hardening (wave 5)

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 02-10-PLAN.md — /finder evidence feed with filters, paging and quota states (wave 6)
- [x] 02-11-PLAN.md — Account deletion, data request, settings panels, retention cron jobs (wave 6)
- [x] 02-19-PLAN.md — Scoring edge-case tests and the scorer benchmark (wave 6)
- [x] 02-20-PLAN.md — Block, report and PII-free moderator alerts (wave 6)

**Wave 7** *(blocked on Wave 6 completion)*
- [x] 02-12-PLAN.md — Moderator reports page, hide/restore/ban/dismiss, silent banned sign-in refusal (wave 7)
- [x] 02-22-PLAN.md — /finder signed-out Persuade preview, gate states, shared sprite and motion consolidation (wave 7)

**Wave 8** *(blocked on Wave 7 completion)*
- [x] 02-13-PLAN.md — Request, report and block dialogs, requests inbox, pending badge (wave 8)

**Wave 9** *(blocked on Wave 8 completion)*
- [x] 02-14-PLAN.md — Rendered gates: finder smoke, sentinel, glass suite, a11y sweep (wave 9)

**Wave 10** *(blocked on Wave 9 completion)*
- [x] 02-15-PLAN.md — Phase close: all gates, Impeccable polish, QUAL-02 record, owner shot review (blocking) (wave 10)

**Cross-cutting constraints:** <!-- gsd:generated -->
- Four sub-nav chips with a two-digit pending badge wrap to two rows at 320px and stay 48px tall
- The order is total: tier, then score descending, then published_at descending, then id
- Each dialog scrolls inside itself at 320x568 with the keyboard open, and the page behind never scrolls

### Phase 02.1: Finder slice 1B (INSERTED)

**Goal:**
- Complete the finder (slice 1B) on top of the approved slice 1A:
  - validated playlist links (plain link, no embed) and emoji reactions on posts;
  - strong-match alerts, an opt-in daily digest and an on-site notification centre;
  - the full moderator admin UI;
  - extra locales for the finder surfaces;
  - self-serve JSON data export and a tested backup restore drill.

**Success:**
- A signed-in user with a post can add a playlist link and react to posts; nothing Spotify-hosted is embedded.
- A user who opts in gets at most one digest a day, listing only strong two-way matches, and can opt out in one step.
- A moderator can work the report queue and user history from the admin UI.
- Finder surfaces render in every supported locale with no hard-coded strings.

**Requirements**: FIND-04, FIND-06 (daily digest), SAFE-02 (admin UI), QUAL-01, QUAL-02. **UI hint:** yes.
**Estimate:** ≈24.5 pd (range 19–30; re-estimated in 02.1-RESEARCH.md, replacing 12–16 pd).
**Depends on:** Phase 2
**Plans:** 14/22 plans executed

Plans:
**Wave 1**
- [x] 02.1-01-PLAN.md — Schema (migration 0007), constants, fake secrets and seed helpers

**Wave 2** *(blocked on Wave 1 completion)*
- [x] 02.1-02-PLAN.md — Locale mechanism: decks, registry, pseudo-locale, resolver, draft gating
- [x] 02.1-03-PLAN.md — Playlist link server side: parser, post input, storage, card field
- [x] 02.1-04-PLAN.md — Admin data layer: keyset queue, SLA figure, account history, unban, restore, audit
- [x] 02.1-05-PLAN.md — Restore drill script, re-erasure and owner runbook

**Wave 3** *(blocked on Wave 2 completion)*
- [x] 02.1-06-PLAN.md — Locale-aware sign-in code and notice mails
- [x] 02.1-07-PLAN.md — First UI plan: locale e2e crawl, sign-in, header, feed and card localized, font preload (R-52)
- [x] 02.1-08-PLAN.md — Reactions server: endpoint, counts on cards, block and ban cleanup
- [x] 02.1-09-PLAN.md — Self-serve data export endpoint and smoke probes

**Wave 4** *(blocked on Wave 3 completion)*
- [x] 02.1-10-PLAN.md — Requests, post and settings pages localized
- [x] 02.1-12-PLAN.md — Notifications server: writes, read marker, cleanup

**Wave 5** *(blocked on Wave 4 completion)*
- [x] 02.1-11-PLAN.md — es and pt-BR draft decks, enabled behind the draft switch
- [x] 02.1-14-PLAN.md — Digest evaluator, digest outbox kind and match-updates preference

**Wave 6** *(blocked on Wave 5 completion)*
- [x] 02.1-13-PLAN.md — Playlist UI: editor panel and card row

**Wave 7** *(blocked on Wave 6 completion)*
- [ ] 02.1-15-PLAN.md — Reactions UI: reaction row, editor tile and live updates

**Wave 8** *(blocked on Wave 7 completion)*
- [ ] 02.1-16-PLAN.md — Updates centre: segment, rows and nav badge

**Wave 9** *(blocked on Wave 8 completion)*
- [ ] 02.1-17-PLAN.md — Digest mail with signed unsubscribe link and one-click headers

**Wave 10** *(blocked on Wave 9 completion)*
- [ ] 02.1-18-PLAN.md — Unsubscribe page and one-click endpoint

**Wave 11** *(blocked on Wave 10 completion)*
- [ ] 02.1-19-PLAN.md — Settings: match updates, language and data export panels

**Wave 12** *(blocked on Wave 11 completion)*
- [ ] 02.1-20-PLAN.md — Admin pages: queue filters and SLA tile, account history, audit

**Wave 13** *(blocked on Wave 12 completion)*
- [ ] 02.1-21-PLAN.md — Legal text, consent version, DPIA rows and copy baseline

**Wave 14** *(blocked on Wave 13 completion)*
- [ ] 02.1-22-PLAN.md — Phase close: full gates, isolated reviews, owner shot review

## Phase 3: Partner Network

**Goal:**
- After the finder launches, add per-named-partner consent.
- Add a two-way federated match lookup with labelled link-outs, plus a disclosure log and OpenAPI docs with a test partner (v0).
- Later, add the embeddable finder with hosted sign-in, cross-site requests, a generated client and, only if needed, a replicated feed (v1).

**Success:**
- A test partner integrates using only the docs.
- Lookups honour consent, withdrawal, expiry and season on the next query.
- Unreachable partners are hidden within the 2 s timeout.
- Scripted enumeration through the API is capped and raises an alert.
- v1: the embed works with a first-party fallback in Chrome, Firefox and (iOS) Safari with third-party cookies blocked.
- A live outside partner is not required.

**Estimate:** v0 is 7–10.5 pd. v1 is ~30–50 pd plus external review.

**Requirements:** PART-01–04, ABUSE-01 (partner surface), LEGAL-01 (partner disclosures), QUAL-02. **Launch dependency:** none; this phase follows the finder launch.

## Phase 4: Paid Tools and Billing

**Goal:**
- Offer paid tools that work on the user's own Spotify data export, processed in the browser:
  - Toolify Stats first;
  - then a playlist CSV export with a duplicate report.
- Make one Creem subscription live together with the first tool, once the Creem pre-review gate, the trademark search, the legal opinion and the demand check have passed.
- No Spotify Web API, and no downloader.

**Success:**
- A user can subscribe, upload their export, and see correct statistics without the file leaving the device.
- The user can manage, cancel or withdraw, with access that follows the subscription status.
- Each released tool has a pinned-source license and policy record.
- Unavailable tools are not represented as functional.

**Estimate:** slice 3.1 (Stats + billing) is ≈11.5 pd plus Creem review, targeting around early January 2027. Slice 3.2 is ≈2 pd.

**Requirements:** HUB-01, HUB-03, LEGAL-02, QUAL-02. HUB-02 is closed. HUB-04 is in the backlog.
