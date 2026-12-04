# Phase 1: Free Audio Twin Finder - Research

> **Numbering note (2026-12-03):** phase numbers in this document predate the landing split. Current numbering: 1 Landing and Waitlist, 2 Finder, 3 Partner Network, 4 Paid Tools and Billing (see `.planning/ROADMAP.md`). File paths have been updated.

> **Review note (2026-12-03):** Written before the plan review, so it uses the old name ("SpotifyHub") and the old phase layout. Decisions since then: product renamed **Toolify** (`toolify.services`); order is landing → finder → partner network → paid tools; billing (old Phase 3) is folded into the first paid tool (now Phase 3); Phase 2 no longer gates the finder launch. See `.planning/research/2026-12-03-PLAN-REVIEW.md`. Findings below are unchanged.

**Researched:** 2026-12-03 (all web sources accessed 2026-12)
**Domain:** Community matching web app (auth, gated discovery, private connections, moderation) under a viral, weeks-long trend window, with international privacy obligations
**Confidence:** MEDIUM overall (stack, pricing and platform terms HIGH; Audio Twin semantics MEDIUM; legal and cost projections LOW/ASSUMED)

## Summary

The Audio Twin screen is now readable from the local reference GIF, and press coverage confirms it. It shows the twin as **"close to <City>, <Country>"** plus **Age, Star sign, Usually listens, Joined Spotify (month and year)**. A "How you're connected" story follows (shared artists, the number of shared top artists, a shared top genre), then "From your twin's library" (a song and its play count). Listening Age is a *separate* Wrapped story with its own eligibility rules, so the twin's "Age:" is the account age, not listening age. Spotify does not say the pairing is reciprocal. A Spotify spokesperson, quoted secondhand, said matched listeners are "not necessarily shown the same listening information", so the product must assume asymmetric pairing. The words "close to" mean Spotify snaps location to a nearby notable city, which drives the location design (GeoNames cities15000 plus distance tolerance).

