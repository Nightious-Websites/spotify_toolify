# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

Mobile-first responsive web. Native apps are out of scope.

## Stack

Astro on Cloudflare Workers (confirmed 2026-12-03; replaces the unapproved Next.js/Vercel recommendation in `.planning/phases/02-*/02-DRAFT.md`). Cloudflare Turnstile handles bot checks.

Open: database, auth and email providers. The draft plan assumed Supabase and Resend; Phase 1 decided D1 for the signup list and no sender; and the finder's database/auth before Phase 2.

## Users

- **Primary (Phase 2, finder; Phase 1 is the Toolify landing page and signup, launched together with the finder):** adults (18+) who just saw their anonymous 2026 Wrapped "Audio Twin" and want to find that person. They arrive from Wrapped screens, often on a phone and inside an in-app browser. Their job is to post their own clues and the clues Spotify showed about their twin, assess candidates, and connect safely.
- **Later (Phase 4):** Spotify listeners who want tools for their own Spotify data export (listening statistics, playlist CSV export).
- **Partners (Phase 3):** operators of other Audio Twin finder sites who exchange matches through a documented API.

## Product Purpose

Toolify is a free community finder for Audio Twins that grows into a partner network and then a hub of paid tools. One Creem subscription unlocks every paid tool. The finder stays free.

Order: landing page with one opt-in for future Toolify launches (Phase 1, deploys with the finder) → finder → partner network → paid tools, with billing going live alongside the first tool. Competing finders already held about 1M users by 2026-12-03, so the finder trades completeness for launch timing.

Phase 1 success: the page explains the Audio Twin finder, and a visitor can join the list for future Toolify launches under published legal terms.

Phase 2 success:
- A user can create a post, discover and assess candidates with directional evidence, and privately connect after mutual acceptance.
- An administrator can handle reports.
- Scripted enumeration is stopped by quotas, and expired posts disappear.
- The finder does not depend on the Spotify API, and no surface uses the Spotify mark in its name.

## Positioning

- **Evidence, not proof.** Matching is directional: each direction is scored separately, because Spotify says twin matches aren't necessarily mutual. "Mutual" appears only when both directions agree. Every candidate shows matching, missing and conflicting evidence, and the product never claims to have found or verified someone's twin.
- **Mutual consent.** Contact details are revealed only after the recipient accepts a connection request, and only the details the owner chose to share.
- **Bigger than one site.** A partner network exchanges matches with other finders, so the pool is larger than any single finder. Sharing requires a deliberate yes/no per named partner, and consent can be withdrawn.
- **Your export stays with you.** Paid tools process the user's Spotify data export in the browser and never upload it.

## Operating Context

- Users arrive from Wrapped screens, often inside in-app browsers, which is why sign-in is email OTP with long sessions.
- A post holds the user's own details and their twin's clues. "Close to" city and country are required on both sides. The optional clues are age as shown (account age, not Listening Age), star sign, usually listens, joined month and year, and shared artists, genre and gift song. City input uses GeoNames cities15000 with a free-text fallback.
- Visitors see a 3-card preview with no clue, location, contact or playlist data. Further browsing and filtering need sign-in and a post, enforced on the server.
- Filters are limited to location tier and "mutual only". A candidate's other clue values are shown only where they agree with the viewer's own twin clues.
- Posts expire 60 days after creation and are hard-deleted 30 days later. Matching never crosses Wrapped seasons.
- Named moderators review reports with a 24-hour target. They are notified by email and Discord webhook, with no PII in either.

## Capabilities and Constraints

- **Finder (FIND):** one post per adult account, directional ranking, a plain playlist link (no Spotify embed), emoji reactions, connection requests with an optional note, notifications batched to one email per recipient per hour, and an opt-in daily digest of strong matches.
- **Safety (SAFE):** 18+ confirmation, decline, block and report, and no repeat requests after a decline.
- **Abuse (ABUSE):** Turnstile on sign-in and post creation, per-account view and filter quotas, capped cursor paging with no totals, delayed publication of new posts, `noindex` on gated routes, per-IP WAF limits, no bulk export, and no list endpoint on partner APIs.
- **Data (DATA):** posts carry `season` and `clue_schema_version`. A deleted account leaves only a locked 30-day abuse tombstone, and backups age out within 7 days.
- **Legal (LEGAL):** the privacy policy, terms, DPIA and rights-request flow are live before any data is collected, including waitlist emails. The Phase 1 signup uses unticked consent and single opt-in (consent timestamp and version recorded), offers a self-serve removal form, sends no email and collects no clue data. Subscriptions comply with EU, DE and California consumer law (LEGAL-02).
- **Not in v1:** the Spotify Web API, Spotify sign-in and live tracking (backlog HUB-04). There is no downloader, ripper or audio sourcing in any form (HUB-02, closed).
- **Undecided:** subscription price and model (monthly by default), the operator's legal entity form (US, Florida), and the database, auth and email providers. A trademark clearance search comes before launch.

## Brand Commitments

- The name is **Toolify**, at `toolify.services`. "for Spotify" may be used only descriptively, as in "Toolify for Spotify".
- "Not affiliated with or endorsed by Spotify AB" appears on every surface.
- No name, domain, identifier, email sender, cookie, API host or package contains "Spotify" or starts with "Spot". spotifyhub.com is not used.
- No Spotify green and no Wrapped wordmark. Toolify needs a distinct identity of its own.

## Evidence on Hand

- There are no users, testimonials, metrics, partners or press yet. Do not fabricate any of them.
- `references/` (gitignored) holds Spotify Wrapped screens and an Audio Twin GIF. Use them only as inspiration and as the source for verifying clue fields. They carry rights and branding restrictions and must not be reused or reproduced. Owner exception (2026-12-04): logo-free texture crops from this folder ship on the home page (`public/art/`, made by `scripts/art-crops.py`) as an accepted pre-launch risk; they are a deploy blocker until licensed or replaced.
- Planning sources: `.planning/PROJECT.md`, `REQUIREMENTS.md`, `ROADMAP.md` and `.planning/research/`.

## Product Principles

1. **Private by default.** Collect the minimum, reveal contact details only after acceptance, share with partners only after an explicit per-partner yes, and keep exports on the device.
2. **Evidence, not proof.** Show which clues agree, conflict or are missing, and let people judge. Never overstate a match.
3. **Consent is specific and reversible.** Every connection and every partner share is a deliberate choice that can be withdrawn.
4. **No dependency on Spotify.** Every feature works without Spotify API access or approval.
5. **Timing over completeness.** Ship the smallest safe, legally covered finder while Wrapped season is live, and add the rest afterwards.

## Accessibility & Inclusion

- WCAG 2.2 AA throughout, mobile-first.
- Adults only (18+).
- English at launch with all copy externalized. More languages follow traffic.
