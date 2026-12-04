# Phase 1: Toolify Landing and Waitlist - Discussion Log

> **Audit trail only.** Do not use as input to planning, research, or execution agents.
> Decisions are captured in CONTEXT.md — this log preserves the alternatives considered.

**Date:** 2026-12-03
**Phase:** 01-toolify-landing-and-waitlist
**Areas discussed:** Scope, Opt-in (asked twice), Storage, Launch, Unsubscribe, Roadmap, Legal, Name

---

## Area selection

| Option | Description | Selected |
|--------|-------------|----------|
| Signup form shape | One email field with two unticked checkboxes (finder launch / new tools), or two forms? | |
| Storage + confirm flow | D1 or KV; signed confirm link vs pending row with TTL | ✓ |
| Email sender | Resend vs alternatives; sender address on toolify.services | |
| Legal pages + name | Who drafts privacy/terms, controller placeholder, does "Toolify" still fit | ✓ |

**User's choice:** Storage + confirm flow, Legal pages + name, plus free text.
**Notes:** "the email will just be one thing saying to signup for notifactions on developed spotify tools, for email sender, we won't have one, we will just collect in a database for now"

---

## Scope

| Option | Description | Selected |
|--------|-------------|----------|
| One list, all launches (Recommended) | Single unticked checkbox for all new Toolify tools, starting with the finder | ✓ |
| Tools only, no finder | Page teases the finder; signup only for paid tools | |

**User's choice:** "one list, all launches, but we gonna release audio twin with the site"
**Notes:** Led to the Launch question below.

---

## Opt-in (first ask)

| Option | Description | Selected |
|--------|-------------|----------|
| Confirm at first send (Recommended) | Store with consent proof; first email ever sent is a confirm mail; non-confirmers deleted | |
| Single opt-in, keep it | Checkbox + Turnstile is enough; weaker EU/DE consent proof | ✓ |
| Add a sender after all | True double opt-in now via Resend free tier | |

**User's choice:** Single opt-in, keep it

---

## Storage

| Option | Description | Selected |
|--------|-------------|----------|
| D1 (Recommended) | One table; easy count, unique-email dedupe, Phase 2 likely uses D1 | ✓ |
| KV | Key = email; counting means listing keys; eventual consistency | |

**User's choice:** D1

---

## Launch

| Option | Description | Selected |
|--------|-------------|----------|
| Teaser first, finder soon | Page live first saying "finder coming soon"; finder follows | |
| One launch: site + finder | No standalone teaser deploy; landing and signup ship with the finder | ✓ |
| Build now, deploy together | Build Phase 1 now, hold deploy until the finder is ready | |

**User's choice:** One launch: site + finder
**Notes:** Refined by the Roadmap question (keep Phase 1, hold deploy).

---

## Unsubscribe

| Option | Description | Selected |
|--------|-------------|----------|
| Contact address (Recommended) | Removal via contact email in the privacy notice; zero code | |
| Self-serve removal form | Enter email to delete it (Turnstile); anyone could remove anyone's address | ✓ |

**User's choice:** Self-serve removal form

---

## Roadmap

| Option | Description | Selected |
|--------|-------------|----------|
| Keep Phase 1, hold deploy (Recommended) | Build and verify now; deploys with Phase 2 | ✓ |
| Fold into Phase 2 | Delete Phase 1, move scope into Phase 2, renumber | |

**User's choice:** Keep Phase 1, hold deploy

---

## Opt-in (second ask)

| Option | Description | Selected |
|--------|-------------|----------|
| Keep single opt-in | Single opt-in in D1, no email until a real launch mail | |
| Double opt-in via finder sender | Reuse the finder's OTP sender for a confirm link | |

**User's choice:** "no OTP" (free text)
**Notes:** Read as: no finder email OTP, so no sender to reuse; single opt-in stands. Finder sign-in method deferred to Phase 2 discussion.

---

## Legal

| Option | Description | Selected |
|--------|-------------|----------|
| Claude drafts, placeholder (Recommended) | Plain-language pages, `{CONTROLLER}` config value, "needs counsel review" markers | ✓ |
| Generator service | Termly/iubenda-style generated policies | |
| I'll supply the text | Page shells only | |

**User's choice:** Claude drafts, placeholder

---

## Name

| Option | Description | Selected |
|--------|-------------|----------|
| Keep Toolify | Umbrella brand; finder is a product on it | ✓ |
| Revisit the name | Reopen naming before the build | |

**User's choice:** Keep Toolify

---

## Claude's Discretion

- Page structure and copy (UI phase + Impeccable).
- Server-side validation, Turnstile siteverify, rate limiting, error states, consent_version format.

## Deferred Ideas

- Finder sign-in without email OTP — `/gsd-discuss-phase 2`.
- Unsubscribe links / re-permission mail — with the first real launch email.
- Counsel review of single opt-in for EU/DE — with the legal entity decision.
