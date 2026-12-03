# Phase 2: Partner Network and Finder Launch — draft implementation plan

**Status:** Research-backed draft; not approved for execution. Requires Phase 1 contracts and decisions on consent, retention and freshness. Canonical references: `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, `.planning/research/2026-12-03-DEEP-RESEARCH.md` and Phase 1 draft.

## Work packages

1. **Partner contract:** define versioned schemas and documented semantics for approved partner IDs, scoped rotatable credentials, allowed origins, consent, permitted fields, post versions and stable opaque IDs. Record a deliberate no/yes choice; never expose saved contacts. Specify authentication, rate limits, revocation, deletion, incident contact, acknowledgements, data use and deletion obligations in a partner agreement. Decide freshness and deletion SLOs with the operator.
2. **Exchange and reconciliation:** implement authenticated inbound/outbound change feeds for create, update, withdrawal and deletion. Persist outbox/inbox, idempotency keys, monotonically ordered per-record versions, retry/backoff, durable tombstones and cursor-based resync. Validate schema, reject replay/stale updates and quarantine malformed records. Immediately hide withdrawn local content, hide expired remote records during outages, and alert on failed propagation. Run periodic reconciliation and full resync after outages or cursor expiry.
3. **Discovery and connection:** normalize and label partner results; include original source links. Document capability negotiation and implement cross-site requests only for partners supporting the protocol, otherwise link to the source. Ensure block, privacy and abuse controls apply across boundaries; do not disclose private contact information through exchange.
4. **Embed and developer kit:** prototype first-party hosted sign-in, exact-origin messaging and a safe fallback to the main site when popups or cross-site storage are blocked. Bind any one-time handoff to a nonce, intended origin, short expiry and single use; never expose reusable credentials to partner pages. Restrict embedding to approved origins. Provide versioned OpenAPI documentation, examples, integration library, test credentials and a full accessible embed.
5. **Launch readiness:** implement a test partner and exercise both directions; perform external security/privacy review, moderation rehearsal, load and cost tests, backups/restore, alert routing, consent and retention review, and operational handover. A real external partner is not required; Phase 1 and this phase must both pass before public finder launch.

## Acceptance and checks

- Contract tests cover authorization, consent, duplicate/out-of-order events, retry, tombstones, revoked credentials and reconciliation; payloads exclude private contacts.
- End-to-end tests prove edits, deletions and withdrawal propagate, stale records disappear, and failures surface to operators. Document unavoidable dependence on partner compliance.
- Test embed and first-party fallback in current Chrome, Safari and Firefox with third-party cookies blocked; test malicious origins, replay and popup failure.
- A test partner integrates using only supplied documentation; requests work when supported and source-link fallback works otherwise.

**Requirement coverage:** PART-01–04 and applicable QUAL-02.
