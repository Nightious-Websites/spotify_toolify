# SpotifyHub

## What This Is

SpotifyHub (spotifyhub.com) is a proposed mobile-first website for Spotify listeners. Its first product is a free community finder for people trying to locate their anonymous 2026 Wrapped Audio Twin. The longer-term business is a unified hub of paid Spotify-related tools inspired by existing open-source projects.

## Core Value

Help listeners find and safely connect with the person Spotify described as their Audio Twin, using understandable clues and a community larger than any one finder site.

## Business Context

- Audience: adults looking for their Audio Twin, and Spotify listeners who want tools for their music and playlists.
- Revenue: one monthly Creem subscription unlocks all available paid tools; the finder is free.
- Price: undecided; research comparable services and costs first.
- Priority: capture the Wrapped trend; release the finder first and paid tools individually as ready.

## Requirements

### Validated

None — the product has not been built or tested with users.

### Active

- [ ] Free finder with posts, reciprocal clue matching, granular filtering, and safe mutual connections.
- [ ] Partner exchange and full embeddable finder at finder launch; a real partner is not a launch prerequisite.
- [ ] Shared account and unified paid tools, released as feasible, with Creem monthly billing.
- [ ] Responsive experience inspired by the supplied Wrapped visual references.

### Out of Scope

- Native mobile apps in the initial scope — mobile-first web is the chosen platform.
- Automatic confirmation that someone is the actual twin — matching clues is suggestive, not proof.
- Shipping capabilities before their license, content rights, platform access, and policy review — adapt or omit capabilities that cannot be offered as proposed.

## Product Decisions

- Visitors see a preview of real posts. To scroll further or filter, they must sign in and create their own post.
- Require the user's city and the city Spotify showed for their twin. Other available Wrapped clues are optional. Capture the user's own details and the clues about their twin. Confirm field definitions against actual Wrapped screens; do not conflate listening age with actual age.
- Use visual profile cards with optional Spotify playlist link and embed, and multiple emoji reactions. People may share email and social links, but only with accepted connections.
- Rank reciprocal location clues strongly while still allowing broad/partial matches; show matching, missing, and conflicting evidence. Offer opt-in email notifications for strong new matches.
- A user sends a connection request with an optional note. The recipient accepts or declines; chosen contact details are revealed after acceptance. Notify recipients in-app and by email. Allow decline, block, and report; prevent repeat requests after a decline.
- Participation is adults-only. Provide administrative report review and notifications via email and Discord webhook.
- Support email and Spotify sign-in, but launch with email and manual clues if Spotify approval is unavailable. Do not make the finder depend on Spotify API access.
- Allow partner sharing only after a deliberate yes/no choice, with no preselected response. Share matching clues and optional playlist, not saved contact details. Users can withdraw consent.
- Approve partners manually. Exchange posts in both directions; synchronize edits, deletion and consent withdrawal. Mix results into the finder, label their source, and hide stale partner posts during outages.
- Provide a documented API, examples, test access, integration library, and a full embeddable finder. Embedded visitors use SpotifyHub accounts and a secure SpotifyHub-hosted sign-in flow. Cross-site connection requests are supported where the partner implements them; otherwise link to the original post.
- One monthly subscription covers all paid tools. Integrate them into one coherent account and interface. Include both ongoing tracking and uploaded history analysis where feasible. Price after research.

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
*Last updated: 2026-12-03 after project discovery; planning paused before implementation.*