Two findings are **blocking for Phase 1 as currently scoped**. First, the Spotify Developer Terms (which a site accepts by using Embeds) say: "You agree not to attempt to use or register any trademark or domain name that includes the word "Spotify"". The Design Guidelines also say the app name "should not include 'Spotify'". Running the finder with Spotify playlist embeds on spotifyhub.com under the SpotifyHub name therefore conflicts directly with terms the embed feature itself binds you to. Second, the ROADMAP makes Phase 2 (partner API plus embeddable finder) a launch prerequisite. Competing finders already launched within 24 hours of Wrapped (wrappedtwinfinder.de in 12 languages, a Spanish developer's site covered by TechCrunch and Forbes, and shared spreadsheets). That dependency would put launch after the trend has peaked.

**Primary recommendation:** Ship a **"1A trend slice" in about 8–10 solo person-days**: Next.js 16 App Router + Supabase (Postgres, Auth with 6-digit email OTP, RLS) on Vercel Pro, Resend Pro as custom SMTP, and Cloudflare Turnstile. Scope: post CRUD, a concealed 3-card preview, a gated ranked feed with evidence, connections with contact reveal, block/report with email and Discord admin alerts, the legal pages, and expiry by season. Launch it **under a non-Spotify name and domain**, **decoupled from Phase 2**. Defer reactions, playlist embeds (click-to-load facade), match-alert emails, a polished admin UI and i18n to "1B".

## User Constraints (from 02-DISCUSSION-NOTES.md; there is no CONTEXT.md)

<user_constraints>
### Locked Decisions (verbatim, `.planning/phases/02-free-audio-twin-finder/02-DISCUSSION-NOTES.md:7-29`)

- Adult participation: require users to confirm they are 18 or older; do not assume this verifies age.
- After account deletion, retain the minimum information needed for abuse investigation and block enforcement for 30 days, with longer retention for active investigations. Define and disclose handling for backups, partner copies and applicable legal obligations separately.
- Matching clues, including city, are visible only to signed-in users who have created a post. The public real-post preview must conceal those clues.
- Reports go to a moderator, who decides whether to hide the reported post or account. Do not automatically hide solely because a report was submitted.
- Research and recommend a lean managed technical stack; a provider selection has not yet been approved.
- Discuss privacy and safety first.
- Blocking makes both users invisible to each other and prevents further contact.
- Blocking an accepted connection removes both users' access to previously shared contact details inside SpotifyHub; it cannot revoke information already copied elsewhere.
- Reporting asks the user to select a reason; a written explanation is optional.
- Confirm report receipt and notify the reporter when review is complete; avoid disclosing another user's private account details.

**Matching and clues**
- Require both city and country for the user and for the twin Spotify displayed.
- Offer optional clues drawn from Wrapped for both the user and their twin; verify exact fields and labels against actual Audio Twin screens before implementation.
- Rank reciprocal locations highly but show partial matches. Show a concise summary on each result card, with agreeing, conflicting and missing evidence in the details. A match is a lead, not identity verification.
- For opt-in strong-match emails, require both reciprocal city-and-country matches and at least one agreeing comparable optional clue. Make the required number of agreeing clues easy to change. Conflicting clues do not prevent an alert and should be shown in the finder.

**Public preview**
- Show three real-post preview cards with matching clues and contact details concealed. Show safe, non-identifying community activity, such as reactions; determine exactly which activity is safe during design.
- Prompt visitors to sign in and create a post when they attempt a restricted action, such as browsing further or filtering.
- Keep optional playlists behind the sign-in-and-post gate because playlist metadata can identify their creator.

Also binding from `.planning/PROJECT.md:39-45`: posts include the user's own details and the twin clues; contact details are shared only with accepted connections; connection requests carry an optional note; repeat requests after a decline are prevented; adults only; admin notifications go by email and Discord webhook; launch with email plus manual clues and do not depend on Spotify API access.

### Claude's Discretion (per the notes, "Remaining discussion and research")
- Stack and provider selection (recommendation only, needs approval).
- Safe preview activity; remaining connection, notification and operational decisions; launch jurisdictions; moderation coverage; backup schedules.

### Deferred Ideas (OUT OF SCOPE for Phase 1)
- Partner exchange, partner API and embeddable finder (Phase 2). Spotify sign-in and API tools (Phase 4 / HUB-04). Billing (Phase 3).
</user_constraints>

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| FIND-01 | Adults register by email; create, edit and delete a post with own details and twin clues; both cities required | Supabase email OTP (§Auth); clue schema from the verified screen (§Audio Twin facts); location picker (§Gap 7); deletion and expiry (§Gap 6) |
| FIND-02 | Real-post preview; auth plus post required to scroll and filter | RLS `has_post()` gate plus a concealed preview RPC (Pattern 2); anti-scraping tiers (§Gap 4) |
| FIND-03 | Cards, filters, reciprocal ranking, matching/conflicting/missing evidence | Scoring function with distance-tolerant city matching (Pattern 3) |
| FIND-04 | Optional playlist link and embed; emoji reactions | oEmbed verified; click-to-load facade required (§Embeds); **blocked on the name/domain issue** (§Gap 2) |
| FIND-05 | Request with note; accept/decline; reveal chosen contacts | Connection state machine in Postgres, private `contacts` table behind RLS (Pattern 4) |
| FIND-06 | In-app and email notifications; opt-in strong-match alerts | Outbox table plus Resend; digest to cap volume (§Gap 5) |
| SAFE-01 | 18+ confirmation; decline, block, report; no repeat after decline | Unique constraint on pair plus state; block hides via RLS |
| SAFE-02 | Admin report review with email and Discord notifications | 1A uses Supabase Studio plus SQL functions; 1B adds a UI. Discord payload carries no PII |
| QUAL-01 | Responsive, accessible, distinct identity | WCAG 2.2 AA; avoid Spotify trade dress (§Gap 2) |
| QUAL-02 | Licenses, terms, privacy, abuse, ops review | §Gaps 2, 3, 4; GeoNames CC BY 4.0 attribution; Spotify Widget Terms |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- `/home/xubuntu/Documents/Orca/Websites/CLAUDE.md`: offer once to install the `refero-design` skill if it is missing (relevant to the UI-phase work, not this research).
- Global: use Orca for visible actions and worktrees; in a repo with a `.repowise/` index, call repowise before grep. There is no `.repowise/` in this repo and no application code yet.
- There is no project-level `CLAUDE.md` inside `spotifyhub/`.

## Audio Twin facts (what the screen actually shows)

Inspected frames of `references/listener_experience/audio_twin_1ca2f327af.gif` (1614×908, 151 frames, 6.04 s). **[VERIFIED: local file, frames extracted with ffmpeg this session]** Screens in order:

1. "Don't freak out, but you have a twin" / "Sonically speaking."
2. A globe animation.
3. "You audio twin is close to **Barcelona, Spain**" (sic) · "Age: **33**" · "Star sign: **Virgo**" · "Usually listens: **Late night**" · "Joined Spotify: **June 2020**".
4. "How you're connected": four images (two artists and two avatars). Copy: "You two hop from **Trueno** to **Kacey Musgraves** without missing a beat. **5** of your top artists are the same. And you share **Latin R&B** as a top genre. Woah."
5. "From your twin's library": song "BbY WOW" by KAROL G, Judeline, rusowsky. "They've played it **27** times. We think you might like it too." Button: "Add to Liked Songs".

Recommended clue fields (twin side; the user's own side mirrors them):

| Field | Type | Source | Comparable? |
|---|---|---|---|
| twin_city + twin_country | GeoNames id + ISO-3166 alpha-2 | screen 3 "close to" | yes (distance-tolerant) |
| age | int 18–100 | screen 3 "Age:" | yes (exact, ±1 tolerance for birthdays across the Nov 15 cutoff `[ASSUMED]`) |
| star_sign | enum of 12 | screen 3 | yes (exact) |
| usual_listen_time | enum (label set unverified beyond "Late night") | screen 3 | yes (exact) |
| joined_spotify | year + month | screen 3 "June 2020" | yes (exact) |
| bridge_artists | up to 2 free-text artists | screen 4 | weak (normalized string) |
| shared_top_artists_count | int | screen 4 | yes (should be equal on both sides `[ASSUMED]`) |
| shared_genre | free text | screen 4 | yes (normalized) |
| gift_song + play_count | text + int | screen 5 | **directional**: the twin's song is in *your* screen, and your top song is in *theirs* |

- **Age is account/actual age, not listening age.** **[CHANGED vs 2026-12-03 research]** Old: "Its age label could not be verified: record the shown age separately from listening age." New: the screen label is "Age:", and Listening Age is a separate story ("New year, new listening age?", `listening_age_f8c012f5c4.gif`, verified locally). Spotify defines Listening Age from song release dates and requires "a reported date of birth between 1926 and 2010" [CITED: newsroom.spotify.com/2026-12-02/wrapped-explained-listening-receipts/]. The twin "Age" therefore most likely derives from the account's reported date of birth. That is self-reported, so it can be false. `[ASSUMED derivation; label VERIFIED]` Still never infer a date of birth.
- **Clue set** [CITED: newsroom.spotify.com/2026-12-02/wrapped-audio-twin/]: "You'll find out your twin's city, age, star sign, most common time of day to listen, and when they joined Spotify." "You may also see something the two of you have in common, like a shared top genre or a song you've both had on repeat." Eligibility: "you need to be 18 or older and you must match with a Twin in another country." "Identifying information is not shared."
- **Reciprocity: unconfirmed and likely asymmetric.** Spotify's pages are silent. Yahoo, citing the NYT, reports that a Spotify spokesperson said matched listeners aren't necessarily shown the same listening information [CITED: yahoo.com Audio Twin explainer; secondhand, MEDIUM]. Design implication: score each direction separately (A's twin clues against B's own details, and B's twin clues against A's own details). A one-directional match is still a valid lead; label "Mutual" only when both directions agree.
- **"Close to" is approximate.** Spotify snaps the location to a nearby notable city `[ASSUMED, inferred from the wording]`. Users therefore must not be forced to type their exact suburb, and matching must tolerate distance (see Gap 7).
- **Wrapped is app-only** (iOS/Android) per press; reference covers Jan 1 to Nov 15 listening [CITED: the newsroom explainer]. How long Wrapped stays in the app was not stated `[ASSUMED: roughly through January, based on past years]`.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| OTP sign-in, sessions | Supabase Auth | Next.js server (cookie handling via `@supabase/ssr`) | Managed; no password storage |
| Post gate and preview concealment | Database (RLS plus SECURITY DEFINER RPC) | Next.js server | Server actions are public endpoints; the gate must hold even if UI code is bypassed |
| Match scoring and evidence | Database (SQL function) or Next.js server | — | Scoring must run on server with full values; only evidence and allowed values leave |
| Contact reveal | Database (RLS on `contacts` keyed on an accepted, unblocked connection) | — | Single enforcement point; blocks revoke instantly |
| Email (OTP, requests, alerts) | Resend via Supabase custom SMTP (auth) and an outbox worker (app mail) | — | Built-in Supabase SMTP is unusable in production |
| Bot defense | Cloudflare Turnstile (client widget plus server siteverify) | Vercel WAF rate rules | Stops automated signup and post creation |
| City lookup | Database (cities table) plus a server route | Browser (`Intl.DisplayNames` for countries) | 25k rows; avoids a paid geocoder |
| Playlist embed | Browser (click-to-load facade) | Server (oEmbed validation) | No Spotify cookie until the user acts |
| Admin moderation | Supabase Studio plus SQL functions (1A) → Next.js admin route with MFA (1B) | Discord webhook / email | Fastest safe path |
| Expiry | Postgres `pg_cron` | — | No extra infrastructure |

## Standard Stack

### Recommendation: Next.js + Supabase on Vercel Pro (HIGH for fit, MEDIUM for cost at spike)

| Option | Monthly fixed | Build effort (1A slice) | Verdict |
|---|---|---|---|
| **A. Next.js 16 + Supabase Pro + Vercel Pro + Resend Pro + Turnstile** | $25 + $20 + $20 = **$65** | **8–10 pd** | **Recommended.** Auth, RLS, cron and SMTP hook are built in; the most-documented path. |
| B. Same app on Cloudflare Workers via OpenNext | $25 + $5 + $20 = $50 | +1–2 pd (adapter quirks, 3 MiB free / 10 MiB paid worker size) | Viable cost fallback if Vercel spend matters at spike |
| C. Workers + D1 + self-built auth (e.g. Better Auth) + Cloudflare Email | ~$5 + email | +4–6 pd (hand-rolled auth/session/RLS equivalent) | Cheapest at 200k users, but security work does not fit a 2-week window |
| D. Vercel **Hobby** | $0 | — | **Rejected**: the Hobby terms restrict use to personal or non-commercial purposes [CITED: vercel.com/terms §Hobby, via search summary], and this is a business funnel. |

Evidence:
- Supabase [VERIFIED: supabase.com/pricing, fetched]: Free has a 500 MB DB, 50,000 auth MAU, "Free projects are paused after 1 week of inactivity", and **no backups**. Pro is "From $25/month" with 8 GB disk, 100,000 MAU, daily backups kept 7 days, and "Spend caps are on by default". Overage: **$0.00325/MAU beyond 100,000**, $0.125/GB disk, $0.09/GB egress.
- Vercel [VERIFIED: vercel.com/pricing and docs/plans/hobby, fetched]: Pro is "$20/mo" with 1 TB transfer; "New Pro teams have a default on-demand usage budget of $200 (which can be customized)". Hobby: "if you exceed your usage limits... you will have to wait until 30 days have passed".
- Cloudflare Workers [VERIFIED: developers.cloudflare.com/workers/platform/pricing]: paid minimum "$5 USD per month"; D1 free tier is 5M rows read/day and 100k rows written/day.
- OpenNext [CITED: opennext.js.org/cloudflare]: "All minor and patch versions of Next.js 16 and the latest minor of Next.js 15 are supported."
- **[CHANGED vs 2026-12-03 research]** Old: Supabase Free is "500 MB DB and pauses inactive projects". New, additionally: Free has **no backups**, 50k MAU, and **built-in auth email is capped at 2/hour and only to team addresses**. Free is not a production option.

### Core

| Library | Version (npm, 2026-12-03) | Purpose |
|---|---|---|
| next | 16.5.0 → **pin 16.4.x or the last ≥7-day-old release** | App Router, server actions |
| @supabase/supabase-js | 2.120.0 → pin the previous minor | DB/auth client |
| @supabase/ssr | 0.12.7 | Cookie-based sessions in Next.js |
| zod | 4.6.7 | Input validation at server actions |
| resend | 6.41.0 (optional; SMTP or plain `fetch` to the REST API works) | App emails from the outbox |

### Supporting
| Tool | Purpose |
|---|---|
| Cloudflare Turnstile (script tag plus `fetch` to siteverify; **no npm package needed**) | Signup and post-creation bot check |
| GeoNames `cities15000.txt` (CC BY 4.0) | City table |
| `Intl.DisplayNames` (built in) | Localized country names, no dependency |
| Supabase `pg_cron` (built-in extension) | Expiry, outbox drain, digest |
| vitest 5.1.2, @playwright/test 1.65.2 | Tests |

**Installation:**
```bash
npx create-next-app@16.4 finder --ts --app --eslint   # pin per the legitimacy note below
npm i @supabase/supabase-js @supabase/ssr zod
npm i -D vitest @playwright/test supabase
```

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|---|---|---|
| Resend Pro | Amazon SES ($0.10/1k) | 10–90× cheaper at volume; needs production-access review and DNS setup `[ASSUMED review time ~1 day]` |
| Resend Pro | Cloudflare Email Service ($5 Workers Paid, 3,000 included, then $0.35/1k) | Public beta since 2026-04-16; "New accounts start with a conservative daily quota" → **unsafe for a day-1 spike** |
| Resend Pro | Postmark ($15/mo for 10k, $1.20–1.80 per extra 1k) | Best deliverability reputation; most expensive at volume |
| Next.js | Vite SPA + Supabase RLS only | Less code, but no server-side Turnstile/siteverify or rate-limit layer without Edge Functions |

## Package Legitimacy Audit

`gsd-tools query package-legitimacy check --ecosystem npm` run 2026-12-03:

| Package | Registry | Latest published | Downloads/wk | Source repo | Verdict | Disposition |
|---|---|---|---|---|---|---|
| next | npm | 2026-12-02 | 84.8M | vercel/next.js | SUS (`too-new` only) | Approved, **pin to a release ≥7 days old** |
| @supabase/supabase-js | npm | 2026-11-30 | 63.7M | supabase/supabase-js | SUS (`too-new` only) | Approved, pin to a release ≥7 days old |
| @supabase/ssr | npm | 2026-09-08 | 11.2M | supabase/ssr | OK | Approved |
| resend | npm | 2026-11-27 | 16.4M | resend/resend-node | SUS (`too-new` only) | Optional; pin a release ≥7 days old or use `fetch` |
| zod | npm | 2026-10-12 | 438M | colinhacks/zod | OK | Approved |
| vitest | npm | 2026-11-25 | 185M | vitest-dev/vitest | SUS (`too-new` only) | Approved, pin |
| @playwright/test | npm | 2026-12-01 | 135M | microsoft/playwright | SUS (`too-new` only) | Approved, pin |

No postinstall scripts were reported (`postinstall: null`). **Removed (SLOP):** none. **SUS:** all five flags are caused only by a fresh release of a very popular package. Mitigation: pin the previous release or set npm `min-release-age`. The planner should add one `checkpoint:human-verify` confirming the pinned versions. `@opennextjs/cloudflare` (1.20.19) is listed only for option B and was not checked.

## Architecture Patterns

### System Architecture Diagram

```
Visitor ──GET /──► Next.js (Vercel) ──rpc preview_cards()──► Postgres (SECURITY DEFINER: 3 rows, clues/contacts/playlist stripped)
   │
   └─ "See more / filter" ─► Sign-in (email → 6-digit OTP, Turnstile) ─► Supabase Auth ─► session cookie (long-lived refresh)
                                                               │
                                                     create post (Turnstile, zod) ─► posts + private.contacts (RLS)
                                                               │
Signed-in + has_post ─► feed(cursor, filters) ─► score_matches(viewer) ─► evidence JSON (agree/conflict/missing, values per disclosure rule)
                                                               │                         └─ quota check (views/day) ─► 429 when exceeded
                                                               ▼
                         request(note) ─► connections[pending] ─► outbox ─► pg_cron drain ─► Resend ─► recipient email
                                         accept ─► RLS opens contacts ◄── block closes it (both directions)
                         report(reason) ─► reports ─► outbox ─► Discord webhook (report id + link only) + admin email
                                                                   Admin (Studio/SQL fn) ─► hide/restore + audit_log ─► reporter notified
pg_cron nightly ─► expire season posts, purge 30-day tombstones, drain digests
```

### Recommended Project Structure
```
app/                 # routes: / (preview), /post, /feed, /connections, /account, /legal/*
app/actions/         # server actions (each: auth check, zod, Turnstile where needed)
lib/                 # supabase clients, scoring helpers (pure, unit-tested), email templates
supabase/migrations/ # schema, RLS, RPCs, cron jobs: the real security boundary
supabase/seed/       # cities15000 import, test users
tests/               # vitest (scoring, normalization), rls/ (policy tests), e2e/ (playwright)
```

### Pattern 1: Security lives in Postgres RLS, not in components
Every table has RLS on. A helper is `create function has_post() returns boolean security definer stable as $$ select exists(select 1 from posts where owner = auth.uid() and deleted_at is null) $$`. Feed reads require `auth.uid() is not null and has_post()` and no block in either direction. Next.js server actions are public endpoints [CITED: nextjs.org/docs/app/guides/data-security], so they re-check identity anyway.

### Pattern 2: The concealed preview is a separate RPC, not a filtered table read
The `preview_cards()` RPC (SECURITY DEFINER, `limit 3`) returns only a display handle, reaction counts and a coarse "posted N hours ago". It **never returns clue columns, playlist or contacts**, so anonymous users have no grant on `posts` at all. Pagination and filters are simply absent for the `anon` role.

### Pattern 3: Directional scoring with distance-tolerant cities
`score(viewer, candidate)`:
- `dirA` = the viewer's twin clues compared with the candidate's own details.
- `dirB` = the candidate's twin clues compared with the viewer's own details.
- City agreement: the same geonameid, **or** a haversine distance of 60 km or less `[ASSUMED threshold; tune]`, **and** the same country.
- Rank: both directions' locations agree > one direction agrees > country-only. Within a tier, rank by the count of agreeing optional clues minus conflicts.
- Output `{agree:[], conflict:[], missing:[], mutual:bool}`.
- The strong-alert rule uses a config constant `STRONG_MIN_AGREEING_CLUES = 1` (locked decision: easy to change).

### Pattern 4: Connection state machine as a single row per unordered pair
`connections(user_lo, user_hi, requester, status in ('pending','accepted','declined','blocked'), note, updated_at)` with `unique(user_lo,user_hi)`. Transitions run through SQL functions with `for update`. A `declined` row blocks re-requests forever (a locked decision). `blocked` overrides everything and hides both users. `contacts` RLS: a row is readable when there is an `accepted` connection with the owner and the owner selected that field.

### Pattern 5: Outbox for every email and webhook
Insert into `outbox(kind, recipient, payload, dedupe_key unique, attempts, sent_at)` inside the same transaction as the state change. `pg_cron` runs every minute and calls an Edge Function or Next.js route that sends and marks rows. Retries use backoff, and `dedupe_key` prevents duplicates.

### Anti-Patterns to Avoid
- **Magic links as the only sign-in.** Users arriving from Instagram or TikTok open the link inside an in-app browser. The email opens in a different browser, so the session ends up in the wrong place. Use the 6-digit OTP (`{{ .Token }}` in the template) [CITED: supabase.com/docs/guides/auth/auth-email-passwordless].
- **Loading the Spotify iframe on render.** It sets a tracking-grade cookie immediately (see Embeds).
- **Uploading Wrapped screenshots.** The competitor does this on-device. Screenshots carry names and avatars; skip the feature.
- **Hard-filtering by exact city string.** Spotify's "close to" snapping makes exact matches miss.
- **Sending PII to Discord.** The webhook payload is the report id, reason code and an admin link only.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| Auth, OTP, sessions | Custom tokens | Supabase Auth + `@supabase/ssr` | Session rotation, rate limits, reuse detection |
| Authorization | `if` checks in components | Postgres RLS + SECURITY DEFINER RPCs | One enforcement point, testable |
| Bot detection | Honeypots or CAPTCHAs | Turnstile (free: "Up to 20 widgets") | Invisible, free |
| City database | Scraping or a paid geocoder | GeoNames cities15000 (CC BY 4.0) | Attribution only; ~25k rows |
| Country names, i18n | A list file | `Intl.DisplayNames(locale,{type:'region'})` | Built in, localized |
| Job queue | Redis/queue service | Outbox table + `pg_cron` | No extra infrastructure |
| Admin UI (1A) | A custom dashboard | Supabase Studio + audited SQL functions | Saves 2+ days; add a UI in 1B |
| Email transport | SMTP code | Supabase custom SMTP → Resend | Auth mail without code |

## Auth recommendation (avoids per-sign-in email bottlenecks)

- **Email OTP (6-digit code)** via Supabase. One email at signup; after that, sessions persist because Supabase refresh tokens "never expire but can only be used once" [VERIFIED: supabase.com/docs/guides/auth/sessions]. A returning user on the same device sends **zero** emails. Time-box and inactivity timeouts are Pro-only, so leave them off for users.
- **Must-do settings** [VERIFIED: supabase.com/docs/guides/auth/rate-limits and auth-smtp]:
  - Built-in mail: "2 emails per hour" and "will refuse to deliver messages to addresses that are not part of the project's team". **Custom SMTP is mandatory.**
  - After custom SMTP: "a low rate-limit of 30 messages per hour is imposed" by default. **Raise it before launch** (e.g. 2,000/h) or signups fail silently during a spike.
  - Per-user OTP throttle: "60 seconds window" (keep). Sign-ins: "30 requests per 5 minutes" per IP (raise for shared NAT/mobile carriers).
- **Passkeys:** Supabase passkeys are **beta** (changelog 2026-05-28; "API may change") [CITED: supabase.com/changelog/46458]. Defer; add them in 1B as a "skip email next time" option.
- **Google/Apple OAuth** would remove email cost entirely but is outside the locked "email sign-in" decision. Offer it as an option to the user.
- **Admin accounts:** require Supabase MFA (TOTP) for any account with the `admin` claim.

## Spotify playlist embeds (FIND-04)

- oEmbed works for playlists without auth: `GET https://open.spotify.com/oembed?url=<playlist url>` returns `html`, `iframe_url`, `title`, `thumbnail_url` [VERIFIED: live probe this session]. **[CHANGED vs docs]** The docs page doesn't list `iframe_url`, but the live response includes it.
- **Cookies:** loading `https://open.spotify.com/embed/playlist/<id>` returns `set-cookie: sp_t=<id>; Max-Age=31536000; Domain=.spotify.com; Secure; SameSite=none` and `sp_landing=...` before any interaction [VERIFIED: curl probe output, 2026-12-03]. This is a one-year cross-site identifier, so treat it as **non-essential**. **Use a click-to-load facade:** a static card with the playlist title and the label "Load Spotify player (Spotify will set cookies)", and set the iframe `src` only on click. Do not cache Spotify artwork: Widget Terms say "You may not use a Widget to locally cache any Spotify Content" [CITED: developer.spotify.com/documentation/embeds/terms]. Show the title text only, or hotlink the thumbnail after the click.
- **Terms:** "By using Spotify Embeds, you accept the Spotify Developer Terms of Service" [CITED: developer.spotify.com/documentation/embeds]. Widget Terms say the "Play Button may not be used for commercial purposes"; you must display widgets "without alteration"; "You may not collect or store personal information about Spotify users such as a name, user ID"; and "You may not suggest a partnership with, sponsorship by, or endorsement by Spotify". The free finder is arguably non-commercial, but a funnel to a paid hub on the same domain is a grey area. `[ASSUMED interpretation, legal review]`
- Validation: accept only `^https://open\.spotify\.com/playlist/[A-Za-z0-9]{22}` (strip query) and store the playlist id only, never the Spotify user id from oEmbed.

## Known gaps: findings and concrete recommendations

### Gap 1: Launch timing (trend window)

- Wrapped launched 2026-12-02. Competitors were live on day 1: wrappedtwinfinder.de with 12 languages, OTP-free email + "Instagram" contact revealed "only after both people say yes", and "Unconfirmed entries are deleted after 24 hours" [CITED: wrappedtwinfinder.de, fetched]. Press also covers a Spanish developer's site and NYT-reported shared spreadsheets [CITED: Yahoo/TechCrunch/Forbes headlines].
- **Minimal 1A slice (target: live by about 2026-12-12; 8–10 person-days solo):**

| # | Slice | pd |
|---|---|---|
| 1 | Project, Supabase Pro, Vercel Pro, domain, Resend SMTP, Turnstile, OTP sign-in, 18+ checkbox | 1.5 |
| 2 | Schema + RLS + post create/edit/delete (own + twin clues per the verified field table), city picker | 2 |
| 3 | Concealed 3-card preview, gated feed with cursor paging, directional scoring + evidence, country/city filters | 2 |
| 4 | Connections (request with note, accept, decline, block), contact reveal, request email via outbox | 1.5 |
| 5 | Report (reason + optional text) → Discord + admin email; Studio-based moderation SQL functions + audit log; reporter receipt/closure email | 1 |
| 6 | Privacy policy, ToS, imprint, self-serve delete, season expiry cron, view quotas, rate limits, smoke E2E, a11y pass | 1.5 |
| | **Total** | **≈9.5** |

- **Defer safely to 1B (+12–16 pd):** emoji reactions (0.5), playlist link plus facade embed (1), opt-in strong-match alert digest plus unsubscribe (1.5), in-app notification centre (1; 1A shows a pending-request badge only), admin UI with MFA (2), full Wrapped-inspired design system (2–3), i18n for 4–6 languages (2–3), self-serve JSON export (0.5; 1A handles requests by email within one month), restore drill plus monitoring dashboards (1), broader test suite (2). **Full Phase 1 ≈ 22–26 pd.**
- **Phase 2 must not gate launch.** ROADMAP.md:19 says "Phase 2 is part of the first finder release." At an estimated 15–25 pd `[ASSUMED]`, that dependency pushes launch to late January, after the trend `[ASSUMED decay]`. **User decision required.**

### Gap 2: Name and trademark (implementation impact only)

- [CITED: developer.spotify.com/terms §VII.1.3] "You agree not to attempt to use or register any trademark or domain name that includes the word "Spotify"". §IV.2.3.2 prohibits "using Spotify Marks as part of the name of your company or service". The Design Guidelines say: "The app name should not include 'Spotify'... suggesting to users that it is 'for Spotify' is acceptable" [CITED: developer.spotify.com/documentation/design].
- **Impact on Phase 1:**
  - (a) Using embeds binds the operator to these terms, so **FIND-04 cannot ship on spotifyhub.com**.
  - (b) Any later Spotify API application (HUB-04) would likely be rejected under this name `[ASSUMED]`.
  - (c) Domain and brand are a takedown/UDRP exposure mid-trend `[ASSUMED]`.
  - (d) Do not use Wrapped logos, the Spotify green, or the "Wrapped" wordmark. The press assets in `references/` are for inspiration only.
- **Implementation:** put the brand name, domain, sender address, and the OG/meta strings in one config module so renaming costs minutes. Register the new domain **before** setting up Resend DNS (SPF/DKIM per domain) and the Turnstile hostnames. Add the footer text "Not affiliated with or endorsed by Spotify." Use "Spotify" only descriptively ("for Spotify Wrapped Audio Twins").

### Gap 3: Privacy law (international users by design)

Minimum viable compliant set for launch (legal review recommended; tags below):

| Item | Recommendation |
|---|---|
| Lawful basis | Art 6(1)(b) contract: account, post, matching, connections, service emails. Art 6(1)(f) legitimate interests: safety, anti-abuse, 30-day post-deletion retention (record a short LIA). Art 6(1)(a) consent: Spotify embed load (facade click). Strong-match alerts are opt-in, so treat them as consent or contract and keep the unsubscribe. `[ASSUMED legal analysis]` |
| Special-category data | None collected. Don't add free-text "about me" in 1A because it invites special-category disclosure. `[ASSUMED]` |
| Cookies | First-party auth cookies only → strictly necessary → **no banner needed**. The Spotify iframe sets `sp_t` (verified) → load only on click, with notice. No analytics in 1A, or cookieless only. Turnstile: Cloudflare states it does not use cookies for tracking `[ASSUMED, verify in the Turnstile privacy addendum]`. |
| Privacy policy | Controller identity and contact; data list (email, own and twin clues, contacts, connection notes, reports, IP logs); purposes and bases; recipients/processors; transfers (Supabase/Vercel/Resend are US-linked → SCCs/DPF) `[ASSUMED]`; retention (season expiry; deletion + 30 days; backups 7 days on Supabase Pro [VERIFIED]); rights; complaint to a supervisory authority; 18+ statement. |
| ToS | 18+, acceptable use, no harassment, no scraping, moderation discretion, "a match is a lead, not verification", non-affiliation with Spotify, liability limits. |
| Processor list | Supabase (DB/auth), Vercel (hosting/logs), Resend (email), Cloudflare (Turnstile/DNS), Discord (moderator alerts; no PII in payloads). Spotify is an independent third party once the embed loads. Sign or accept each DPA. `[ASSUMED: all offer DPAs]` |
| Rights handling | Self-serve delete in 1A; access/export by email in 1A and self-serve JSON in 1B. Respond within one month (GDPR Art 12(3)) `[ASSUMED citation; well-known]`. Log requests. |
| EU/UK representative | If the operator is outside the EU, Art 27(1) says "the controller... shall designate in writing a representative in the Union". The 27(2) exemption requires processing that "is occasional", which a systematic matching service is unlikely to meet [CITED: gdpr-info.eu/art-27-gdpr]. The same logic applies to a UK representative `[ASSUMED]`. **The operator's country is unknown (user decision).** |
| UK ICO fee | Organisations including sole traders "need to pay a data protection fee" unless exempt [CITED: ico.org.uk/for-organisations/data-protection-fee] (relevant if UK-established). |
| DPIA | Short DPIA recommended: an adult-only matching of strangers on quasi-identifiers is novel and could be used for stalking. `[ASSUMED]` |
| Other regimes | US state laws (CCPA thresholds unlikely to be met at launch), Brazil LGPD, etc. The EU/UK GDPR baseline covers most obligations. `[ASSUMED]` |

### Gap 4: Re-identification and anti-scraping

- Risk: city (≥15k population) + exact age + star sign (1/12) + join month (~1/180 of 15 years) narrows a city of 1M Spotify users to roughly single digits `[ASSUMED arithmetic: 1e6 × 0.015 × 1/12 × 1/180 ≈ 7]`. Add shared artists or the gift song, and a known acquaintance can confirm "that's them". Spotify shows these values to only *one* person; the finder shows them to every post-holder.
- **What to show at each gate:**

| Gate | Shows |
|---|---|
| Anonymous | 3 cards: random handle, "posted N h ago", reaction counts. **Nothing location-related** (not even country flags). |
| Signed in, no post | Nothing more than the anonymous view (locked). |
| Signed in + post (default) | Each candidate's **city + country** (needed for matching), plus an evidence summary. **Evidence-only disclosure** for the remaining clues: show the raw value only where it *agrees* with your own twin clues (you already know it from your Wrapped); otherwise show "differs" or "not given". `[Recommendation, user decision]` |
| Accepted connection | Owner-chosen contact fields. |

- **Controls:**
  1. Turnstile on OTP request and post creation.
  2. The email must be verified via OTP before the post becomes visible.
  3. **Per-account view quota**, e.g. 300 card views/day and 60 filter queries/hour, server-enforced with a `view_log` count `[ASSUMED numbers; tune]`.
  4. Cursor paging, max 20 per page; no total counts; no sort by arbitrary fields.
  5. Filters only on location tiers and "mutual only", no free filter on age/star sign (prevents enumeration). `[Recommendation; "granular filtering" in REQUIREMENTS needs user sign-off on this narrowing]`
  6. No export or API in Phase 1.
  7. One post per account; one account per email; posts by brand-new accounts are hidden for 10 minutes `[ASSUMED]`.
  8. Vercel WAF rate rule per IP on `/api` and actions.
  9. Detect and flag accounts hitting the quota repeatedly; the moderator can ban.
  10. Random handles; no real names; profile text off in 1A.
  11. `robots` noindex on all gated routes.

### Gap 5: Viral-load costs

Assumptions `[ASSUMED]`: emails per signup in week one with the OTP plus long-session design ≈ **2.0** (1 OTP + 0.3 re-login on a new device + 0.5 connection-request emails + 0.2 alerts/moderation); the peak day is 35% of the weekly signups; each post is about 3 KB with indexes, plus view logs.

| Scenario (signups in week 1) | Emails/week | Peak day | Email cost (month) | Supabase | Hosting | **≈ Month total** |
|---|---|---|---|---|---|---|
| Low 1k | 2k | 350 | Resend Free fails (100/day) → **Pro $20** | Pro $25 (well under 100k MAU, <1 GB) | Vercel Pro $20 | **≈ $65** |
| Base 20k | 40k (≈60–80k/mo with tail) | 7k | Resend Pro $35 (100k) | $25 | $20 (+ minor overage) | **≈ $80–100** |
| Spike 200k | 400k (≈600k–800k/mo) | 70k | Resend Scale $650 (1M) — **or SES ≈ $60–80** | $25 + MAU overage (200k − 100k) × $0.00325 = **$325** + disk/egress ≈ $10 | Vercel Pro $20 + on-demand ≈ $20–80 | **≈ $1,050 with Resend / ≈ $480 with SES** |

Prices are from fetched pricing pages: Resend [VERIFIED: resend.com/pricing: Free "3,000 / 100 daily", Pro "$20 50,000", Pro "$35 100,000", Scale "$650 1,000,000"], Supabase MAU overage [VERIFIED], SES "$0.10 / 1,000 emails" [VERIFIED: aws.amazon.com/ses/pricing], and Cloudflare Email "$0.35 per 1,000" after 3,000 [VERIFIED].
**[CHANGED vs 2026-12-03 research]** Old: "Illustrative baseline: ... $30–50/month". New: the realistic launch floor is **≈$65/month**, because Vercel Hobby is non-commercial and Supabase Free has no backups or production SMTP. Spike month risk is **≈$0.5–1k**, dominated by email and Supabase MAU overage, not compute.

**Recommendation:**
- Start on Resend Pro $20. Apply for SES production access on day 1 as the overflow and cheap path; switching later is just changing the Supabase SMTP credentials plus the outbox sender.
- Design to minimize email: OTP + persistent sessions; connection requests batched (at most 1 email/hour per recipient); match alerts as a daily digest.
- **Budget alarms:** Vercel spend management alert at $50 and $150 with the hard budget decided by the user; Supabase Pro spend cap stays **on** at launch (check that MAU overage is billed with the cap on `[ASSUMED unknown]`); Resend usage alert at 80% of plan `[ASSUMED feature]`; AWS Budgets at $25/$100 if SES is used. Log a daily `select count(*)` of signups/emails to Discord.
- **Graceful degradation:** if the OTP send fails (429 or provider limit), show "We're busy. Try again in a few minutes" and keep the entered post draft in `localStorage`.

### Gap 6: Data lifecycle and Wrapped-year versioning

- Add `season smallint not null default 2026` on `posts` (and on `connections` through the posts). Typed columns cover the 2026 clue set. A `clue_schema_version smallint` lets the 2027 migration add or rename fields without guessing. Keep it ponytail-simple: no generic JSON clue engine until 2027 shows the actual new fields.
- **Expiry:** a `season_closes_at` constant (proposal: **2027-03-31**, user decision `[ASSUMED]`). A reminder email goes 14 days before; then posts are hidden; then posts, connections, contacts and notes are hard-deleted 30 days later. Accounts with no post in a later season are deleted after 12 months of inactivity `[ASSUMED, user decision]`. The 30-day abuse tombstone (locked) stores a hashed email plus the block list and report refs only.
- Backups: Supabase Pro daily backups last 7 days, so deleted data is fully gone from backups within 7 days. State this in the privacy policy.
- **2027 reuse:** the account persists. A new season means a new post; the old post never resurfaces. The `season` field is in every query's `where` clause, with an index of `(season, twin_country, own_country)`.

### Gap 7: Location input and i18n

- **Country:** a `<select>` of ISO-3166 alpha-2 codes labelled by `new Intl.DisplayNames([locale], {type:'region'})`. There are no licensing issues, and it is localized for free.
- **City:** a typeahead over **GeoNames cities15000** (~25,000 rows; "all cities with a population > 15000 or capitals") [VERIFIED: download.geonames.org/export/dump/readme.txt], filtered by the chosen country and searching `name`, `asciiname` and the `alternatenames` column, which already includes many native-script names. **License:** "Creative Commons Attribution 4.0 License", so add "City data © GeoNames (CC BY 4.0)" in the footer or about page.
  - cities15000 rather than cities500 (~185k rows): Spotify reports "close to" a notable city `[ASSUMED]`, and fewer rows means less ambiguity and a smaller table.
  - **Fallback:** "My city isn't listed" stores raw text plus country, and matching then uses an exact normalized string. Moderators can map these later.
- **Matching:** store `geonameid, lat, lon`. Agreement means the same id or ≤60 km (Pattern 3), which absorbs Spotify's snapping (a user in Badalona enters Barcelona, or the reverse).
- **Prompt copy:** for "your city", ask *"Your city, or the nearest big city (what your twin would see)"*.
- **No hosted geocoder** (Mapbox/Google) in 1A: those cost money, need API keys, and have terms on storing results `[ASSUMED]`.
- **i18n:** twins are cross-country by definition, so the audience is multilingual on day 1, and the competitor ships 12 languages. Recommendation: 1A ships in English with localized country names and native-script city search; 1B adds es, pt-BR, de, fr, id, tr (proposal; follow traffic). Keep all copy in one `messages/en.json` from day 1 so translation is just adding files. `[ASSUMED language priorities]`

## Runtime State Inventory

Not a rename phase; the repo has no application code. **Name change note:** if the brand changes later, the runtime state outside git is the domain DNS, Resend sender domain (SPF/DKIM), Turnstile allowed hostnames, Supabase Auth Site URL and redirect allow-list, email templates stored in the Supabase dashboard, the Discord webhook name, and Vercel project domains. **Choosing the name before step 1 of slice 1A avoids all of these.**

## Common Pitfalls

### Pitfall 1: Supabase custom-SMTP default of 30 emails/hour
**What goes wrong:** OTP emails stop after 30/hour during a spike. **How to avoid:** raise the limit in Auth → Rate Limits immediately after enabling SMTP, and load-test 200 OTP sends. **Warning sign:** 429 `over_email_send_rate_limit`. `[error code ASSUMED]`

### Pitfall 2: Magic links in in-app browsers
**What goes wrong:** the user opens the site from Instagram or TikTok, and the link opens in a different browser that has no draft and no session. **Avoid:** use an OTP code.

### Pitfall 3: Gate enforced only in UI
**What goes wrong:** the `anon` key can query `posts` directly. **Avoid:** give `anon` no SELECT grant on `posts`, serve the preview only via RPC, and add an RLS test that calls with the anon key and expects 0 rows.

### Pitfall 4: Assuming reciprocity
**What goes wrong:** a twin match is ranked low because B's twin clues don't point back to A. **Avoid:** directional scoring; show "One-way match: their twin description doesn't match you, which is normal."

### Pitfall 5: Treating the Spotify embed as essential
It sets `sp_t` for a year at load. Use the facade.

### Pitfall 6: Exact-string city matching
"Barcelona" vs "Barcelona, Catalonia" vs "Badalona". Use geonameid plus distance.

### Pitfall 7: PII in logs, Discord and email
Connection notes and contacts must never appear in Vercel logs, error messages or the webhook. Log IDs only.

### Pitfall 8: Supabase Free in production
It pauses after 1 week inactive, has no backups, and auth mail is limited to team addresses. Use Pro from day 1.

## Code Examples

### Turnstile server verification (no dependency)
```typescript
// Source: developers.cloudflare.com/turnstile (siteverify) [CITED, endpoint ASSUMED from training; verify]
export async function verifyTurnstile(token: string, ip?: string) {
  const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: new URLSearchParams({ secret: process.env.TURNSTILE_SECRET!, response: token, ...(ip ? { remoteip: ip } : {}) }),
  });
  return ((await r.json()) as { success: boolean }).success;
}
```

### Email OTP (Supabase)
```typescript
// Source: supabase.com/docs/guides/auth/auth-email-passwordless [CITED]; template must contain {{ .Token }}
await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: true } });
// later, user types the 6-digit code:
await supabase.auth.verifyOtp({ email, token: code, type: 'email' });
```

### Gate helper and RLS (sketch)
```sql
-- [ASSUMED sketch; planner turns into migration + tests]
create function public.has_post() returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from posts where owner = auth.uid() and deleted_at is null and season = 2026)
$$;
revoke all on posts from anon;
create policy feed_read on posts for select to authenticated
  using (has_post() and deleted_at is null and hidden_by_mod = false
         and not exists (select 1 from connections c where c.status = 'blocked'
                         and least(c.user_lo, c.user_hi) = least(auth.uid(), owner)
                         and greatest(c.user_lo, c.user_hi) = greatest(auth.uid(), owner)));
```

### Spotify playlist validation and facade
```typescript
// Source: oEmbed live probe 2026-12-03 [VERIFIED response shape]
const PLAYLIST = /^https:\/\/open\.spotify\.com\/playlist\/([A-Za-z0-9]{22})/;
export const playlistId = (url: string) => PLAYLIST.exec(url.trim())?.[1] ?? null;
// Render: <button>Load Spotify player (sets Spotify cookies)</button>; on click set
// iframe src = `https://open.spotify.com/embed/playlist/${id}`
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|---|---|---|---|
| Supabase built-in SMTP for small apps | Custom SMTP required; built-in mail is 2/h and team-only | current docs | Resend/SES is setup step 1 |
| Magic links | Email OTP codes / passkeys (Supabase passkeys beta 2026-05-28) | 2026 | OTP now, passkeys in 1B |
| Next.js 15 | Next.js 16.x (16.5.0 published 2026-12-02) | 2026 | Pin a release ≥7 days old |
| Cloudflare Email Routing only | Cloudflare Email Sending public beta (2026-04-16) | 2026-04 | Cheap, but new-account quota is low |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|---|---|---|
| A1 | Twin "Age" derives from the reported DOB (not listening age) | Audio Twin facts | Low: the label "Age:" is verified; only the derivation is assumed |
| A2 | "Close to" means snapping to a nearby notable city | Gap 7 | Medium: the distance threshold may need tuning |
| A3 | ±1 age tolerance and 60 km city threshold | Pattern 3 | Low: tunable constants |
| A4 | Usual-listening labels beyond "Late night" | Field table | Medium: needs more screenshots; use free-text fallback |
| A5 | shared_top_artists_count is equal on both sides | Field table | Low |
| A6 | Wrapped stays in the app through ~January; trend decays within weeks | Gap 1 | High: drives the launch plan |
| A7 | Phase 2 effort 15–25 pd | Gap 1 | Medium |
| A8 | Emails per signup ≈ 2.0, peak day 35% | Gap 5 | Medium: cost bands shift |
| A9 | Supabase spend cap behaviour with MAU overage | Gap 5 | Medium: possible bill surprise |
| A10 | Lawful bases, DPA availability, transfers, the UK representative, the one-month DSR deadline | Gap 3 | High: legal; get review |
| A11 | Turnstile sets no tracking cookies | Gap 3 | Low/Medium |
| A12 | Quota numbers (300 views/day, 60 filters/hour, 10-minute new-post delay) | Gap 4 | Low: tunable |
| A13 | Embeds on a funnel-to-paid site are "commercial" under Widget Terms | Embeds | Medium: legal |
| A14 | The name causes HUB-04 rejection or a UDRP risk | Gap 2 | Medium |
| A15 | SES production-access review ~1 day | Alternatives | Low |
| A16 | Season close 2027-03-31; 12-month inactive deletion | Gap 6 | Low: user decision |
| A17 | Turnstile siteverify endpoint URL | Code Examples | Low: verify in docs |
| A18 | Supabase error code name for the SMTP rate limit | Pitfall 1 | Low |

## Open Questions

1. **Is the pairing reciprocal?** We know Spotify is silent, and a spokesperson said (secondhand) that the information shown differs. Recommendation: collect 5–10 real pairs from early users (with consent) and check; keep directional scoring regardless.
2. **What are the full "Usually listens" labels?** We only have "Late night". Recommendation: an enum of {Morning, Afternoon, Evening, Late night} `[ASSUMED]` plus "Other". Fix the labels after seeing real screenshots in the first days.
3. **Where is the operator legally established?** This decides the Art 27 representative, ICO fee, imprint (German-style Impressum if targeting DE) and governing law.
4. **Does Supabase's spend cap block MAU overage or bill it?** Check the Supabase billing FAQ before launch.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|---|---|---|---|---|
| Node.js | Next.js | ✓ | v26.13.1 | — |
| npm | install | ✓ | 11.20.0 | — |
| Docker | Supabase local stack for RLS tests | ✓ | 29.1.3 (daemon running) | Test against a staging project |
| Supabase CLI | migrations, local DB | ✗ | — | `npx supabase` (devDependency) |
| ffmpeg | (research only) | ✓ | — | — |
| git, gh | VCS | ✓ | — | — |
| whois | domain check | ✗ | — | No observation of spotifyhub.com registration status was made |
| Accounts: Supabase, Vercel, Resend, Cloudflare, domain registrar, Discord webhook | deploy | unknown | — | **Human checkpoint**: the user creates them |

## Validation Architecture

### Test Framework
| Property | Value |
|---|---|
| Framework | Vitest 5.x (unit), Supabase local (Docker) + Vitest for RLS/RPC, Playwright 1.65 (E2E) |
| Config file | none yet (Wave 0) |
| Quick run command | `npx vitest run --project unit` |
| Full suite command | `npx supabase start && npx vitest run && npx playwright test` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| FIND-01 | Create/edit/delete post; both cities and countries required; 18+ checkbox required | integration + e2e | `npx vitest run tests/rls/posts.test.ts`; `npx playwright test e2e/post.spec.ts` | ❌ Wave 0 |
| FIND-02 | Anon gets exactly 3 concealed cards; anon/no-post cannot page or filter via API | integration (anon key against RPC and table) | `npx vitest run tests/rls/gate.test.ts` | ❌ Wave 0 |
| FIND-03 | Directional scoring, distance tolerance, agree/conflict/missing, ranking tiers | unit | `npx vitest run tests/unit/score.test.ts` | ❌ Wave 0 |
| FIND-04 | Playlist URL validation; no iframe before click | unit + e2e (assert no request to open.spotify.com before click) | `npx playwright test e2e/embed.spec.ts` | ❌ 1B |
| FIND-05 | Request/accept/decline; contacts invisible until accepted; repeat after decline rejected; concurrent accept | integration | `npx vitest run tests/rls/connections.test.ts` | ❌ Wave 0 |
| FIND-06 | Outbox row on request; dedupe; strong-alert rule with `STRONG_MIN_AGREEING_CLUES` | unit + integration | `npx vitest run tests/unit/alerts.test.ts tests/rls/outbox.test.ts` | ❌ Wave 0 |
| SAFE-01 | Block hides both ways and revokes contacts; report needs a reason | integration | `npx vitest run tests/rls/block.test.ts` | ❌ Wave 0 |
| SAFE-02 | Moderator hide/restore writes audit_log; Discord payload contains no email, notes or contacts | integration | `npx vitest run tests/rls/moderation.test.ts` | ❌ Wave 0 |
| QUAL-01 | Mobile viewport, keyboard paths, axe scan | e2e | `npx playwright test e2e/a11y.spec.ts` (with an axe scan `[package to verify]`) | ❌ Wave 0 |
| QUAL-02 | View quota returns 429; Turnstile required on OTP and post; season expiry hides then deletes | integration | `npx vitest run tests/rls/quota.test.ts tests/rls/expiry.test.ts` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run --project unit` (<10 s)
- **Per wave merge:** full vitest including RLS against local Supabase, plus Playwright smoke
- **Phase gate:** full suite green, plus a manual 200-OTP load check against staging SMTP before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `vitest.config.ts` with `unit` and `rls` projects
- [ ] `tests/helpers/supabase.ts`: create users (anon, no-post, with-post, admin) against the local stack
- [ ] `playwright.config.ts` with mobile and desktop projects
- [ ] `supabase/seed/cities_test.sql`: a small GeoNames subset (Barcelona, Badalona, Madrid, plus two ambiguous names such as Springfield US and Valencia ES/VE)

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---|---|---|
| V2 Authentication | yes | Supabase email OTP; Turnstile; admin MFA (TOTP) |
| V3 Session Management | yes | `@supabase/ssr` HttpOnly cookies; refresh rotation (Supabase default) |
| V4 Access Control | yes | Postgres RLS + SECURITY DEFINER RPCs; no `anon` grants on posts/contacts |
| V5 Input Validation | yes | zod in every server action; DB CHECK constraints; playlist regex |
| V6 Cryptography | minimal | Platform TLS; no custom crypto; tombstone email = SHA-256 with a server pepper |
| V7 Error/Logging | yes | IDs only in logs; no notes, contacts or emails in Discord |
| V11 Business Logic | yes | Connection state machine with row locks; quotas; one post per account |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---|---|---|
| Scraping post-holders' clues | Information disclosure | Quotas, evidence-only disclosure, Turnstile, no export |
| Gate bypass via direct PostgREST | Elevation | No anon grants; RLS tests with the anon key |
| Harassment after contact reveal | Spoofing/abuse | Accept-gated reveal; block revokes; report flow |
| Repeat requests (stalking) | Abuse | Unique pair row; decline is terminal |
| Mass signup / email bombing | DoS | Turnstile, Supabase OTP 60 s throttle, IP rate limit |
| Server action IDOR | Tampering | RLS on all writes (`owner = auth.uid()`) |
| Third-party tracking via embed | Information disclosure | Click-to-load facade |
| Webhook/email PII leakage | Information disclosure | Payload allow-list; tests |

## Gaps vs 02-DRAFT.md

| # | Gap | Severity |
|---|---|---|
| 1 | The draft (and ROADMAP:19) keep Phase 2 as a launch prerequisite; there is no trend-window slice. Add 1A/1B split and launch 1A independently. | **BLOCK** (user decision) |
| 2 | Name/domain conflict with Developer Terms §VII.1.3 is not mentioned; FIND-04 embeds on spotifyhub.com would breach the terms the embeds bind you to. | **BLOCK** |
| 3 | No email sizing: Supabase built-in SMTP (2/h, team-only) and the custom-SMTP default of 30/h would stop signups on day 1. Need custom SMTP plus a raised limit plus a load check. | **BLOCK** |
| 4 | Clue model still says "verify actual wording". Now verified: the field table above. Age is "Age:" (not listening age); the gift song is directional. | FLAG (resolved by this research) |
| 5 | Assumes symmetric matching; needs directional scoring and a "one-way match" label. | FLAG |
| 6 | "Normalize input without guessing ambiguous locations" has no dataset or method. Use GeoNames cities15000 + country select + distance tolerance + free-text fallback; add the CC BY attribution. | FLAG |
| 7 | No anti-scraping or quasi-identifier controls beyond the post gate (quotas, evidence-only disclosure, narrowed filters, Turnstile on post). | **BLOCK** (privacy-first decision) |
| 8 | No cookie handling for the Spotify embed (`sp_t` set on load, verified). Needs a click-to-load facade. | FLAG |
| 9 | No legal document set: privacy policy, ToS, processor list, lawful bases, Art 27 representative question, DSR process. | **BLOCK** for public launch |
| 10 | No data lifecycle by season (expiry date, `season` column, 2027 reuse). | FLAG |
| 11 | "Validate first-party email auth" leaves the auth method open; specify OTP code (in-app browser pitfall) plus long sessions to avoid per-sign-in email. | FLAG |
| 12 | Work package 1 (CI, migration/rollback, restore drill, full design tokens, admin MFA UI) is front-loaded and too big for a trend launch; move most of it to 1B, but keep Supabase Pro backups from day 1. | FLAG |
| 13 | No i18n stance despite an international-by-definition audience (the competitor has 12 languages). | FLAG |
| 14 | "Granular filtering" (REQUIREMENTS FIND-03) conflicts with enumeration risk; propose location/mutual filters only. | FLAG (user decision) |
| 15 | No budget alarms or cost scenarios; Vercel Hobby is non-commercial. | FLAG |
| 16 | Package pinning (fresh releases of next, supabase-js) is not addressed. | FLAG |

## Sources

### Primary (HIGH)
- Local: `references/listener_experience/audio_twin_1ca2f327af.gif`, `listening_age_f8c012f5c4.gif` (frames extracted 2026-12-03)
- Live probes 2026-12-03: `open.spotify.com/embed/playlist/...` (Set-Cookie headers), `open.spotify.com/oembed`
- https://newsroom.spotify.com/2026-12-02/wrapped-audio-twin/ and https://newsroom.spotify.com/2026-12-02/wrapped-explained-listening-receipts/
- https://supabase.com/pricing · /docs/guides/auth/rate-limits · /auth-smtp · /auth-email-passwordless · /sessions
- https://resend.com/pricing · https://aws.amazon.com/ses/pricing/ · https://postmarkapp.com/pricing
- https://developers.cloudflare.com/email-service/platform/pricing/ and /limits/ · /workers/platform/pricing/ · /turnstile/plans/ · /waf/rate-limiting-rules/
- https://vercel.com/pricing · https://vercel.com/docs/plans/hobby
- https://developer.spotify.com/terms · /documentation/design · /documentation/embeds · /embeds/terms · /embeds/reference/oembed
- https://download.geonames.org/export/dump/readme.txt
- https://gdpr-info.eu/art-27-gdpr/ · https://ico.org.uk/for-organisations/data-protection-fee/
- npm registry (`npm view`) and gsd-tools package-legitimacy, 2026-12-03

### Secondary (MEDIUM)
- Yahoo Audio Twin explainer (secondhand NYT spokesperson quote); TechCrunch, Engadget and CBC coverage; https://wrappedtwinfinder.de/ (competitor)
- https://opennext.js.org/cloudflare; Cloudflare Email public-beta changelog (2026-04-16); Supabase passkeys beta changelog
- Vercel Terms (Hobby non-commercial) via search summary

### Tertiary (LOW)
- ICO embedded-content cookie commentary (search snippets); consent-vendor pages on Spotify embeds

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. Pricing and limits were fetched today; versions came from npm.
- Audio Twin semantics: MEDIUM. Labels are verified from the official GIF; reciprocity is secondhand.
- Architecture: MEDIUM-HIGH. Standard Supabase/Next patterns; SQL is a sketch.
- Costs: LOW-MEDIUM. Unit prices are verified; volumes are assumptions.
- Legal/privacy: LOW. Not legal advice; needs review.

**Research date:** 2026-12-03
**Valid until:** 2026-12-17 (fast-moving: trend, pricing, fresh package releases)

*Research note: the GSD research-plan/research-store caching seam was not used. Only built-in WebSearch/WebFetch were available (Brave/Exa/Firecrawl disabled), so findings were not cached.*
