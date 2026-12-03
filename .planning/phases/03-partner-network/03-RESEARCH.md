# Phase 2: Partner Network (was "and Finder Launch") - Research

> **Numbering note (2026-12-03):** phase numbers in this document predate the landing split. Current numbering: 1 Landing and Waitlist, 2 Finder, 3 Partner Network, 4 Paid Tools and Billing (see `.planning/ROADMAP.md`). File paths have been updated.

> **Review note (2026-12-03):** Written before the plan review, so it uses the old name ("SpotifyHub") and the old phase layout. Decisions since then: product renamed **Toolify** (`toolify.services`); order is landing → finder → partner network → paid tools; billing (old Phase 3) is folded into the first paid tool (now Phase 3); Phase 2 no longer gates the finder launch. See `.planning/research/2026-12-03-PLAN-REVIEW.md`. Findings below are unchanged.

**Researched:** 2026-12-03 (sources accessed 2026-12-03)
**Domain:** Partner data exchange (sync protocol, consent propagation), cross-site embed authentication, API/developer tooling, GDPR multi-controller sharing, launch sequencing
**Confidence:** MEDIUM overall. Browser and GDPR text are HIGH; effort numbers and trend-window claims are LOW/ASSUMED. This is not legal advice.

<user_constraints>
## User Constraints

No `02-CONTEXT.md` exists (init: `has_context: false`). Phase 2 has had no discuss-phase. The binding constraints are the product decisions already recorded, quoted verbatim below.

### Locked Decisions (verbatim)

From `.planning/PROJECT.md` [VERIFIED: .planning/PROJECT.md:27,39,46-48]:
- L27: "Partner exchange and full embeddable finder at finder launch; a real partner is not a launch prerequisite."
- L39: "Visitors see a preview of real posts. To scroll further or filter, they must sign in and create their own post."
- L46: "Allow partner sharing only after a deliberate yes/no choice, with no preselected response. Share matching clues and optional playlist, not saved contact details. Users can withdraw consent."
- L47: "Approve partners manually. Exchange posts in both directions; synchronize edits, deletion and consent withdrawal. Mix results into the finder, label their source, and hide stale partner posts during outages."
- L48: "Provide a documented API, examples, test access, integration library, and a full embeddable finder. Embedded visitors use SpotifyHub accounts and a secure SpotifyHub-hosted sign-in flow. Cross-site connection requests are supported where the partner implements them; otherwise link to the original post."

From `.planning/phases/02-free-audio-twin-finder/02-DISCUSSION-NOTES.md` [VERIFIED: 02-DISCUSSION-NOTES.md:7-9]:
- L7: "Adult participation: require users to confirm they are 18 or older; do not assume this verifies age."
- L8: "...Define and disclose handling for backups, partner copies and applicable legal obligations separately."
- L9: "Matching clues, including city, are visible only to signed-in users who have created a post. The public real-post preview must conceal those clues."

### Claude's Discretion
Not recorded, because no CONTEXT.md exists. The research treats the following as open: the protocol, the embed mechanism, tooling, effort, and sequencing.

### Deferred Ideas (OUT OF SCOPE)
None recorded for Phase 2.
</user_constraints>

<phase_requirements>
## Phase Requirements

Verbatim from [VERIFIED: .planning/REQUIREMENTS.md:18-21,33]:

| ID | Description | Research Support |
|----|-------------|------------------|
| PART-01 | "An author deliberately chooses whether to share a post with approved partners and can revoke sharing; share clues and optional playlist without private contact details." | Consent must name each partner (EDPB 05/2020 para 65): ask per partner, with one-click withdrawal in the same UI (paras 113-114). See Gap 3. |
| PART-02 | "Provide a two-way partner API with managed credentials and synchronization of updates, removals, and revoked consent; hide stale partner posts." | Recommended protocol: a lookup (federated query) first, then a pull cursor feed with tombstones (see Patterns 1-2). Standard Webhooks only as an optional "poke". |
| PART-03 | "Include partner results alongside local posts, label their source, and link to the original. Support cross-site requests when the partner implements them and use the link as fallback otherwise." | Lookup results are rendered as labelled link-outs. Defer cross-site requests: the link fallback satisfies the requirement text. |
| PART-04 | "Provide documentation, examples, test access, integration library, and a fully embeddable finder with SpotifyHub-hosted sign-in; no live partner is required for launch." | Embed protocol (Pattern 3): popup, exact-origin postMessage, PKCE-bound code, CHIPS session. The integration library is a generated OpenAPI client plus `standardwebhooks`; do not hand-roll an SDK. |
| QUAL-02 | "Review upstream licenses, platform terms, content rights, privacy, abuse prevention, and operational needs before launch." | Trademark (Gap 2), GDPR roles and transfers (Gap 3), scraping (Gap 4), lifecycle (Gap 6). |
</phase_requirements>

## Project Constraints (from CLAUDE.md)

- Project `CLAUDE.md` says: if the `refero-design` skill is missing, offer once to install it. This is relevant only to embed UI design work, not to protocol work.
- User global `CLAUDE.md` says: use Orca for worktrees and agent orchestration, not raw `git worktree` or background shells. In a repo with a `.repowise/` index, call repowise before grep. This repo has no `.repowise/` and no application code.
- `.planning/config.json`: `nyquist_validation: true`, `security_enforcement: true`, `commit_docs: true`. This run is research-only and the orchestrator said do not commit.

## Summary

The phase as drafted is a 39-62 person-day solo project (about 8-12.5 weeks), plus external legal and security-review calendar time. It stacks on top of an unbuilt Phase 1. Wrapped 2026 and Audio Twin launched on 2026-12-02 [CITED: newsroom.spotify.com/2026-12-02/wrapped-audio-twin/]. By 2026-12-03, 14 independent Audio Twin finder sites returned HTTP 200 [VERIFIED: curl probe, this session], and one claims more than 95,000 users [CITED: techcrunch.com 2026-12-02]. Gating launch on the full Phase 2 moves a "weeks-long" trend product to roughly March-May 2027. Recommendation: amend the locked decision at PROJECT.md L27 so that a **minimal partner v0** (7-10.5 person-days) ships at launch and the embed, cross-site requests and replication follow. This is the user's decision; it is not a research call.

