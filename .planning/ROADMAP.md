# Toolify Roadmap

Revised 2026-12-03 after the plan review (`.planning/research/2026-12-03-PLAN-REVIEW.md`). The order agreed with the user is: landing page → finder (launches on its own) → partner network → paid tools, with billing folded into the first paid tool. Estimates are for a solo developer and are not commitments. No implementation has started.

## Phase 1: Toolify Landing and Free Audio Twin Finder

**Goal:**
- Ship the Toolify landing page with an email waitlist first (slice 0).
- Then launch the finder (slice 1A), with:
  - email OTP accounts, adult participation, and structured directional clues;
  - a concealed preview and a server-enforced post gate, evidence-based ranking and narrowed filters;
  - private connection requests, block/report and moderation;
  - anti-scraping controls, 60-day post expiry, and the legal and privacy set.
- Complete reactions, playlist links, alerts, admin UI and i18n in slice 1B.

**Success:**
- A visitor can join the waitlist under published legal terms.
- A user can create a post, discover and assess candidates with directional evidence, and privately connect after mutual acceptance.
- An administrator can handle reports.
- Scripted enumeration is stopped by quotas, and expired posts disappear.
- The finder does not depend on the Spotify API, and no surface uses the Spotify mark in its name.

**Estimate:** slice 0 is 1–2 pd (~2026-12-05); 1A is ≈9.5 pd (~2026-12-16); 1B is 12–16 pd (Jan 2027).

**Requirements:** BRAND-01, HOME-01, FIND-01–06, SAFE-01–02, ABUSE-01, DATA-01, OPS-01, LEGAL-01, QUAL-01, QUAL-02. **UI hint:** yes.

## Phase 2: Partner Network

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

## Phase 3: Paid Tools and Billing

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
