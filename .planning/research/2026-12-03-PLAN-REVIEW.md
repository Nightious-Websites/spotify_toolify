# Plan review: re-research, gap audit and fixes (2026-12-03)

> **Numbering note (2026-12-03):** phase numbers in this document predate the landing split. Current numbering: 1 Landing and Waitlist, 2 Finder, 3 Partner Network, 4 Paid Tools and Billing (see `.planning/ROADMAP.md`). File paths have been updated.

**Scope:** a review of the four draft phase plans, plus re-research of every phase. No code was written. **Method (GSD):**
- **Wave 1:** `gsd-phase-researcher` for each phase, writing the `*-RESEARCH.md` files. `gsd-advisor-researcher` for two decisions: (a) launch order and (b) name and domain.
- **Wave 2:** `gsd-plan-checker` run against each draft.
- **Wave 3:** synthesis, user decisions, and edits to the drafts.

Not legal advice. All effort figures are estimates for a solo developer.

**Evidence files** (research written before the restructure carries a review note at the top):
- Phase 1: `phases/02-free-audio-twin-finder/02-RESEARCH.md`
- Phase 2: `phases/03-partner-network/03-RESEARCH.md` (was `02-partner-network-and-finder-launch`)
- Phase 3 (was Phase 4): `phases/04-paid-tools-and-billing/04-RESEARCH.md`
- Billing (was Phase 3): `phases/04-paid-tools-and-billing/04-BILLING-RESEARCH.md`

**Plan-checker results on the original drafts:**

| Draft | BLOCK | FLAG | Verdict |
|---|---|---|---|
| Phase 1 | 6 | 13 | ISSUES FOUND |
| Phase 2 | 9 | 11 | ISSUES FOUND |
| Phase 3 (billing) | 5 | 9 | ISSUES FOUND |
| Phase 4 (tools) | 9 | 11 | ISSUES FOUND |

Every BLOCK is resolved in the revised drafts or listed as an open decision in `STATE.md` (see the BLOCK ledger at the end).

## Findings ranked by severity

### Critical: would have sunk the project as planned

