# Phase 1: Toolify Landing and Free Audio Twin Finder — draft implementation plan

**Status:** Revised 2026-12-03 after plan review (`.planning/research/2026-12-03-PLAN-REVIEW.md`). Not approved for execution. Finish the GSD phase discussion, UI-SPEC, executable plans, plan check and security review first. Canonical references: `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `01-DISCUSSION-NOTES.md` (locked decisions), `01-RESEARCH.md` (evidence; written before the rename, so it still says "SpotifyHub").

## Decisions recorded in review (2026-12-03, user)

- **Brand:** Toolify, domain `toolify.services`. No "Spotify" or "Spot" in the name, domain, identifiers, sender address or cookies. "for Spotify" may be used descriptively. Footer: "Not affiliated with or endorsed by Spotify AB." spotifyhub.com is not used, not even as a redirect (Developer Terms VII.1.c).
- **Order:** the landing page ships first, then the finder launches on its own. The partner network (Phase 2) follows the finder launch and no longer gates it.
- **Filters are narrowed (FIND-03 amended):** filter only by location tier and "mutual only". Show a candidate's other clue values only where they agree with the viewer's own twin clues.
- **Expiry:** each post expires 60 days after creation and is then hard-deleted 30 days later. Data is versioned per Wrapped season.
- **Playlists are plain links only:** a validated `open.spotify.com` playlist URL, never a Spotify iframe, so Toolify never accepts Spotify's Developer Terms through a widget (FIND-04 amended).
- **Operator:** based in the USA (Florida). GDPR Art 27 EU and UK representatives are probably required (the Art 27(2) exemption needs "occasional" processing). Confirm with counsel.

## Still open (must be settled before executable plans)

Legal entity form (sole proprietor or LLC). Trademark clearance for "Toolify": toolify.ai is an existing AI-tools directory, and no USPTO/EUIPO search has been done. Named moderator(s) and a backup. Budget caps. Account-inactivity deletion period (12 months proposed). Whether to add Google or Apple sign-in to cut email volume. Strong-match alert clue count K (default 1).

## Release slices and estimates (solo developer, estimates from `01-RESEARCH.md` Gap 1)

| Slice | Scope | Effort | Target |
|---|---|---|---|
| 0 Landing | Toolify landing, waitlist with unticked consent and double opt-in, privacy policy and terms for the waitlist, non-affiliation footer | 1–2 pd | ~2026-12-05 |
| 1A Finder launch | WP1–WP6 items marked 1A | ≈9.5 pd | ~2026-12-16 |
| 1B Finder completion | Items marked 1B | 12–16 pd | Jan 2027 |

Dates assume a full-time start on 2026-12-04 and are not commitments. Competing finders already hold about 1M users (`2026-12-03-PLAN-REVIEW.md` R1), so 1A trades completeness for timing.

## Work packages

0. **Landing (slice 0; HOME-01, BRAND-01, LEGAL-01).** Register `toolify.services` (after the trademark check). Build a single static Toolify page that explains the upcoming tools. Email waitlist: unticked consent checkbox, double opt-in confirmation, unsubscribe link. No Audio Twin clue data is collected. Privacy notice covering the waitlist. Turnstile on the form.

1. **Foundation (1A unless marked).** Next.js App Router + Supabase Pro (Postgres, Auth, RLS) on Vercel Pro, Resend Pro as Supabase custom SMTP, Cloudflare Turnstile. This is the research recommendation; the user still has to approve the stack. Pin exact package versions and commit the lockfile, using releases at least 7 days old. Keep the brand name, domain, sender and OG strings in one config module.
   - Email capacity (OPS-01): sign-in by 6-digit email OTP (not magic links, which break in in-app browsers) with long sessions. Raise Supabase's auth email limit (default 30/hour with custom SMTP) above the agreed peak hour. Apply for Amazon SES production access on day 1 as overflow. On a provider 429, keep the post draft in `localStorage`.
   - Budget alarms (OPS-01): Vercel alerts at $50 and $150, Supabase spend cap on, Resend alert at 80% of the plan, daily signup and email counts posted to Discord. Expected cost is about $65/month at the floor and $480–1,050 in a 200k-signup spike month (`01-RESEARCH.md` Gap 5).
   - Daily Supabase Pro backups (7-day retention). Moderation runs as SQL functions with an audit log and MFA on the dashboard account.
   - 1B: CI, a restore drill with a stated RTO, monitoring dashboards, the full design system, and an admin UI with MFA.

2. **Account and post (1A; FIND-01, SAFE-01, DATA-01).**
   - Accounts: OTP registration, a required 18+ confirmation, private settings. Contact details are stored in a separate private table.
   - One post per account. It holds the user's own fields and the twin clues, using the verified field set: "close to" city + country (required, both sides), Age as shown (the account age, not Listening Age, and never used to infer a date of birth), Star sign, Usually listens (an enum plus "Other"; the label set beyond "Late night" is still unverified), Joined Spotify month/year, and optional shared artists, genre and gift song (directional).
   - Location: a country select (ISO-3166 alpha-2, labelled with `Intl.DisplayNames`) and a city typeahead over GeoNames cities15000 including alternate names. "My city isn't listed" falls back to free text. Credit "City data © GeoNames (CC BY 4.0)".
   - Per-named-partner consent: no rows exist until Phase 2 adds partners. There is no generic "share with partners" flag (EDPB 05/2020 para 65).
   - Data lifecycle: posts carry `season` (2026), `clue_schema_version` and `expires_at` = created + 60 days. Expired posts are hidden, then hard-deleted 30 days later, and every query filters by season. A reminder email goes out 7 days before expiry. Deletion hides the post immediately. The locked 30-day abuse tombstone (hashed email, block list and report references; longer while an investigation is open) is kept, and backups age out within 7 days.

3. **Discovery and anti-scraping (1A unless marked; FIND-02, FIND-03, ABUSE-01).**
   - Preview: an RPC returns exactly 3 anonymous cards showing only a random handle, "posted N h ago" and reaction counts, with no location data. Scrolling or filtering prompts sign-in and post creation. The gate is enforced in Postgres RLS and RPCs, not in the UI.
   - Matching: score each direction separately (A's twin clues against B's own fields, and the reverse). City agreement means the same `geonameid` or ≤60 km. A match is labelled "Mutual" only when both directions agree; one-way matches stay visible as leads. Results show matching, conflicting and missing evidence without claiming identity.
   - Disclosure: a candidate's city and country are shown. Other clue values appear only where they agree with the viewer's own twin clues; otherwise the card shows "differs" or "not given". Filters cover location tier and "mutual only" only.
   - Anti-scraping controls:
     - Turnstile on OTP requests and post creation, verified server-side.
     - Per-account quotas of 300 card views/day and 60 filter queries/hour, counted in a `view_log`.
     - Cursor paging capped at 20 per page, with no totals.
     - New posts stay hidden for 10 minutes.
     - `noindex` on gated routes, a Vercel WAF per-IP rate rule, and no export or API.
     - Accounts that keep hitting the quota are flagged to moderators.
   - 1B (FIND-04): emoji reactions (signed-in users with a post), and an optional playlist link. The link must be a validated `open.spotify.com/playlist/...` URL shown as a plain outbound link with `rel="noopener noreferrer"`, with no iframe, oEmbed or cover art fetched from Spotify. The link is visible only to signed-in users with a post.

4. **Connections and trust (1A; FIND-05, SAFE-01, SAFE-02).**
   - Connections: request (optional note), accept, decline and block as server-side state transitions, using one row per unordered pair with concurrency protection. A repeat request after a decline is blocked. A block hides both users from each other and removes in-app access to previously shared contacts. Only the contact fields the owner selected are revealed after acceptance.
   - Reports: a reason is required, details are optional. The report goes to the moderator by email and Discord webhook (the payload contains no email, contact or clue values). The reporter gets a receipt and a review-complete email. A moderator decides on hiding; nothing is auto-hidden. Moderator(s) are named, with a 24-hour review target and a backup.
   - Rate limits on signup, posts, reactions and requests. No sensitive content in email or logs.

5. **Notifications (1A minimal, 1B full; FIND-06).**
   - 1A: a durable outbox with retries and idempotency, request and decision emails batched to at most 1 per recipient per hour, and a pending-request badge.
   - 1B: an in-app notification centre, plus opt-in strong-match alerts. Alerts are a daily digest that requires both directions to match on city+country and at least K agreeing optional clues (K is configurable, default 1). Conflicts don't suppress an alert. Each pair is alerted at most once, and every alert has an unsubscribe link.

6. **Legal and privacy (1A; LEGAL-01).**
   - Privacy policy: controller identity (US operator), data list, purposes and lawful bases (Art 6(1)(b) for the service; 6(1)(f) with a recorded legitimate-interest assessment for safety and the 30-day retention; 6(1)(a) for the waitlist and optional alerts), processors with accepted DPAs (Supabase, Vercel, Resend, Cloudflare, Discord, and Amazon SES if used), US transfers, retention, rights and how to complain.
   - Terms of service: 18+, no scraping, moderation discretion, "a match is a lead, not verification", non-affiliation, liability.
   - A short DPIA. A decision on the Art 27 EU/UK representative.
   - Rights requests: self-serve delete in 1A. Access and export by email within one month, with a request log, in 1A; self-serve JSON export in 1B.
   - No analytics in 1A (or cookieless only), so first-party auth cookies need no banner.
   - QUAL-01 i18n: 1A ships in English with localized country names and all copy in `messages/en.json`. 1B adds es, pt-BR, de, fr, id and tr, following actual traffic.

## Acceptance and checks (measurable)

- The anonymous preview JSON has exactly 3 cards with zero clue, contact, location or playlist fields. Direct API calls, paging and filter calls without a post return 401/403.
- Signup is impossible without the 18+ confirmation. One post per account is enforced. A post is hidden once `expires_at` passes and is absent from the database 30 days later.
- Directional scoring: a one-way pair is labelled one-way and a two-way pair is labelled "Mutual". Barcelona and Badalona (≤60 km) agree. A free-text city matches only on an exact normalized string. Disclosure returns a clue value only where it agrees with the viewer's.
- A scripted enumeration with one account stops at 300 views/day and 60 filter queries/hour, and the account is flagged. Rate limits return 429 at the configured thresholds, and the thresholds are listed in the plan.
- Request, accept, decline, repeat-after-decline, block and concurrent transitions are covered by tests. Unauthorized direct calls are rejected. After a block, neither user sees the other or the contact details.
- A report reaches the Discord and email queue with no PII in the payload. Moderator actions are audited. The reporter receives a receipt and a closure email.
- The outbox retries without sending duplicates. At most 1 request email per recipient per hour. A load test sends the agreed peak-hour number of OTPs without a 429.
- 1B: an invalid playlist URL is rejected, and no page makes a request to a Spotify host. A reaction from a user without a post gets 403. A strong-match alert fires only under the rule above, at most once per pair, and respects unsubscribe.
- Mobile and desktop: axe reports 0 serious violations, contrast is ≥4.5:1, keyboard and screen-reader labels work, and reduced motion is respected. 1B: the restore drill meets the stated RTO.
- The finder works without Spotify API access. A grep of the domain, cookies, sender and identifiers finds no "spotify".
- Legal pages are live before the first email address is collected (slice 0).

**Requirement coverage:** HOME-01, BRAND-01, FIND-01–06, SAFE-01–02, ABUSE-01, OPS-01, DATA-01, LEGAL-01, QUAL-01, and applicable QUAL-02. The finder launches without Phase 2.