Protocol: **do not replicate posts by default.** One existing finder, findmyaudiotwin.app, already runs a hand-approved **Partner API** [VERIFIED: fetched https://findmyaudiotwin.app/partners this session]. It is lookup-only: the partner POSTs one listener's clues with `"consent": true` and gets back `{"version":"1","candidate":true,"site":"..."}`. Owners opt in per partner, cards are eligible for 60 days, and keys are rate-limited to 15/min and 500/day. A federated lookup satisfies "exchange both directions, sync edits/deletion/withdrawal, hide stale posts during outages" by construction: no copies exist to go stale. It also defuses the bulk-export and scraping risk. Replication through a pull cursor feed with tombstones remains the documented v1 path for partners that need browseable cards.

Embed: in Dec 2026 a cross-site iframe cannot rely on its own first-party cookies in Safari (blocks all third-party cookies) or Firefox (partitions them). Chrome still allows third-party cookies by default, so do not design for Chrome. FedCM is Chromium-only (caniuse: unsupported in Firefox through 164 and Safari through 27.3). Use a **user-gesture popup to the SpotifyHub origin**. The popup returns a single-use, PKCE-bound code via `postMessage` with an exact `targetOrigin`, and the iframe exchanges it for a **CHIPS (`Partitioned`) session cookie**. Fall back to opening the finder in a top-level tab. Two hard problems sit outside engineering. First, the **name**: Spotify's developer branding guidelines say "The app name should not include 'Spotify'", and the Developer Policy says names should not begin with "Spot". Second, the **GDPR consent wording**: partners must be named, so "approved partners" in general is not specific consent.

**Primary recommendation:** Launch the finder with partner v0: per-named-partner consent, an authenticated lookup API in both directions, labelled link-outs, and a static OpenAPI doc page. Rename the product before anything partner-facing (API host, package, embed) is published. Ship the full embed afterwards.

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Per-partner consent capture/withdrawal | API / Backend | Browser (toggle UI) | Consent is a legal record (Art 7(1) demonstrability), so it is stored server-side and timestamped. |
| Inbound lookup API (partners query us) | API / Backend | Database | Auth, rate limits, matching and consent filtering must run server-side. |
| Outbound lookup (we query partners) | API / Backend (job or request-time fetch) | — | Partner keys must never reach browsers (draft research, L29). |
| Change feed / tombstones (v1) | Database (outbox table with monotonic seq) | API | The cursor equals the outbox sequence; tombstones are rows, not deletions. |
| Stale-post hiding | API / Backend | Database (TTL column) | Hide on read when `last_seen_at + ttl < now`. Never trust the client. |
| Embed rendering | Browser (iframe on SpotifyHub origin) | CDN | The iframe is the SpotifyHub origin, and the partner page never sees its DOM or storage. |
| Embed sign-in | Frontend server (first-party popup) | Browser (postMessage) | Credentials are entered only in a first-party top-level window. |
| Frame allowlist (`frame-ancestors`) | Frontend server (HTTP header per request) | Database (partner origins) | `frame-ancestors` is header-only; it is not supported in `<meta>`. |
| Disclosure log (who received what) | Database | API | Art 19 requires telling the data subject which recipients received their data, on request. |

## Standard Stack

Stack-agnostic. Phase 1 has not chosen a stack; the draft research leans to a TypeScript monolith with Postgres. Everything below is TypeScript and npm.

### Core
| Library | Version (npm, 2026-12-03) | Purpose | Why Standard |
|---------|---------|---------|--------------|
| OpenAPI Specification | 3.1 (3.2.0 released Sep 2025) | Partner contract | Use 3.1 for widest tooling support. 3.2 is backward-compatible and Swagger shipped support in Apr 2026 [CITED: learn.openapis.org/upgrading/v3.1-to-v3.2; swagger.io blog]. |
| `openapi-typescript` | 7.13.0 | Types from spec | 18.4M weekly downloads, MIT, legitimacy OK [VERIFIED: npm registry + legitimacy seam]. |
| `openapi-fetch` | 0.17.0 | Typed client = the "integration library" | Same repo as above, about 17.7M weekly downloads, legitimacy OK [VERIFIED: npm registry + seam]. README API: `createClient<paths>({ baseUrl })`, `client.GET(...)`. |
| `standardwebhooks` | 1.4.1 | Sign/verify webhook pokes (v1 only) | Implements the Standard Webhooks spec (`webhook-id`, `webhook-timestamp`, `webhook-signature`; HMAC over `msg_id.timestamp.payload`; `whsec_` secrets) [CITED: github.com/standard-webhooks spec]. Seam: SUS (too-new release); see audit. |
| `jose` | 6.2.19 | Short-lived signed embed codes / JWT if used | De-facto JOSE library, 232M weekly downloads. Seam: SUS (too-new release). |

### Supporting
| Library | Version | Purpose | When to Use |
|---------|---------|---------|-------------|
| `@scalar/api-reference` **or** `@redocly/cli` (pick ONE) | 1.86.2 / 2.87.0 | Render the docs page from the spec | Docs portal. Redocly also lints. |
| `@stoplight/spectral-cli` | 6.17.1 | Spec lint in CI | Optional; Redocly lint covers it if Redocly is chosen. |
| `vitest` | 5.1.2 | Unit and contract tests | Validation architecture. |
| `@playwright/test` | 1.65.2 | Cross-browser embed E2E (Chromium, Firefox, WebKit) | Embed tests. WebKit is not equal to real Safari or iOS, so a manual check is still needed. |

### Alternatives Considered
| Instead of | Could Use | Tradeoff |
|------------|-----------|----------|
| Lookup API | Full replication (cursor feed) | Browseable partner cards, but you must build tombstones, reconciliation and partner deletion SLAs, and it becomes a bulk-export channel. Use it for v1 only if a partner needs it. |
| Pull cursor feed | Push webhooks as primary | Push needs per-partner endpoint management, retries over days (spec example: 5s to 24h) and dead-endpoint handling. Pull is simpler for a solo dev. Webhooks only as an optional "something changed, pull now" poke. |
| Custom protocol | ActivityPub | Rejected. It is public-by-default and actor-centric, needs HTTP-signature federation, and deletes are advisory: the receiver "SHOULD remove", and nothing can enforce remote deletion [CITED: w3.org wiki ActivityPub Primer/Delete_activity; socialhub.activitypub.rocks]. It mismatches consented, private, allowlisted exchange. |
| Popup + CHIPS | FedCM | Chromium-only. caniuse: Firefox unsupported 2-164; Safari unsupported 3.1-27.3; global 73.19% [VERIFIED: caniuse.com/wf-fedcm fetched]. It is also designed for IdP-to-RP sign-in, not embedded app sessions. |
| Popup + CHIPS | Storage Access API as primary | It works in all three browsers but prompts per embed in Chrome and Safari, needs per-frame activation, and grants expire after 30 days [CITED: MDN Storage_Access_API, modified 2026-09-04]. Add it later as an enhancement only. |
| Generated client | Hand-written SDK | An SDK is ongoing maintenance for zero partners. Generated types plus `openapi-fetch` plus `standardwebhooks` cover "integration library". |

**Installation (when implementation starts; pin versions published at least 7 days earlier):**
```bash
npm install openapi-fetch jose            # runtime
npm install -D openapi-typescript @redocly/cli vitest @playwright/test   # tooling
# v1 only: npm install standardwebhooks
```

## Package Legitimacy Audit

Seam: `gsd-tools query package-legitimacy check --ecosystem npm`. The "too-new" reason refers to the **latest release date** (several shipped 2026-11-30 to 2026-12-02), not package age.

| Package | Registry | Age | Downloads/wk | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| openapi-typescript | npm | 6 yrs (2020-10) | 18.4M | github.com/openapi-ts/openapi-typescript | OK | Approved |
| openapi-fetch | npm | 3.7 yrs (2023-03) | 17.7M | same | OK | Approved |
| @redocly/cli | npm | 4.6 yrs (2022-05) | 5.0M | github.com/Redocly/redocly-cli | SUS (too-new release) | Flagged: pin a version ≥7 days old; planner adds checkpoint |
| @scalar/api-reference | npm | 3.3 yrs | 2.3M | github.com/scalar/scalar | SUS (too-new release) | Flagged: as above |
| standardwebhooks | npm | 2.7 yrs (2024-03) | 61.8M | github.com/standard-webhooks/standard-webhooks | SUS (too-new release) | Flagged: as above |
| jose | npm | 12.8 yrs | 232M | github.com/panva/jose | SUS (too-new release) | Flagged: as above |
| @stoplight/spectral-cli | npm | 5.5 yrs | 2.5M | github.com/stoplightio/spectral | SUS (too-new release) | Flagged: optional |

No package has a `postinstall` script (`npm view <pkg> scripts.postinstall` returned empty for all) [VERIFIED: npm registry].
**Packages removed due to [SLOP]:** none.
**Packages flagged [SUS]:** @redocly/cli, @scalar/api-reference, standardwebhooks, jose, @stoplight/spectral-cli. All are long-established; the flag only means pin a release older than 7 days, with a `checkpoint:human-verify` before install.
**Name availability:** `spotifyhub`, `@spotifyhub/embed` and `spotify-hub` are unregistered on npm (E404) [VERIFIED: npm registry]. Do not register them; see Gap 2.

## Architecture Patterns

### System Architecture Diagram

```
                           (A) PARTNER v0: federated lookup, no copies
 SpotifyHub user ──search──▶ SpotifyHub API ──(server, per-partner key)──▶ Partner /lookup
                                  │  ▲                                          │
                                  │  └──── {candidate, site/link, version} ◀────┘
                                  │        timeout/5xx ⇒ partner section hidden ("stale")
                                  ▼
                       Results: local cards + "From <Partner>" labelled link-outs

 Partner server ──POST /v1/lookup {consent:true, own clues, twin clues}──▶ SpotifyHub API
                     │ auth: bearer key per partner │ rate limit │ audit log
                     ▼
             consent filter: post.shared_with ∋ partner_id AND not expired AND not hidden
                     ▼
             reciprocal match ≥ threshold ──▶ {candidate:bool, link:https://<us>/p/<opaque>}
                                              (link requires sign-in + own post to view clues)

                           (B) v1 REPLICATION (only if a partner needs browseable cards)
 post edit/withdraw/delete/expire ─▶ outbox(seq++, partner-scoped) ─▶ GET /v1/feed?cursor=N
                                                                       ├─ upsert{id,version,season,expires_at,clues}
                                                                       └─ tombstone{id,version,reason}
 optional: webhook poke (Standard Webhooks, thin payload) ─▶ partner pulls feed

                           (C) EMBED (after launch)
 partner page ─iframe─▶ https://<us>/embed  [CSP frame-ancestors <approved origins>]
   anonymous: 3 preview cards, clues concealed, "Continue" ⇒ top-level tab (no auth in frame)
   sign-in click ⇒ window.open(https://<us>/embed/auth?challenge=S256(v))  ← first-party login
        popup ─postMessage(code, targetOrigin="https://<us>")─▶ iframe (opener)
        iframe POST /embed/session {code, verifier} ─▶ Set-Cookie: sid; Secure; HttpOnly; SameSite=None; Partitioned
        popup blocked / opener null ⇒ fallback: open finder top-level
```

### Recommended Project Structure (inside the Phase 1 monolith)
```
src/partners/
├── contract/openapi.yaml     # single source of truth; types generated from it
├── consent/                  # per-partner share grants + withdrawal + disclosure log
├── lookup/                   # inbound handler + outbound client (openapi-fetch)
├── feed/                     # v1 only: outbox → cursor feed, tombstones
└── embed/                    # v1: iframe route, popup auth, code exchange, CSP header
```

### Pattern 1: Federated lookup (recommended v0, and possibly all you need)
**What:** No partner stores our posts. On each search, the server asks each partner "do you have a consented, unexpired card that reciprocally matches these clues?" Partners ask us the same.
**Why it meets L47:** Edits, deletions, withdrawals and expiry are reflected on the next query because there is nothing to sync. When a partner is down, its results are absent, so stale posts are hidden by construction.
**Precedent:** findmyaudiotwin.app/partners: "A lookup returns a candidate flag and a site where the listener can continue... The authenticated POST searches eligible saved cards without creating a card or forwarding the listener's clues to other services... Use the result only for this lookup. The next request checks current permissions again." Limits: "up to 15 lookups per minute and 500 per day", body ≤ 4,096 bytes, errors 400/401/415/429 (`Retry-After`)/503 [VERIFIED: fetched 2026-12-03].
**Cost:** It cannot power opt-in "strong new match" emails for partner posts without periodic re-queries, and partner cards are not browseable or filterable. Accept this for v0.

### Pattern 2: Pull cursor feed with tombstones (v1)
- Cursor = monotonic `bigint` outbox sequence, **not timestamps** (clock skew and equal timestamps lose events).
- Each record carries `id` (opaque, **per-partner**: `HMAC(partner_secret, post_id)`, so partners cannot join IDs across each other), `version` (monotonic per record), `season`, `schema_version`, `expires_at`, `updated_at`.
- Withdrawal, deletion, moderation takedown and expiry all emit `tombstone{id, version, reason}` **without clue data**. Retain tombstones for at least the cursor retention window. If a partner's cursor is older than that window, return `410` and require a snapshot resync.
- Partner obligations (contract): apply tombstones within an SLA (decision), delete at `expires_at`, and never store beyond the post lifetime. "No technology can force a partner to delete a copy" (draft research L31). ActivityPub shows the same: the protocol cannot enforce remote deletion.
- Inbound (we pull partners): per-partner `last_seen_at`; hide partner records not refreshed within a TTL (decision, e.g. 24h); quarantine schema-invalid records.

### Pattern 3: Embed sign-in (v1)
1. The iframe on the SpotifyHub origin renders the anonymous preview only. It does no auth until the user clicks.
2. On click (transient user activation), the iframe generates `verifier`, then calls `window.open('https://<us>/embed/auth?challenge=S256(verifier)&embedder=<claimed origin>')`.
3. The popup is a **first-party** page. The user signs in or is already signed in. This interaction also satisfies browsers' "first-party interaction" prerequisites.
4. The popup mints a single-use `code` (60s, bound to the challenge and the claimed embedder, and checked against the approved-partner list). It sends `window.opener.postMessage({code}, 'https://<us>')`. The exact `targetOrigin` means the message is **not delivered** if the opener is anything other than our iframe, so a partner page that opens the popup itself gets nothing.
5. The iframe verifies `event.origin === 'https://<us>'` and POSTs `{code, verifier}`. The server sets `sid` with `Secure; HttpOnly; SameSite=None; Partitioned`. CHIPS support: Chrome 114, Edge 114, Firefox 141, Safari 26.2 [CITED: privacysandbox.google.com/cookies/chips]. This session is partitioned per partner site, so a user signs in once per partner.
6. The `/embed/auth` route must **not** send `Cross-Origin-Opener-Policy: same-origin`. A COOP `same-origin` popup opened from a cross-origin document lands in a new browsing context group, and "any references between the new document and its opener are severed" [CITED: MDN COOP, modified 2026-07-12]. Use `unsafe-none` on that route only.
7. Fallback: if `window.open` returns null, `opener` is null, no message arrives within N seconds, or the cookie fails to stick (known Safari 26.2 partitioned-cookie bug after multi-hop redirects [CITED: bugs.webkit.org/show_bug.cgi?id=306194]), show "Continue on <site>" and open the finder top-level.
8. Never `postMessage` tokens to the partner page, and never accept `'*'` as targetOrigin or as an origin check.

### Anti-Patterns to Avoid
- **Public read-only feed.** Clues are "visible only to signed-in users who have created a post" (02-DISCUSSION-NOTES L9). A public feed breaks that locked decision and is a free scraping endpoint.
- **Generic "approved partners" consent.** See Gap 3; EDPB requires partners to be named.
- **Timestamp cursors**, **hard deletes without tombstones**, **global (non-per-partner) IDs**.
- **`X-Frame-Options: ALLOW-FROM`**: obsolete. Use CSP `frame-ancestors`. It must be an HTTP header; it does not fall back to `default-src` [CITED: MDN frame-ancestors, modified 2026-08-27].
- **Relying on Chrome's default third-party cookies or on Firefox's popup heuristic.** MDN: Firefox heuristics "are intended to be temporary and will be removed... should not be relied upon" [CITED: MDN Storage_Access_Policy, modified 2026-06-15].

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Webhook signing | Custom HMAC header scheme | Standard Webhooks + `standardwebhooks` | Replay timestamps, key rotation through multiple space-separated signatures, and the raw-body rule are already specified. |
| SDK | Bespoke client library | OpenAPI spec → `openapi-typescript` + `openapi-fetch` | It stays in sync with the contract automatically. |
| API docs site | Custom docs pages | Scalar or Redocly rendering the same YAML | Zero drift. |
| Embedded login | Token in URL, token to parent via postMessage, or a third-party cookie | Popup, exact-origin postMessage, PKCE-style code, CHIPS cookie | Each shortcut leaks a credential to the partner page or fails in Safari and Firefox. |
| Federation | ActivityPub | Allowlisted lookup / cursor feed | It is the wrong trust model, and its deletes are advisory. |
| Data-sharing contract | Self-written terms from scratch | EU SCC Module 1 (controller-to-controller, Decision 2021/914) for non-adequate countries, plus a short DSA reviewed by counsel | Transfers need an Art 46 instrument. No 2026 revision of Module 1 was found [CITED: secondary sources; Commission Q&A]. |

## Common Pitfalls

### Pitfall 1: Bulk export through a "match" API
**What goes wrong:** A partner, or a leaked partner key, enumerates city × age × star-sign combinations and reconstructs the pool.
**Why:** Matching clues are quasi-identifiers. Sweeney found {ZIP, gender, DOB} unique for 87% of the 1990 US population; Golle's re-analysis gives 61-63% [CITED: dataprivacylab.org/projects/identifiability; crypto.stanford.edu/~pgolle/papers/census.html]. City + exact age + star sign + join year + listening time is in the same class. OWASP API6:2023 "Unrestricted Access to Sensitive Business Flows", API4 "Unrestricted Resource Consumption" and API3 "Broken Object Property Level Authorization" apply [CITED: api-security.owasp.org 2023].
**Avoid:** See Gap 4 controls.
**Warning signs:** Lookups per key with high variance in `p_twin_*` and low reciprocity; daily caps hit; many distinct cities from one partner in a short window.

### Pitfall 2: Embed works in Chrome only
Chrome still allows third-party cookies by default (no deprecation timeline; the user-choice prompt was dropped in Apr 2025; Privacy Sandbox APIs retired) [CITED: privacysandbox.google.com/blog/privacy-sandbox-next-steps]. Safari blocks all third-party cookies: "There are no exceptions to this blocking" [CITED: webkit.org/tracking-prevention]. Firefox partitions by default (Total Cookie Protection) [CITED: support.mozilla.org third-party-trackers; MDN State Partitioning]. **Test in Safari and Firefox first; mobile-first means iOS Safari.**

### Pitfall 3: COOP silently breaks the popup
A global `Cross-Origin-Opener-Policy: same-origin` (common in security headers presets) nulls `window.opener` in the auth popup. Exempt `/embed/auth`.

### Pitfall 4: Consent that is not GDPR-valid
The toggle says "share with partners" but partners are added later. EDPB 05/2020 para 65: "in a case where the consent sought is to be relied upon by multiple (joint) controllers or if the data is to be transferred to or processed by other controllers who wish to rely on the original consent, these organisations should all be named." [VERIFIED: EDPB Guidelines 05/2020 v1.1 PDF, text extracted this session]. A new partner therefore requires a new per-partner opt-in, with no preselected answer, which matches L46.

### Pitfall 5: Withdrawal is not "as easy as giving"
Art 7(3): "It shall be as easy to withdraw as to give consent." [CITED: gdpr-info.eu/art-7-gdpr]. EDPB para 114: consent given with one click must be withdrawable "via the same electronic interface". So withdrawal is the same toggle on the post editor, not an email to support.

### Pitfall 6: Season bleed
Wrapped 2027 may change or drop Audio Twin. Mixing seasons yields false matches. See Gap 6.

### Pitfall 7: Third-party (twin) data
Every post contains clues **about another person**: the twin's city, age and star sign. Partner sharing discloses a non-user's data to more recipients. Whether those clues identify the twin is context-dependent. Flag this for the privacy review [ASSUMED: risk characterization].

## Code Examples

```typescript
// Integration library = generated types + openapi-fetch
// Source: openapi-fetch README (npm view openapi-fetch readme): createClient<paths>({ baseUrl }), client.GET(...)
import createClient from "openapi-fetch";
import type { paths } from "./partner-api"; // npx openapi-typescript openapi.yaml -o partner-api.d.ts
const client = createClient<paths>({ baseUrl: "https://api.<new-name>/v1/" }); // host name: see Gap 2
// "/lookup" and the body fields are ASSUMED until the contract is written
const { data, error } = await client.POST("/lookup", { body: { consent: true /* clues */ } });
```

```typescript
// Webhook poke verification (v1 only)
// Source: standardwebhooks README: new Webhook(base64_secret); wh.verify(payload, headers)
import { Webhook } from "standardwebhooks";
const wh = new Webhook(process.env.PARTNER_WEBHOOK_SECRET!); // whsec_... ; verify the RAW body string
wh.verify(rawBody, { "webhook-id": id, "webhook-timestamp": ts, "webhook-signature": sig }); // throws on failure
```

```http
# Embed headers (per request; origins from the approved-partner table)
Content-Security-Policy: frame-ancestors https://partner-a.example https://partner-b.example
Set-Cookie: sid=...; Path=/; Secure; HttpOnly; SameSite=None; Partitioned
# /embed/auth only:
Cross-Origin-Opener-Policy: unsafe-none
```

## State of the Art (Dec 2026)

| Old assumption | Current state | Source |
|--------------|------------------|--------|
| Chrome will remove third-party cookies | Kept indefinitely; no standalone prompt; Privacy Sandbox APIs retired (secondary source dates it Oct 2025) | privacysandbox.google.com blog [CITED] |
| CHIPS is Chrome-only | Chrome/Edge 114, Firefox 141, Safari 26.2 (released 2025-12-12; opt-in "Partitioned") | privacysandbox.google.com/cookies/chips; webkit.org Safari 26.2 [CITED] |
| FedCM will be cross-browser | Still Chromium-only (Chrome 136+); Firefox paused; Safari not shipped through 27.3 | caniuse.com/wf-fedcm [VERIFIED: fetched] |
| OpenAPI 3.1 is latest | 3.2.0 (Sep 2025); 3.1 remains the safest target for tooling | learn.openapis.org [CITED] |
| DPF may fall soon | General Court upheld it 2025-09-03 (T-553/23); appeal C-703/25 P pending, no hearing found; DPF in force | secondary legal sources [CITED, MEDIUM] |
| Digital Omnibus changes GDPR definitions | Council mandate 2026-10-21 kept the Art 4(1) definition; Parliament has no position; nothing in force | iapp.org, eudigitalpolicy.eu [CITED, MEDIUM] |

## Changes vs 2026-12-03 Research

- **[CHANGED vs 2026-12-03 research]** Partner availability. Old (deep research Pass 2 #7): "partner interoperability remain[s] unverified... implement a test partner". New: 14 live finder sites exist (list below), and findmyaudiotwin.app already operates a manually approved partner lookup API. Real partners and a de-facto protocol shape exist today.
- **[CHANGED vs 2026-12-03 research]** Sync design. Old (L31): "idempotent ordered change events and durable tombstones; periodic reconciliation". New: start with federated lookup (no replicated copies, no tombstones needed). Replication becomes optional v1.
- **[CHANGED vs 2026-12-03 research]** Consent scope. Old (PROJECT L46, PART-01): a yes/no to share with "approved partners". New: EDPB para 65 requires naming the organisations, so consent is per named partner and a new partner needs a fresh opt-in.
- **[CHANGED vs 2026-12-03 research]** Embed. Old (L29): "Start sign-in on SpotifyHub in a first-party window... Prototype the complete session transfer before settling on an embed protocol." New: a concrete protocol (Pattern 3) using CHIPS, which is now in all three engines, and FedCM excluded. This refines rather than contradicts the old research.
- **New (no prior claim):** Spotify's branding guidelines prohibit "Spotify" in app names (Gap 2), and the domain `spotifyhub.com` was registered 2026-12-02T21:25:39Z via Cloudflare nameservers [VERIFIED: RDAP rdap.verisign.com]. The registrant is not shown; presumably this is the user's own registration [ASSUMED].

## Existing Audio Twin Finder Sites (potential partners)

All probed with `curl` on 2026-12-03; all returned HTTP 200 [VERIFIED: curl]. Details come from page titles, TechCrunch, and the pages themselves.

| Site | Notes | Partner-readiness |
|------|-------|-------------------|
| https://findmyaudiotwin.app/ ("Cross-Site Spotify Wrapped Finder") | **Live Partner API** at /partners (lookup, per-partner owner opt-in, 60-day eligibility, hand-approved keys, support@ contact). Also searches public Bluesky and #AudioTwin posts on mastodon.social. Uses the Elmo33 matching engine (MIT). Cross-site matching is **on by default** for new cards. | **High.** The best first test partner. Its default-on cross-site matching sits uneasily with L46's "no preselected response"; the partner-specific opt-in is separate. |
| https://audio-twin.vercel.app/ ("Audio Twin", Saba Momtselidze, code github.com/Elmo33/audio-twin, MIT) | Next.js 16 + Postgres/PostGIS on Vercel/Neon; claims more than 95k users; 60-day auto-deletion; no accounts (hashed cookie token); no documented public API | Medium. Open source, so an adapter is feasible. |
| https://wrappedaudiotwin.com/ | Code at github.com/Abuarchiv/Wrapped-audio-twin | Medium (open source) |
| https://meetmyaudiotwin.com/ | Exposes `/api/people`, `/api/search` paths in page source; undocumented | Unknown. Do not integrate undocumented APIs without agreement. |
| https://audiotwins.app/ | Page source references `/api/internal/export-dump` | Unknown. Treat as a security observation only; do not probe. |
| https://audiotwin.co/, https://dearaudiotwin.com/, https://findmyaudiotwin.com/, https://audio-twins.app/, https://audio-twin.app/, https://lost-twins.vercel.app/, https://youraudiotwin.com/en/, https://audiotwin.net/, https://wrappedtwinfinder.de/ | Screenshot or clue-based finders; no partner features seen | Unknown. Contact manually. |

Implication: the market saturated within 24 hours. A partner network's value is real (fragmented pools), but **SpotifyHub would join an existing network**, not create one.

## Gap Evaluations

### Gap 1: Launch timing (Severity: BLOCK, a decision is needed)

Effort below is for a solo developer in person-days (pd). These are estimates [ASSUMED], not measured.

**Full draft (03-DRAFT WP1-5), replication model:**
| WP | Content | pd |
|----|---------|----|
| 1 Contract | OpenAPI spec, schema with season, partner registry, key issue/rotate/revoke admin, DSA template drafting | 4-6 |
| 2 Exchange | Outbox/feed, inbound poller, idempotency/versions, tombstones, quarantine, reconciliation/resync, stale TTL, alerting | 8-12 |
| 3 Discovery + connection | Mixing, labels, links (2-3); cross-site connection-request protocol both ways (4-6) | 6-9 |
| 4 Embed + dev kit | Read-only embed + CSP (2-3); signed-in embed with popup/CHIPS/fallback and cross-browser incl. iOS (6-10); docs + examples (2-3); integration library (2-4); test partner app (2-3) | 14-23 |
| 5 Launch readiness | Security review prep + fixes (3-5); load/cost (1-2); privacy/consent/retention docs (2-3); ops runbooks (1-2) | 7-12 |
| **Total** | | **39-62 pd ≈ 8-12.5 weeks**, plus 1-3 weeks calendar for an external security review and lawyer time [ASSUMED] |

**Minimal partner v0 (recommended for launch):**
| Item | pd |
|------|----|
| Per-named-partner consent toggle, withdrawal, disclosure log (extends the Phase 1 consent field) | 1-1.5 |
| Inbound `/v1/lookup` (keys, rate limits, audit log, opaque links) | 2-3 |
| Outbound lookup to one partner (e.g. findmyaudiotwin.app) with labelled link-outs; timeout means hidden | 1.5-2 |
| Static docs page (OpenAPI + Scalar/Redocly) with curl examples; "find your twin on <site>" link-out badge (no iframe) | 0.5-1 |
| Fake-partner test double + contract tests | 1 |
| Privacy notice + short partner terms/DSA (excluding counsel time) | 1-2 |
| **Total** | **7-10.5 pd ≈ 1.5-2 weeks** |

The user's alternative v0, an authenticated read-only feed with link-out and no embed, is about 5-8 pd. It must be **authenticated per partner, not public** (anti-pattern above), and it still needs tombstones.

**Delay quantified.** Phase 1 has no estimate; it is assumed here at 25-40 pd [ASSUMED]. From a start around 2026-12-07, with December holiday capacity loss:
- Phase 1 alone: launch around mid-January to mid-February 2027.
- Phase 1 + v0: +1.5-2 weeks, so around late January to early March 2027.
- Phase 1 + full Phase 2: +8-12.5 weeks plus review lead time, so around mid-March to mid-May 2027.

Competitors were live on 2026-12-02 and 2026-12-03. The trend window being "weeks" is the user's premise [ASSUMED]; no search-volume data was fetched. **Even Phase 1 alone likely misses the peak.** This is worth stating plainly to the user.

**What can move after launch without breaking locked decisions?**
- Strictly: L27 says partner exchange **and full embeddable finder at finder launch**. Moving the embed is a change to a locked decision, which the user must approve.
- Items that move without touching L27's wording: cross-site connection requests (L48 already permits the link fallback), the hand-written integration library (beyond generated client and examples), push webhooks, the replication feed (if the lookup is accepted as the "exchange"), and the external security review of not-yet-shipped embed code.
- Items that cannot move: per-partner consent capture (it must exist before any post is shared, or retroactive consent is needed) and contact-detail exclusion.
- Option D (strategic): launch as a **client of the existing network**, i.e. findmyaudiotwin.app's lookup API, to deliver core value sooner. This depends on their approval.

### Gap 2: Name/trademark (Severity: BLOCK for partner-facing artifacts)

- Spotify Design & Branding Guidelines: "The app name should not include 'Spotify' or be similar to 'Spotify' in sound or spelling." "Don't incorporate Spotify's trademarks, in whole or in part, in the name of your company." "Don't use the Spotify brand together with any other brand or in any co-branded communications." [CITED: developer.spotify.com/documentation/design, fetched 2026-12-03]
- Spotify Developer Policy (effective 15 May 2025) VI.2: "the name should not begin with 'Spot' or be confusing in sound or spelling to Spotify"; "don't imply any endorsement, tie-in, co-branding or promotion by Spotify." [CITED: developer.spotify.com/policy]
- The Developer Terms bar applying to register confusingly similar marks (search summary) [CITED, MEDIUM].
- Spotify enforces domains: <spotify.nl> was transferred in DNL2012-0021, and there are multiple Forum cases (e.g. CheapSpotify.com) [CITED: wipo.int, adrforum.com].
- **Impact:** These guidelines bind apps on the Spotify developer platform. HUB-04 (Spotify sign-in) puts SpotifyHub there, and an extended-quota review would see a non-compliant name. Separately from platform rules, trademark law applies to the domain [ASSUMED: legal characterization, needs counsel]. In Phase 2 the name spreads to **third-party sites** (the embed is co-branded on partner pages, which is exactly "co-branded communications"), to an **API hostname** hard-coded by partners, and to an **npm package**. Each is costly to rename after partners integrate. Competitors avoid it: none of the 14 domains contains "spotify". Descriptive "for Spotify Wrapped" in body text is the accepted pattern ("suggesting to users that it is 'for Spotify' is acceptable").
- **Recommendation:** Choose a new product name before Phase 2 artifacts exist. Use a neutral API host and package scope. Keep "Unofficial. Not affiliated with Spotify" on the embed.

### Gap 3: Privacy (Severity: BLOCK)

- **New purpose plus a new legal basis record:** Partner sharing is a separate purpose from local matching. Base it on consent (L46 already requires opt-in) and store per-partner grants as `{post_id, partner_id, granted_at, notice_version, withdrawn_at}`. Art 7(1) requires the controller to "be able to demonstrate" consent [CITED: gdpr-info.eu/art-7-gdpr].
- **Name partners:** per EDPB para 65 [VERIFIED: PDF text]. The UI is a list of named partners, each toggled independently, with nothing preselected.
- **Roles:**
  - *Lookup/feed:* each partner decides how it uses results for its own users, so it is an **independent controller**. Use a controller-to-controller data-sharing agreement covering purpose limitation, no onward transfer, deletion at expiry and on tombstone, security, breach notice, and an 18+ attestation.
  - *Embed:* under Fashion ID (C-40/17), a site embedding a third-party plugin is a **joint controller for collection and transmission** with the plugin provider, even without data access [CITED: EDPB Guidelines 07/2020 paras 67-68 as cited by EDPB letter; Jones Day; Osborne Clarke]. The embed therefore needs an **Art 26 arrangement** whose "essence... shall be made available to the data subject" [CITED: gdpr-info.eu/art-26-gdpr], and partners must disclose it on their sites.
- **Recipient duties:** Art 19 requires communicating rectification and erasure "to each recipient to whom the personal data have been disclosed" and informing the data subject "about those recipients if the data subject requests it" [CITED: gdpr-info.eu/art-19-gdpr]. This needs a **disclosure log**. With lookup there are no stored copies, but disclosures still occurred.
- **Withdrawal:** Art 7(3) plus EDPB paras 113-114: same interface, one click. Withdrawal "shall not affect the lawfulness of processing... before its withdrawal". For the feed, withdrawal emits a tombstone; for lookup, the post simply stops matching.
- **Transfers:** Partners outside the EEA, or EEA partners hosted on US clouds, need an Art 46 basis. Options are the DPF, if the US partner is certified (DPF upheld by the General Court on 2025-09-03; appeal C-703/25 P pending [CITED, MEDIUM]), or SCC Module 1 (C2C, Decision 2021/914). Lookup minimizes what is transferred but does not remove the transfer.
- **Twin data:** see Pitfall 7.
- **Digital Omnibus:** not in force; do not design around it [CITED, MEDIUM].

### Gap 4: Re-identification and scraping (Severity: BLOCK)

Required controls, all from the v0:
1. No list or browse endpoint in v0. The lookup requires **both** own and twin clues (reciprocal), so enumeration costs a guess on both sides.
2. Response is a boolean candidate or ≤3 opaque links, never clue data. The linked page requires sign-in plus a post (L9).
3. Per-key rate limits plus daily caps (precedent: 15/min, 500/day), a body-size cap, and `429` with `Retry-After`.
4. Per-partner opaque IDs that rotate per lookup or per season, so results cannot be joined across partners or over time.
5. Audit log per lookup: partner, timestamp, clue hash, result count, no raw clues. Also anomaly alerts on cap hits and on low-reciprocity, high-variance query patterns.
6. Honeytoken (canary) posts, visible only to one partner, to detect leaks of a feed (v1).
7. Contract: no storage beyond the lookup, no resale, no training use, audit right, termination plus key revocation.
8. Embed: frame-ancestors allowlist. Require a popup confirmation for sensitive actions (connection requests) so a hostile approved partner cannot clickjack inside its own page.

### Gap 6: Data lifecycle and season versioning (Severity: FLAG → BLOCK for the v1 feed)

- Contract fields: `season` (e.g. `"wrapped-2026"`), `schema_version`, `expires_at` on every record. Lookups match **only within the same season**.
- Clue schema is per season. New Wrapped fields bump `schema_version` within `/v1`. Breaking changes go to `/v2`. Audio Twin may not recur, so the API must tolerate a season with no successor.
- Expiry: both open-source competitors delete at **60 days** [VERIFIED: README / partner page fetched]. Spotify publishes no Wrapped availability end date (search found none) [CITED: search, no result]. Decision: 60 days from creation, or a fixed season close date. At expiry, the feed emits a tombstone and lookups exclude the record.
- Phase 1 L8 retention (30 days of abuse metadata) must state how partner disclosures are logged and when that log is purged.

## Gaps vs 03-DRAFT.md

| # | Gap | Severity |
|---|-----|----------|
| 1 | The draft makes the full WP1-5 a launch gate (39-62 pd) and gives no minimal-launch option or quantified delay. | BLOCK |
| 2 | No product rename. The partner-facing API host, package and embed all carry "Spotify", contrary to Spotify's branding guidelines. | BLOCK |
| 3 | Consent is "approved partners" generically. EDPB para 65 requires named partners, with re-consent for each new partner. | BLOCK |
| 4 | No controller analysis: independent controller (feed/lookup) vs joint controller (embed, Fashion ID); no Art 26 arrangement; no transfer instrument (DPF/SCC Module 1). | BLOCK |
| 5 | The exchange API is not threat-modelled as a bulk-export channel: no caps, enumeration controls, opaque per-partner IDs or honeytokens. | BLOCK |
| 6 | Replication is assumed; the lookup alternative, which removes WP2 tombstone and reconciliation work for v0, is not considered. | FLAG |
| 7 | No `season` / `schema_version` / `expires_at` in the contract; no expiry policy. | FLAG |
| 8 | No disclosure log for Art 19 recipient queries. | FLAG |
| 9 | Embed specifics missing: COOP exemption on the auth popup, CHIPS session, PKCE-bound code, exact `targetOrigin`, a per-request `frame-ancestors` header, iOS Safari testing, the Safari 26.2 partitioned-cookie redirect bug. | FLAG |
| 10 | No moderation across the boundary: partner reports and SpotifyHub takedowns must propagate (a takedown tombstone reason, or lookup exclusion). | FLAG |
| 11 | No partner-side adult (18+) obligation, which L7 requires for all participants. | FLAG |
| 12 | A hand-written "integration library" is over-scoped; a generated client suffices. | FLAG |
| 13 | Cross-site connection requests have no protocol. Defer them; the link fallback satisfies PART-03. | FLAG |
| 14 | The "external security review" has no lead time or budget, and it is a calendar dependency for launch. | FLAG |
| 15 | No stale TTL value; L47 "hide stale" is undefined (moot with lookup). | FLAG |
| 16 | The draft ignores that real partners and a de-facto lookup shape exist (findmyaudiotwin.app). Align the field names where sensible. | FLAG |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | All person-day estimates (Phase 2 full 39-62, v0 7-10.5, Phase 1 25-40) | Gap 1 | Launch date is off by weeks |
| A2 | The Wrapped trend window is "weeks" | Gap 1 | Urgency is over- or understated |
| A3 | `spotifyhub.com` was registered by the user | Changes | Domain ownership or availability issue |
| A4 | The trademark law characterization beyond Spotify's own guidelines | Gap 2 | Legal exposure; needs counsel |
| A5 | Partner = independent controller for lookup/feed; embed = joint controller | Gap 3 | Wrong contract type; needs counsel |
| A6 | Twin clues may be personal data of a third party | Pitfall 7 | Lawful-basis gap |
| A7 | An external security review takes 1-3 weeks of calendar time | Gap 1 | Launch slip |
| A8 | CHIPS cookies set in a Safari iframe after popup sign-in persist reliably on iOS | Pattern 3 | Embed sign-in fails on iOS; the fallback must carry it |
| A9 | The lookup path and body field names in the code example | Code Examples | Contract rewrite |

## Open Questions

1. **Amend L27?** Options: (a) keep it and launch around Mar-May 2027; (b) v0 at launch, embed later; (c) Phase 1 only; (d) join the existing network first. Recommendation: (b), or (d) plus (b).
2. **Is lookup an acceptable meaning of "exchange posts in both directions" (L47)?** Recommendation: yes for v0. Add the feed only when a partner needs browseable cards.
3. **New product name?** Needed before any partner-facing artifact.
4. **Post expiry:** 60 days, or a season close date?
5. **Partner SLAs (feed v1):** the tombstone-apply SLA and the stale TTL.
6. **Counsel:** DSA/Art 26 templates, transfer instrument, twin-data basis, launch jurisdictions.

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | All tooling | ✓ | 26.13.1 | — |
| npm | Packages | ✓ | 11.20.0 | — |
| Docker | Local Postgres / fake partner | ✓ | 29.1.3 | — |
| Playwright browsers | Embed E2E | Partial (CLI 1.65.2 via npx; browsers not installed) | 1.65.2 | `npx playwright install chromium firefox webkit` |
| Real Safari / iOS device | Embed validation | ✗ (Linux host) | — | Manual test on a device or a cloud device farm. **No automated substitute.** |
| PostgreSQL | Data | ✗ not probed as a service (Phase 1 stack undecided) | — | Docker image |
| Application code | Everything | ✗ none exists | — | Phase 1 first |

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest 5.1.2 (unit and contract) + Playwright 1.65.2 (E2E, multi-engine) [VERIFIED: npm registry] |
| Config file | none (Wave 0) |
| Quick run command | `npx vitest run src/partners` |
| Full suite command | `npx vitest run && npx playwright test --project=chromium --project=firefox --project=webkit` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| PART-01 | No preselected consent; per-named-partner grant; withdrawal in the same UI; withdrawn post never returned to that partner | unit + E2E | `npx vitest run src/partners/consent` | ❌ Wave 0 |
| PART-01 | Contact fields are absent from every partner response (schema `additionalProperties:false` + snapshot) | contract | `npx vitest run src/partners/contract` | ❌ Wave 0 |
| PART-02 | Lookup: 401 without a key, 429 over the cap, revoked key rejected, expired / other-season / hidden posts excluded | integration | `npx vitest run src/partners/lookup` | ❌ Wave 0 |
| PART-02 | (v1 feed) out-of-order or duplicate events are idempotent; tombstone after withdraw/delete/expire/takedown; stale cursor gets 410 and resync | contract | `npx vitest run src/partners/feed` | ❌ Wave 0 |
| PART-02 | Partner timeout or 5xx means the partner section is hidden, not stale data | integration (fake partner) | `npx vitest run src/partners/lookup/outbound` | ❌ Wave 0 |
| PART-03 | Results are labelled by source and link to the original; the link requires sign-in plus a post | E2E | `npx playwright test partners-results` | ❌ Wave 0 |
| PART-04 | Spec lints; generated client compiles; docs build | CI | `npx @redocly/cli lint openapi.yaml && npx openapi-typescript openapi.yaml -o /tmp/t.d.ts && npx tsc --noEmit` | ❌ Wave 0 |
| PART-04 | Embed: unapproved origin blocked by frame-ancestors; popup handoff works; `'*'` messages ignored; code is single-use and expires; COOP exemption present; popup-blocked fallback | E2E (3 engines, third-party cookies blocked) | `npx playwright test embed` | ❌ Wave 0 |
| PART-04 | iOS Safari + macOS Safari sign-in in the embed | **manual-only** (no Linux Safari) | checklist | ❌ |
| QUAL-02 | Scraping: a burst of enumerated twin clues hits caps and alerts; honeytoken leak detection (v1) | integration | `npx vitest run src/partners/abuse` | ❌ Wave 0 |

### Sampling Rate
- **Per task commit:** `npx vitest run src/partners`
- **Per wave merge:** full suite (three Playwright engines)
- **Phase gate:** full suite green, plus the manual Safari/iOS checklist, before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `vitest.config.ts`, `playwright.config.ts` (projects: chromium, firefox, webkit; two origins: partner fixture page and SpotifyHub)
- [ ] `tests/fixtures/fake-partner/`: a minimal second HTTP server implementing the same OpenAPI contract (doubles as the "test partner" in ROADMAP)
- [ ] Two local hostnames for genuine cross-site testing (e.g. `partner.localhost` vs `app.localhost`). Same-site hosts will not reproduce third-party cookie blocking.
- [ ] Framework install: `npm i -D vitest @playwright/test && npx playwright install`

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes | Partner bearer keys (hashed at rest, rotatable); embed user auth only in a first-party popup |
| V3 Session Management | yes | CHIPS `Partitioned; Secure; HttpOnly; SameSite=None` session; short code TTL; single use |
| V4 Access Control | yes | Per-partner consent filter server-side; post-gate on linked pages; frame-ancestors allowlist |
| V5 Input Validation | yes | Schema validation of all partner input (OpenAPI/zod); quarantine invalid records; body-size cap |
| V6 Cryptography | yes | `jose` / `standardwebhooks`; HMAC opaque IDs; never hand-roll |
| V13 API | yes | OWASP API Top 10 2023: API3, API4, API6 |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Bulk enumeration via lookup/feed | Information disclosure | Reciprocal-clue requirement, caps, opaque IDs, audit + alerts, honeytokens |
| Partner page steals the embed session | Elevation / Info disclosure | Exact `targetOrigin`; PKCE-bound single-use code; HttpOnly partitioned cookie |
| Clickjacking inside an approved partner | Tampering | Popup confirmation for connection requests; frame-ancestors allowlist |
| Webhook replay or forgery (v1) | Spoofing | Standard Webhooks timestamp + id idempotency + signature |
| Leaked partner key | Spoofing | Per-partner keys, revocation, IP/anomaly alerts, daily caps |
| Partner fails to delete | Repudiation | Contract + tombstone acknowledgement log; prefer lookup (no copies) |

## Sources

### Primary (HIGH)
- EDPB Guidelines 05/2020 on consent v1.1 (PDF, paras 65, 113-114): https://www.edpb.europa.eu/our-work-tools/our-documents/guidelines/guidelines-052020-consent-under-regulation-2016679_en
- GDPR Arts 7, 17(2), 19, 26: https://gdpr-info.eu/
- caniuse FedCM (StatCounter Oct 2026): https://caniuse.com/wf-fedcm
- MDN Storage Access API (2026-09-04), Storage Access Policy (2026-06-15), frame-ancestors (2026-08-27), COOP (2026-07-12)
- findmyaudiotwin.app Partner API: https://findmyaudiotwin.app/partners
- Spotify Developer Policy (effective 2025-05-15): https://developer.spotify.com/policy ; Design & Branding: https://developer.spotify.com/documentation/design
- Spotify Audio Twin announcement: https://newsroom.spotify.com/2026-12-02/wrapped-audio-twin/
- Standard Webhooks spec: https://github.com/standard-webhooks/standard-webhooks/blob/main/spec/standard-webhooks.md
- OWASP API Security Top 10 2023: https://api-security.owasp.org/editions/2023/en/0x11-t10
- npm registry + GSD legitimacy seam (versions, downloads, postinstall); RDAP for spotifyhub.com; curl probes of 14 finder sites

### Secondary (MEDIUM)
- TechCrunch 2026-12-02: https://techcrunch.com/2026/12/02/someone-made-a-website-to-help-you-find-your-spotify-wrapped-audio-twin/
- CHIPS support table (page dated 2023-12-15 but lists Firefox 141 / Safari 26.2): https://privacysandbox.google.com/cookies/chips ; WebKit Safari 26.2 features; WebKit bug 306194
- Chrome third-party cookie decision: https://privacysandbox.google.com/blog/privacy-sandbox-next-steps
- WebKit Tracking Prevention: https://webkit.org/tracking-prevention/
- Elmo33/audio-twin README: https://github.com/Elmo33/audio-twin
- Fashion ID / EDPB 07/2020 commentary (Jones Day, Osborne Clarke, EDPB letter)
- DPF/Latombe status (EDPL, Digital Policy Alert); Digital Omnibus status (IAPP, eudigitalpolicy.eu)
- OpenAPI 3.2 (learn.openapis.org, Swagger blog); Sweeney / Golle re-identification

### Tertiary (LOW)
- ActivityPub delete semantics via W3C wiki primers and SocialHub (not normative REC text)
- SCC Module 1 having no 2026 revision (absence in secondary sources; not verified on the Commission site)

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH. Registry-verified, mainstream packages.
- Architecture (lookup / feed / embed): MEDIUM. The patterns are standard, but the CHIPS-on-iOS behaviour needs a spike (A8).
- GDPR: MEDIUM. Primary text is verified; role characterization needs counsel.
- Effort and timing: LOW, assumed.

**Research date:** 2026-12-03
**Valid until:** 2026-12-17 for the competitor landscape (fast-moving); about 2027-01-03 for browser and GDPR items.
