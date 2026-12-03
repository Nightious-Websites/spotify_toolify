# Phase 1: Free Audio Twin Finder — draft implementation plan

**Status:** Research-backed draft; not approved for execution. Resolve the decisions below and complete GSD phase discussion, UI design contract, plan checking and security review before converting to executable plans. Canonical references: `.planning/PROJECT.md`, `.planning/REQUIREMENTS.md`, `.planning/ROADMAP.md`, `.planning/research/2026-12-03-DEEP-RESEARCH.md`.

## Decisions before execution

Confirm stack and deployment after a hosting/auth/job spike; launch jurisdictions; precise clue definitions and location normalization; match weights; moderation staffing; and backup/partner deletion schedules. User decisions, including the three-post preview, required countries, strong-alert criteria, privacy and safety rules, are recorded in `01-DISCUSSION-NOTES.md`. Transparent weighted ranking remains a proposal, not an approved decision.

## Work packages

1. **Foundation and design:** choose and document stack and threat model; establish environments, migration/rollback, CI, secret management, backups and a tested restore; define design tokens and mobile-first WCAG 2.2 AA interaction states inspired by references without copying Spotify branding. Validate first-party email auth and deliverability; protect privileged admin access with MFA.
2. **Account and post:** implement verified email registration, adult gate and private account settings; separately store contact details and public post clues. Provide create/edit/delete and a city plus country input for both own and twin locations, with optional evidence and explicit no/yes partner-consent state needed by Phase 2. Validate actual Wrapped wording before finalizing clue labels. One canonical owner identity controls a post. Deletion hides it immediately, queues dependent cleanup and partner tombstones, and follows the approved retention schedule.
3. **Discovery:** enforce the three-post anonymous preview and authenticated-with-post gate at the server, including pagination and filter endpoints. Public preview cards conceal matching clues, contact details and playlists; only signed-in users with a post can see matching clues and playlists. Match reciprocal city/country strongly and compare optional clues; return understandable matched, conflicting and missing evidence. Normalize input without guessing ambiguous locations; avoid claiming identity confirmation. Add accessible filtering, empty states, optional validated Spotify playlist link/embed and controlled emoji reactions.
4. **Connections and trust:** implement request, accept, decline and block as authorized server-side state transitions with concurrency protection; prohibit repeat requests following decline and hide each user from the other and prevent contact after a block; remove both users’ in-app access to previously shared contact details. Reveal only owner-selected contact information to accepted participants. Provide report submission, audited admin review and account/content actions; a moderator decides whether reported content or accounts are hidden; reports require a reason with optional details, and the reporter receives a receipt and review-complete notification; rate-limit signup, posts, reactions and requests. Keep sensitive content out of email and operational logs.
5. **Notifications and operations:** create in-app notifications and transactional email using a durable outbox with retries and idempotency. Email strong-match alerts only on opt-in, requiring both reciprocal city/country matches and at least one agreeing optional clue; make the clue count easy to change and allow conflicts. Include deduplication and unsubscribe controls. Notify moderators by email and Discord webhook without private contact details. Add metrics, alerting, support playbooks, incident/abuse escalation and moderation service coverage.

## Acceptance and checks

- Real preview works, but direct API, paging and filters cannot bypass the post gate; account and contact data never leak in post/search/partner responses.
- A user creates, edits, deletes and discovers posts; location ambiguity, missing/conflicting clues and explainable ordering are tested. Partial matches remain possible.
- Two users can request/accept and selectively share details; decline, repeat request, block, concurrent transitions and unauthorized direct calls are covered.
- Reports reach the admin queue, authorized actions are audited, notifications retry without duplicates, and email opt-outs are respected.
- Test mobile and desktop, keyboard, screen-reader labels, contrast and reduced motion; test auth, rate limits, restore, deletion and monitoring. Finder remains usable without Spotify API access.

**Requirement coverage:** FIND-01–06, SAFE-01–02, QUAL-01 and applicable QUAL-02. Public launch waits for Phase 2.
