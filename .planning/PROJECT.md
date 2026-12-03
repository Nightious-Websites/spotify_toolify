# Toolify

## What This Is

Toolify (toolify.services) is a proposed mobile-first website for Spotify listeners. It was renamed from "SpotifyHub" on 2026-12-03 because Spotify's Developer Terms VII.1.c and IV.2.3.2 and Developer Policy VI.2 forbid using "Spotify" in a service name or domain. It is presented as "Toolify for Spotify" and is not affiliated with or endorsed by Spotify AB. A landing page comes first. The first product is a free community finder for people trying to locate their anonymous 2026 Wrapped Audio Twin. The longer-term business is a hub of paid tools that work on the user's own Spotify data export.

## Core Value

Help listeners find and safely connect with the person Spotify described as their Audio Twin, using understandable clues and a community larger than any one finder site.

## Business Context

- Audience: adults looking for their Audio Twin, and Spotify listeners who want tools for their music and playlists.
- Revenue: one monthly Creem subscription unlocks all available paid tools; the finder is free.
- Price: undecided; research comparable services and costs first.
- Priority: landing page first, then the finder (launching on its own), then the partner network, then paid tools released individually. Competing finders held about 1M users by 2026-12-03, so the finder trades completeness for timing.
- Operator: based in the USA (Florida); legal entity form still open.

## Requirements

### Validated

None — the product has not been built or tested with users.

### Active

- [ ] Free finder with posts, reciprocal clue matching, granular filtering, and safe mutual connections.
- [ ] Partner exchange (v0 two-way lookup) right after finder launch; full embeddable finder later. A real partner is not required.
- [ ] Shared account and unified paid tools working on uploaded Spotify data exports, processed in the browser; Creem billing goes live with the first tool.
- [ ] Responsive experience inspired by the supplied Wrapped visual references.

### Out of Scope

- Native mobile apps in the initial scope — mobile-first web is the chosen platform.
- Automatic confirmation that someone is the actual twin — matching clues is suggestive, not proof.
- Shipping capabilities before their license, content rights, platform access, and policy review — adapt or omit capabilities that cannot be offered as proposed.
- Music downloader in any form, free or paid (HUB-02 closed 2026-12-03).
- Spotify Web API features, Spotify sign-in and live tracking in v1 (HUB-04 backlog; extended access needs a registered organisation with ≥250k MAU).

## Product Decisions

- Visitors see a preview of real posts. To scroll further or filter, they must sign in and create their own post.
- Require the user's city and the city Spotify showed for their twin. Other available Wrapped clues are optional. Capture the user's own details and the clues about their twin. Confirm field definitions against actual Wrapped screens; do not conflate listening age with actual age.
- Use visual profile cards with an optional Spotify playlist link (a plain link, no Spotify embed; changed 2026-12-03) and multiple emoji reactions. People may share email and social links, but only with accepted connections.
- Score each direction separately (Spotify says twin matches "aren't necessarily mutual"); rank two-way location agreement highest while still allowing partial and one-way matches; show matching, missing, and conflicting evidence. Filter only by location tier and "mutual only", and reveal other clue values only where they agree with the viewer's own (changed 2026-12-03). Posts expire 60 days after creation. Offer opt-in email notifications for strong new matches.
- A user sends a connection request with an optional note. The recipient accepts or declines; chosen contact details are revealed after acceptance. Notify recipients in-app and by email. Allow decline, block, and report; prevent repeat requests after a decline.
- Participation is adults-only. Provide administrative report review and notifications via email and Discord webhook.
- Support email and Spotify sign-in, but launch with email and manual clues if Spotify approval is unavailable. Do not make the finder depend on Spotify API access.
- Allow partner sharing only after a deliberate yes/no choice per named partner, with no preselected response. Share matching clues and optional playlist, not saved contact details. Users can withdraw consent.
- Approve partners manually. Exchange in both directions (v0: federated lookup, so edits, deletion and withdrawal apply on the next query; replication only if needed). Mix results into the finder, label their source, and hide stale partner posts during outages.
- Provide a documented API, examples, test access, integration library, and a full embeddable finder. Embedded visitors use Toolify accounts and a secure Toolify-hosted sign-in flow (v1). Cross-site connection requests are supported where the partner implements them; otherwise link to the original post.
- One subscription covers all paid tools (monthly by default; model and price are decided before Creem go-live). Integrate them into one coherent account and interface. v1 tools analyse uploaded exports in the browser; ongoing tracking is in the backlog (needs the Spotify API or Last.fm commercial consent).
- Phase 1 is an Audio Twin teaser (changed 2026-12-03, reverses "landing page only, no Audio Twin content"): the site is an Audio Twin finder first, and the landing page announces the coming finder with a waitlist. Other tools are teased in a "more tools coming" section with an optional, unticked opt-in (double opt-in, unsubscribe). No clue data is collected in Phase 1.

## Context and Constraints

- This is a fresh project; no website or integrations have been built. Existing `.planning/config.json` is preserved.
- The requested upstream repositories are listed in `.planning/research/INITIAL-FINDINGS.md`. `your_spotify` was supplied twice; it is one project.
- Reference images are in the main checkout at `/home/xubuntu/Documents/Orca/Websites/spotifyhub/references/`, including `listener_experience/` and an Audio Twin GIF. The current workspace is a separate worktree. These files were available at the time of handoff; check paths when resuming.
- References use dark backgrounds, vivid gradients, large typography, and expressive cards; create a distinct identity and review rights/branding before reuse.
- Spotify development mode allows only five allowlisted users and public access requires approval; verify current policy and eligibility before relying on Spotify login or API-based tools.
- Open-source software licenses do not themselves grant rights to music or access to Spotify data. Review each proposed use before launch.

## Evolution

At phase transitions, move validated or invalidated requirements appropriately, record decisions, and update project context. At milestone completion, review the core value, scope, and business assumptions.

---
*Last updated: 2026-12-03 after plan review (`.planning/research/2026-12-03-PLAN-REVIEW.md`); no implementation started.*
