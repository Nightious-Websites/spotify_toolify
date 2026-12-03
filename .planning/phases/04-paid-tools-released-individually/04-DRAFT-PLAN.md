# Phase 4: Paid Tools, Released Individually — draft implementation plan

**Status:** Research-backed draft; each capability is independently gated. Canonical references: `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, `.planning/research/2026-12-03-DEEP-RESEARCH.md`.

## Work packages

1. **Feasibility and clearance for each tool:** pin exact upstream revision; inventory direct/transitive licenses, notices, redistribution and deployment obligations; review Spotify access, scopes, policies, data use, trademarks and content rights. Record a specific go/no-go decision and responsible reviewer. Spotify's restrictions on derived listening metrics make tracking/statistics particularly uncertain; examine whether user-provided exports are treated differently rather than assuming an exception. Do not advertise a blocked tool as available.
2. **Choose first viable tool:** compare export, deduplication, imported history and tracking against approval, operational cost, demand, privacy and dependencies. Discuss selection and pricing with the user. If none is viable, keep subscription checkout disabled and research permitted alternatives.
3. **Implement each approved tool as a vertical slice:** use the shared account, entitlement checks, accessible hub navigation, observability and deletion controls. For imports, validate file types and sizes, isolate processing, prohibit logging user files, show import errors, prevent duplicates, and delete temporary data on an approved schedule. For playlist changes, show a preview and explicit confirmation, request least-privilege scopes, handle partial failures and provide a recovery path. Do not assume upstream application architectures can be embedded unchanged.
4. **Spotify integration:** add OAuth only when the approved access and use case allow it; use authorization code with PKCE where applicable, minimal scopes, encrypted tokens and revocation. Handle rate limiting, quota exhaustion and revoked access distinctly, without workarounds for access restrictions. Existing email accounts must continue functioning.
5. **Downloader:** keep unavailable until independent legal, platform, and source-content rights clearance establishes a specific compliant offering. MIT software licensing alone is insufficient; a permitted metadata-only alternative may be proposed for separate product approval.

## Acceptance and checks

- For each released tool, retain a pinned-source license and policy decision, test the complete user journey, entitlement enforcement, isolation, deletion, accessibility and failure recovery.
- Test import limits and malformed files, account isolation, duplicate handling, API throttling and revoked tokens where applicable.
- Validate billing integration only alongside an actually released tool; unavailable tools are clearly unavailable and do not collect payment under false expectations.

**Requirement coverage:** HUB-01–02, HUB-04 and applicable QUAL-02; HUB-03 is implemented in Phase 3.
