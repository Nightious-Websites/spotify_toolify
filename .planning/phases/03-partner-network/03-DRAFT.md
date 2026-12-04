# Phase 3: Partner Network — draft implementation plan

**Status:** Revised 2026-12-03 after the plan review (`.planning/research/2026-12-03-PLAN-REVIEW.md`). Not approved for execution. This phase follows the Phase 2 finder launch and no longer gates it (user decision, 2026-12-03). Canonical references: `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, `02-DRAFT.md`, and `.planning/research/pre-workers/03-RESEARCH.md` (written before the rename, so it still says "SpotifyHub" and "finder launch").

## Scope decision and estimates (solo developer; estimates from `.planning/research/pre-workers/03-RESEARCH.md` Gap 1)

| Release | Scope | Effort |
|---|---|---|
| v0 (first, right after the 1A finder launch) | Per-named-partner consent and withdrawal; disclosure log; inbound and outbound federated **lookup** with labelled link-outs; static OpenAPI docs; fake-partner test double; privacy notice and partner terms/DSA | 7–10.5 pd |
| v1 (later) | Pull cursor feed with tombstones (only if lookup proves insufficient); full embeddable finder with hosted sign-in; cross-site connection requests; generated client; external security review | ~30–50 pd + 1–3 weeks calendar for review and counsel |

**Needs user confirmation:** "exchange posts in both directions" (PROJECT.md) is met in v0 by a two-way lookup. Nothing is copied, so edits, deletions, withdrawals and expiry apply on the next query, and partner outages hide those results by construction. A replicated feed becomes v1 only if lookup is not enough.

## Prerequisites (from Phase 2, the finder; each has an owner and a done check in the executable plan)

- Per-named-partner consent model, opaque post IDs, a deletion and moderation-takedown hook, `season`/`schema_version`/`expires_at` on posts, the retention schedule, and the chosen stack.
- Counsel-reviewed controller-to-controller data-sharing agreement (DSA). A partner gets production keys only after signing it.
- A named external reviewer, with a budget and a booking date, before v1 ships the embed.
- The product name, Toolify. Every partner-facing artifact uses it.

## Work packages

1. **Partner contract and approval (v0).**
   - Partners are approved manually through an admin flow that issues, rotates and revokes keys, with an audit trail. There is no self-service signup.
   - The OpenAPI contract is versioned (`/v1`, breaking changes go to `/v2`). Records carry `season`, `schema_version` and `expires_at` (post creation + 60 days). Matching happens only within a season, and the API tolerates a season with no successor.
   - The DSA must cover:
     - purpose limitation and no onward transfer
     - deletion at expiry and on withdrawal
     - breach notice
     - 18+ attestation for all participants
     - incident contact
     - transfer basis for each partner (DPF certification or SCC Module 1)
   - Freshness and deletion targets: hidden locally within 0 s; partner tombstone applied within ≤24 h (v1 feed); a partner not refreshed for 24 h is hidden; lookup timeout ≤2 s; operator alert within 15 min.
   - Align field names with findmyaudiotwin.app's existing `/partners` lookup where that makes sense. It is the most likely first real partner. It is 16+, so the DSA's 18+ attestation applies.

2. **Consent and disclosure (v0; PART-01, LEGAL-01).**
   - In the post editor, each named partner gets its own yes/no choice with no preselected answer. The grant is stored as `{post_id, partner_id, granted_at, notice_version, withdrawn_at}`. Withdrawing uses the same one-click toggle.
   - A new partner requires a fresh opt-in. A grant is never retroactive.
   - A disclosure log records (post, partner, time) for Art 19 recipient notices and rights requests, and is purged per the retention schedule.
   - The privacy notice names each partner. The plan records the lawful basis for disclosing twin clues, which are about a person who is not a user.

3. **Lookup exchange (v0; PART-02, PART-03, ABUSE-01).**
   - **Inbound `/v1/lookup`:**
     - There is no list or browse endpoint. A lookup must carry both own and twin clues.
     - A response is a candidate boolean or at most 3 opaque links. It never contains clue data or contacts.
     - Opaque IDs are per partner (`HMAC(partner_secret, post_id)`) and rotate each season.
     - Limits: 15 lookups/min and 500/day per key, a 4 KB body cap, and 429 with `Retry-After`.
     - The audit log stores clue hashes only.
     - Alerts fire on cap hits and on low-reciprocity query patterns.
   - **Outbound:** query approved partners with a 2 s timeout. Show their results as labelled link-outs to the original post. A timeout hides that partner's results.
   - **Moderation across the boundary:** a takedown removes the post from lookups at once. Partner reports arrive through an inbound path, and blocks are honoured for cross-site results.
   - Connection requests use the link-out fallback in v0. Cross-site requests come in v1, only for partners that implement the protocol.

4. **Developer kit (v0 docs; v1 embed).**
   - **v0:** a static OpenAPI page with curl examples, a "find your twin on Toolify" link-out badge (no iframe), and a fake-partner test double with contract tests.
   - **v1:** a client generated from OpenAPI (`openapi-typescript` + `openapi-fetch`) instead of a hand-written library. The full embed uses this sign-in flow:
     1. Hosted sign-in opens in a first-party popup.
     2. The popup returns a PKCE-bound single-use code (60 s) via `postMessage` with an exact `targetOrigin`.
     3. The iframe keeps a CHIPS `Partitioned` session cookie.
     4. Each request sends `frame-ancestors` for approved origins only.
     5. The `/embed/auth` route alone uses COOP `unsafe-none`.
     6. If any step fails, the finder opens in a top-level tab instead.
   - Embed controller roles: an embed likely makes the partner a joint controller (Fashion ID, Art 26). The arrangement must be reviewed by counsel, and partners must publish its essence. Embed UI says "Unofficial. Not affiliated with Spotify."

5. **Readiness (v0 internal; v1 external).** v0 runs internal threat-model, consent and retention reviews plus contract tests. v1 adds an external security and privacy review, load and cost tests, moderation rehearsal and runbooks.

## Acceptance and checks (measurable)

- No post is disclosed to partner X without an active grant for X. After withdrawal, the next lookup from X does not return the post. The disclosure log answers "who received post P".
- Lookup responses contain no clue values or contacts. A scripted enumeration with one key stops at 15/min and 500/day and raises an alert. A lookup that lacks both clue sets gets 400.
- A partner outage or a timeout over 2 s hides that partner's results. The operator gets an alert within 15 min.
- An expired post (older than 60 days) or a post from another season never matches.
- A test partner integrates using only the published docs. The link-out fallback works.
- v1: the embed and its fallback work in current Chrome, Firefox and Safari, including on a real iOS Safari device, with third-party cookies blocked. Tests cover malicious origins, code replay, popup failure and the Safari 26.2 partitioned-cookie bug. Feed tombstones are applied within ≤24 h in contract tests.
- A grep of the API host, OpenAPI `servers`, package scope, cookies and embed bundle finds no "spotify".

**Requirement coverage:** PART-01–04, ABUSE-01 (partner surface), LEGAL-01 (partner disclosures), applicable QUAL-02. PART-02 to PART-04 are delivered as v0 then v1, per the amended requirement text.