| # | Finding | Evidence | Resolution |
|---|---|---|---|
| R1 | **The launch order missed the trend.** The full Phase 1 + 2 build is 50–85 pd, which means launching Feb–May 2027. Competing finders appeared on 2026-12-02, and by 2026-12-03 the two leaders had about 1M users (FindMyAudioTwin ~679K, audio-twin ~350K). At least 10–14 finder sites exist. | Advisor (a) below; 02-RESEARCH Gap 1; 03-RESEARCH Gap 1; [TechCrunch 2026-12-03](https://techcrunch.com/2026/12/03/sorry-folks-you-might-not-be-your-spotify-wrapped-audio-twins-twin/) | **User decision:** landing page → finder (launches alone) → partner network → paid tools. Phase 1 now has slices 0 / 1A / 1B with estimates and target dates. Phase 2 no longer gates the launch. |
| R2 | **The name "SpotifyHub" / spotifyhub.com breaches binding Spotify terms.** Developer Terms VII.1.c say: "You agree not to attempt to use or register any trademark or domain name that includes the word 'Spotify'". Developer Terms IV.2.3.2 and Developer Policy VI.2 ("should not begin with 'Spot'") also apply. This blocks API approval and creates UDRP exposure (CheapSpotify.com was transferred to Spotify, FA1607001685779). | Advisor (b) below; 02-RESEARCH Gap 2; [developer.spotify.com/terms](https://developer.spotify.com/terms), [/policy](https://developer.spotify.com/policy), [/documentation/design](https://developer.spotify.com/documentation/design) | **User decision:** the product is **Toolify**, `toolify.services`. New requirement BRAND-01. PROJECT, REQUIREMENTS, ROADMAP and the drafts are renamed. **Open:** trademark knockout search (a USPTO "TOOLIFY.AI" mark exists in classes 42/35), and confirmation that the registration at 2026-12-03 22:03Z (NameCheap) is the user's. My RDAP check earlier showed it unregistered. |
| R3 | **The paid tools depended on Spotify API access that Toolify cannot get.** Extended access requires a registered organisation with ≥250k MAU. Development mode allows 5 users, is non-commercial and has lost fields since 2026. Live tracking, API export/dedup and Spotify sign-in are therefore unreachable. | 04-RESEARCH §Web API access; [quota modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes) | **User decision:** v1 tools are upload-only and run in the browser (Toolify Stats first, then playlist CSV + duplicate report). HUB-01 is amended. HUB-04 moves to the backlog. "Bring your own client ID" is rejected as a workaround. |
| R4 | **The downloader cannot ship in any form.** Creem prohibits "Spotify downloaders". Developer Terms IV forbid facilitating stream ripping. spotDL uses yt-dlp, SoundCloud and an unofficial Spotify client. Making it free changes none of this, and it would put the Creem account at risk for the whole site. | 04-BILLING-RESEARCH (Creem prohibited list); 04-RESEARCH §spotDL | **User decision:** HUB-02 is closed as "will not build". |
| R5 | **No privacy or legal set existed for an international product.** There was no privacy policy, ToS, lawful basis, processor list, DSR flow or DPIA. The operator is in the US (Florida), so GDPR Art 27 EU/UK representatives are probably needed. | 02-RESEARCH Gap 3; [GDPR Art 27](https://gdpr-info.eu/art-27-gdpr/) | New LEGAL-01 (finder and partners) and LEGAL-02 (subscriptions). Phase 1 WP0/WP6 deliver the legal pages before the first email is collected. **Open:** legal entity form, and the Art 27 representative decision with counsel. |

### High: blocking for the affected phase

| # | Finding | Evidence | Resolution |
|---|---|---|---|
| R6 | **Re-identification and scraping.** City + age + star sign + join month narrows a city of 1M users to about 7 people. The post gate stops few scrapers. Turnstile was researched but not planned. | 02-RESEARCH Gap 4; Phase 1 check B4 | New ABUSE-01: Turnstile, 300 views/day and 60 filter queries/hour, paging capped at 20 with no totals, evidence-only disclosure, a 10-minute delay for new posts, `noindex`, WAF. **User decision:** filters narrowed to location tier + "mutual only" (FIND-03 amended). |
| R7 | **Email would stop signups on day one.** Resend Free allows 100/day. Supabase auth email defaults to 30/hour even with custom SMTP. Magic links break in in-app browsers. | 02-RESEARCH Gap 5, Pitfalls 1–2 | New OPS-01: OTP codes, long sessions, Resend Pro, a raised Supabase limit, SES as overflow, batched request emails, and a load-test acceptance check. |
| R8 | **The cost model had no spike scenario.** **[CHANGED]** The floor is about $65/month, not $30–50 (Vercel Hobby is non-commercial; Supabase Free has no backups). A 200k-signup spike month costs about $480 (SES) to $1,050 (Resend). | 02-RESEARCH Gap 5 | Budget alarms in Phase 1 WP1; cost model recorded in OPS-01. **Open:** budget caps. |
| R9 | **Reciprocity was assumed.** Spotify says Audio Twin matches "aren't necessarily mutual". **[CHANGED]** The age label is verified as "Age:" (account age); Listening Age is a separate story. | 02-RESEARCH §Audio Twin facts (GIF frames inspected); TechCrunch 2026-12-03 | Directional scoring; "Mutual" only when both directions agree; verified field set in FIND-01. |
| R10 | **Partner consent was generic.** EDPB 05/2020 para 65 requires each partner to be named. Controller roles, the DSA, transfers and an Art 19 disclosure log were all missing. | 03-RESEARCH Gap 3; Phase 2 check B3/B4 | PART-01 amended to consent per named partner. Phase 2 WP1/WP2 cover the DSA, transfer basis and disclosure log. **Open:** counsel review of the DSA and the Art 26 arrangement before v1 embed. |
| R11 | **The partner API was a bulk-export channel.** | 03-RESEARCH Gap 4; Phase 2 check B5 | v0 uses a federated lookup: no list endpoint, a boolean or ≤3 opaque links, 15/min and 500/day, per-partner rotating IDs, alerts. **[CHANGED]** Replication is no longer the default. |
| R12 | **Billing came before any tool could clear review.** Phase 3 and Phase 4 depended on each other. Creem's live review needs a live product, and a rejection is final. | 04-BILLING-RESEARCH; Phase 3 check B1/B2; advisor (a) | **User decision:** billing is folded into the first paid tool (new Phase 3, slice 3.1), with a pre-review gate and written Creem pre-clearance. |
| R13 | **Billing logic was unsound.** **[CHANGED]** A manual resend arrives with a new event id, so dedup on event id alone fails. Creem's reviewer places a $0 order. The fee is charged on the tax-inclusive total, so $4.99 nets about $3.60 from a German buyer. Lemon Squeezy is closed to new sellers. | 04-BILLING-RESEARCH; Phase 3 check F6/F7/F11 | Phase 3 WP3: status-based entitlement, `updated_at`-guarded upserts, hourly reconcile, raw-body HMAC. |
| R14 | **Subscription consumer law was missing.** EU withdrawal button (since 2026-06-19), German §312k cancel button, California ARL. **[CHANGED]** The FTC click-to-cancel rule is vacated, so it is not in force. | 04-BILLING-RESEARCH; Phase 3 check F8 | New LEGAL-02, in Phase 3 WP3. |
| R15 | **Spotify embeds bind Toolify to the Developer Terms and set a tracking cookie (`sp_t`) on load.** That could expose the paid Stats tool to the "usage statistics" clause. | 02-RESEARCH §Spotify playlist embeds; 04-RESEARCH §Are uploaded exports outside the Developer Terms | **User decision:** plain playlist links only (FIND-04 amended). **Open:** a written legal opinion on charging for export analysis, before checkout goes live. |

### Medium: draft quality and lifecycle

| # | Finding | Evidence | Resolution |
|---|---|---|---|
| R16 | No data lifecycle or per-season versioning. | 02-RESEARCH Gap 6; Phase 2 check B7 | New DATA-01. **User decision:** posts expire 60 days after creation and are hard-deleted 30 days later; `season` and `clue_schema_version` on every record. |
| R17 | Location normalization had no dataset. i18n was undecided. | 02-RESEARCH Gap 7 | GeoNames cities15000 (CC BY 4.0) plus `Intl.DisplayNames`, matching on ≤60 km; English at launch with copy externalized (QUAL-01 amended). |
| R18 | Acceptance checks had no thresholds (all four drafts). | Plan checks B6 (P1), B6 (P2), F12 (P3), F17 (P4) | Every draft now has measurable checks. |
| R19 | The upstream projects were assumed to be reusable. | 04-RESEARCH §Upstream projects at pinned revisions | Reference only. The pinned SHAs are recorded. Only the MIT dedup rule is ported, with a NOTICE. No your_spotify GPL-3.0 client code. |
| R20 | Demand for a *paid* stats tool is unproven, and a monthly plan fits a one-shot analysis poorly. | 04-RESEARCH §First paid tool, Pitfall 7 | A demand gate (count of "notify me" opt-ins) in Phase 3 WP0. **User decision:** pricing model and price are decided before Creem go-live. |
| R21 | Real export data takes up to 30 days to arrive, and launch depends on testing against it. | 04-RESEARCH Pitfall 1 | Day-0 task: the owner requests their own data now. A real-export test is a launch gate. |
| R22 | Live tracking has no viable path. Last.fm requires prior commercial consent and caps use at 50k requests/month. | 04-RESEARCH §Spotify policy per tool | Moved to the backlog with HUB-04. **Open:** whether to contact Last.fm. |

## Advisor (a): launch order

| Option | Effort to launch (pd) | Earliest launch | Trend capture | Conflicts with locked decisions |
|---|---|---|---|---|
| A. Current: Phase 1 + 2 before launch | 50–85 | Feb–Apr 2027 | ~none for 2026 | none |
| B. Minimal finder first | 6–10 | ~Dec 11–17 | low (late in the trend, against ~1M incumbents) | "partner + embed at finder launch" |
| C. B + partner v0 | 9–14 | ~Dec 15–21 | low, slightly better | same, plus PART-02–04 scope |
| D1. Federate with incumbents (link-out) | 1–2 outreach | uncertain | high for core value | "own finder first" |
| D2. Hub page + email list | 1–2 | Dec 4–5 | moderate | finder not delivered |

The advisor recommended D2 plus D1, and to fold billing into the first tool. **The user chose** a landing page first (Toolify landing only, no Audio Twin content), then the finder on its own, then partners, then paid tools. Sources include [Spotify newsroom 2026-12-02](https://newsroom.spotify.com/2026-12-02/wrapped-audio-twin/), [TechCrunch 2026-12-02](https://techcrunch.com/2026/12/02/someone-made-a-website-to-help-you-find-your-spotify-wrapped-audio-twin/), TechCrunch 2026-12-03, and [github.com/Elmo33/audio-twin](https://github.com/Elmo33/audio-twin) (60-day expiry). The incumbent user counts are self-reported, and no search-trend decay data was available.

## Advisor (b): name and domain

| Option | Policy risk | API approval | Change cost |
|---|---|---|---|
| Keep SpotifyHub / spotifyhub.com | direct breach of Terms VII.1.c and IV.2.3.2 and Policy VI.2; UDRP risk | effectively blocked | 0 now; a forced migration later (OAuth, email reputation, Creem descriptor, embed origins, SEO) |
| Neutral brand + "for Spotify" + non-affiliation footer | allowed by the Branding Guidelines ("suggesting… 'for Spotify' is acceptable") | no naming objection | docs + a new domain |

The advisor proposed twinlisten, listenpair or samerotation. **The user chose Toolify / toolify.services.** Do not put spotifyhub.com into service, not even as a redirect, and let it lapse.

## Claims changed relative to the earlier research (marked `[CHANGED vs 2026-12-03 research]` in each RESEARCH.md)

- Age label: unverified → "Age:" verified; account age, not Listening Age. (01)
- Supabase Free: also has no backups, and its auth email only reaches team addresses. Cost floor goes from $30–50 to about $65/month. (01)
- Partners: unverified → 14 live sites, plus findmyaudiotwin.app with a lookup API. Sync: replication → federated lookup first. Consent: generic → per named partner. Embed: open spike → a concrete CHIPS + popup protocol. (02)
- Creem: fee charged on the tax-inclusive total; webhook docs URL moved to `/code/webhooks`; 5 retry attempts over 24 hours; payout fee 7 USD/EUR or 1%; downloader banned; Lemon Squeezy closing. (03-BILLING)
- your_spotify's import calls the Spotify API. spotDL also uses SoundCloud and an unofficial client. Uploaded exports: "not established" → the text supports upload-only tools, with residual risk. toolify.services became registered at 22:03Z. (03)

## User decisions taken in this review (2026-12-03)

1. Name: Toolify, `toolify.services`.
2. Order: landing → finder (alone) → partner network (right after finder launch) → paid tools.
3. Landing: Toolify landing page only, with no Audio Twin content.
4. Billing folded into the first paid tool.
5. Filters narrowed; evidence-only disclosure.
6. Post expiry: 60 days per post.
7. Operator: USA, Florida.
8. Paid tools: upload-only, processed in the browser; Spotify sign-in, API tools and live tracking moved to the backlog.
9. Downloader dropped.
10. Playlist sharing: plain links, no embeds.
11. Pricing model and price decided before Creem go-live.

## Open decisions (also in STATE.md)

Trademark search for TOOLIFY; confirming ownership of the domain registration; legal entity form; Art 27 EU/UK representatives; stack approval; named moderators; budget caps; account-inactivity period; adding Google/Apple sign-in; alert clue count K; whether "two-way lookup" counts as two-way exchange (PART-02); counsel for the DSA and Art 26 arrangement; external reviewer for the v1 embed; legal opinion on export analysis; Creem pre-clearance; pricing; Last.fm outreach.

## BLOCK ledger

| Check | BLOCKs | Resolved in draft | Open decision in STATE.md |
|---|---|---|---|
| P1 (now Phase 1) | B1 timing, B2 name, B3 email, B4 scraping, B5 legal set, B6 measurable checks | all six (02-DRAFT) | B2: trademark search and domain ownership; B5: entity form and Art 27 |
| P2 (now Phase 2) | B1 launch scope, B2 name, B3 consent, B4 controller roles, B5 scraping, B6 thresholds, B7 lifecycle, B8 Phase 1 inputs, B9 locked decisions | all nine (03-DRAFT) | B4: counsel for DSA/Art 26; B9: user to confirm lookup = two-way exchange |
| P3 (billing, now in Phase 3) | B1 circular dependency, B2 Creem prerequisites, B3 name, B4 prohibited products, B5 legal entity | all five (04-DRAFT WP0, WP3) | B3: trademark search; B5: entity and tax residence |
| P4 (tools, now Phase 3) | B1 API tools, B2 downloader, B3 billing fold, B4 Creem review, B5 first tool, B6 legal gate, B7 real export, B8 on-device isolation, B9 entitlement | all nine (04-DRAFT) | B6: legal opinion; B7: owner requests their data |
