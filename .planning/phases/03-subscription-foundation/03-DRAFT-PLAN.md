# Phase 3: Subscription Foundation — draft implementation plan

**Status:** Research-backed draft; do not launch billing until at least one paid tool has cleared its gates and is ready. Canonical references: `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, `.planning/research/2026-12-03-DEEP-RESEARCH.md`.

## Work packages

1. **Business and compliance:** confirm Creem account eligibility, merchant terms, tax/payout coverage, refund process and supported jurisdictions. Research comparable offerings and estimate margins using current provider fees, traffic, support, refunds and hosting; choose monthly price with the user. Decide grace periods and treatment of refunds/disputes before implementation.
2. **Checkout and entitlement:** create a single monthly product and server-created checkout tied to an authenticated account using an opaque reference. Store provider customer/subscription IDs, period, state and a server-side entitlement. Enforce authorization independently at every paid tool API; a browser success redirect alone must never grant access. Provide customer portal access and cancellation instructions.
3. **Webhook and reconciliation:** verify `creem-signature` over the raw body using the current provider spec and constant-time comparison; reject malformed or invalid signatures. Store event IDs before processing, process idempotently, and reconcile authoritative subscription state to handle duplicates, reordering, missed events and retries. Keep provider secrets server-side and monitor failures. Define cancellation-at-period-end, expiry, payment failure, refund and dispute outcomes according to confirmed product policy.
4. **Operations:** use test and production credentials separately, alert on unprocessed events and entitlement drift, document manual reconciliation/support with audit trail, and provide a billing privacy/retention policy.

## Acceptance and checks

- Test sandbox checkout, paid activation, renewal, cancellation, expiry, failed payment, refund and dispute against approved entitlement rules.
- Invalid signatures and forged success redirects grant nothing; duplicate or reordered events and missed deliveries converge on provider state without duplicate side effects.
- Non-subscribers cannot access paid APIs directly; portal works; a support operator can diagnose and reconcile an account without exposing secrets.

**Requirement coverage:** HUB-03 and applicable QUAL-02. Release depends on an approved Phase 4 tool.
