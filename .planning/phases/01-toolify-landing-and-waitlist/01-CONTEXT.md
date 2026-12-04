# Phase 1: Toolify Landing and Waitlist - Context

**Gathered:** 2026-12-03
**Status:** Ready for planning

<domain>
## Phase Boundary

Build the Toolify landing page (Astro on Cloudflare Workers) explaining the Audio Twin finder, with a single optional email signup for future Toolify launches, a self-serve removal form, Turnstile, the privacy notice and terms for the signup, and the non-affiliation footer. Built and verified now, **deployed together with the Phase 2 finder** (no standalone teaser deploy). No Audio Twin clue data, no email sending, no accounts.

</domain>

<decisions>
## Implementation Decisions

### Signup and consent
- **D-01:** One email field with one optional, unticked checkbox covering all future Toolify launches (new tools; the finder ships with the site, so no separate finder waitlist). Wording descriptive only, e.g. "Email me when Toolify launches new tools." Supersedes the two-purpose form in HOME-01/01-NOTES.
- **D-02:** Single opt-in. No confirmation email; an address is stored once the box is ticked and Turnstile passes server-side. Supersedes "double opt-in / only confirmed emails stored". Record consent proof per row: timestamp and consent-text version. — **Reversibility:** costly — addresses collected without confirmation can't become "confirmed" later; they'd need a re-permission mail at first send.
- **D-03:** No email sender in Phase 1. Nothing is ever emailed from this phase.

### Storage
- **D-04:** Cloudflare D1, one table: email (unique, normalised lowercase/trim), consent_at, consent_version. Duplicate signups are a no-op. The row count is the Phase 4 demand signal. — **Reversibility:** reversible.

### Removal
- **D-05:** Self-serve removal form (email + Turnstile) that hard-deletes the row. Same response whether or not the address existed (no list enumeration). User accepted that anyone can remove any address.

### Launch
- **D-06:** Phase 1 stays its own build phase; deploy is held and goes live with the Phase 2 finder launch. Launch-time copy presents the finder as live (UI phase decides the exact copy). Deploy blockers unchanged: TOOLIFY trademark search, toolify.services ownership, legal entity.

### Legal pages
- **D-07:** Claude drafts a plain-language privacy notice and terms scoped to exactly what Phase 1 collects (email, consent record, Turnstile, Cloudflare hosting). Lawful basis Art 6(1)(a). Controller comes from a single config value (`{CONTROLLER}` placeholder until the entity is decided). Mark sections "needs counsel review". Pages live before the first address is collected.

### Name
- **D-08:** Keep Toolify / `toolify.services`; the finder is a product on it. Brand strings (name, domain, OG/meta) live in one config module.

### Claude's Discretion
- Page structure and copy (handed to `/gsd-ui-phase 1` + Impeccable; Refero for layout only, `references/` for look).
- Server-side validation, Turnstile siteverify, rate limiting, error states, consent_version format.

</decisions>

<canonical_refs>
## Canonical References

- `.planning/ROADMAP.md` §Phase 1 — goal/success (amended for D-01..D-06)
- `.planning/REQUIREMENTS.md` — HOME-01 (amended), BRAND-01, LEGAL-01 (signup scope)
- `.planning/phases/01-toolify-landing-and-waitlist/01-NOTES.md` — carried brand decisions, deploy blockers
- `PRODUCT.md` — brand commitments, accessibility (WCAG 2.2 AA, mobile-first), stack
- `.planning/research/2026-12-03-PLAN-REVIEW.md` R2 — why no "Spotify"/"Spot" in any identifier
- `.planning/phases/02-free-audio-twin-finder/02-RESEARCH.md` §brand config, §privacy policy — single brand-config module; privacy-notice contents (historical: says Next.js/Supabase, Workers now decided)
- `.mwgrc` — modern-web-guidance baseline `newly`

</canonical_refs>

<code_context>
## Existing Code Insights

No application code exists yet (repo holds planning docs, agent/skill config, `references/`). Phase 1 scaffolds the Astro + Workers project that Phase 2 builds into, so the D1 binding, Turnstile verification and brand config should be reusable by Phase 2.

</code_context>

<specifics>
## Specific Ideas

- User: "the email will just be one thing saying to sign up for notifications on developed tools… we won't have [a sender], we will just collect in a database for now."
- User: "we're going to release Audio Twin with the site."

</specifics>

<deferred>
## Deferred Ideas

- Finder sign-in without email OTP (user: "no OTP") — contradicts FIND-01; decide in `/gsd-discuss-phase 2`.
- Unsubscribe links and any re-permission mail — with the first real launch email (whenever a sender exists).
- Counsel review of single opt-in for EU/DE recipients — with the legal entity decision.

</deferred>

---

*Phase: 01-toolify-landing-and-waitlist*
*Context gathered: 2026-12-03*
