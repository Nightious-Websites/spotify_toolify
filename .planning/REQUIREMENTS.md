# SpotifyHub Requirements

Status: initial discovery captured; requirements and acceptance details need phase-level validation. Nothing has been implemented or validated.

## Finder launch

- [ ] FIND-01: Adults can register by email, create, edit, and delete a post describing their own details and the Wrapped clues for their twin; both cities are required and remaining clues are optional.
- [ ] FIND-02: Visitors see a real-post preview; authentication and a post are required for further scrolling and filtering.
- [ ] FIND-03: Browse visual cards and filter available clues; rank reciprocal cities highly and show matching, conflicting, and missing evidence without claiming identity verification.
- [ ] FIND-04: Posts optionally include a Spotify playlist link and embed; signed-in users can add emoji reactions.
- [ ] FIND-05: Users can send a connection request with an optional note; the recipient accepts or declines; only chosen contact details are revealed upon acceptance.
- [ ] FIND-06: Notify recipients of requests on site and by email; users may opt into email alerts for strong new matches.
- [ ] SAFE-01: Restrict participation to adults; support decline, block, report, and prevention of repeat requests after decline.
- [ ] SAFE-02: Administrators can review reports and act on content or accounts, with email and Discord webhook notifications.

## Partner exchange at finder launch

- [ ] PART-01: An author deliberately chooses whether to share a post with approved partners and can revoke sharing; share clues and optional playlist without private contact details.
- [ ] PART-02: Provide a two-way partner API with managed credentials and synchronization of updates, removals, and revoked consent; hide stale partner posts.
- [ ] PART-03: Include partner results alongside local posts, label their source, and link to the original. Support cross-site requests when the partner implements them and use the link as fallback otherwise.
- [ ] PART-04: Provide documentation, examples, test access, integration library, and a fully embeddable finder with SpotifyHub-hosted sign-in; no live partner is required for launch.

## Paid hub

- [ ] HUB-01: A unified hub offers approved tools for ongoing listening tracking, uploaded history statistics, playlist export, and deduplication, as each becomes available.
- [ ] HUB-02: Evaluate the requested downloader and offer it only if a legally and contractually viable form is established; otherwise adapt or omit it.
- [ ] HUB-03: One Creem monthly subscription unlocks all available paid tools, including lifecycle management and entitlement changes. Set price after research.
- [ ] HUB-04: Add optional Spotify sign-in and API-dependent tools when the required public access is approved; do not block the free finder on it.

## Cross-cutting

- [ ] QUAL-01: Responsive, accessible mobile-first design inspired by supplied Wrapped references with a distinct SpotifyHub identity.
- [ ] QUAL-02: Review upstream licenses, platform terms, content rights, privacy, abuse prevention, and operational needs before launch.

## Traceability

| Requirement | Phase |
| --- | --- |
| FIND-01–06, SAFE-01–02, QUAL-01 | 1 |
| PART-01–04 | 2 (required before finder launch) |
| HUB-03 | 3 |
| HUB-01–02, HUB-04 | 4 |
| QUAL-02 | All phases |
