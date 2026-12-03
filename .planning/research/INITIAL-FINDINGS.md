# Initial Research Findings

Captured 2026-12-03 during product discovery. This is preliminary research, not a complete license, policy, legal, security, cost, or technical review. Verify current sources before implementation.

## Audio Twin

- [Spotify's Audio Twin announcement](https://newsroom.spotify.com/2026-12-02/wrapped-audio-twin/) describes an anonymous match and clues including city and listening habits. The product should treat a potential match as a lead, never as verified identity.
- Reference screenshots and animation: `/home/xubuntu/Documents/Orca/Websites/spotifyhub/references/listener_experience/`. Inspect the actual Audio Twin screens to establish field names and distinguish listening age from actual age.

## Spotify Access

- [Spotify quota modes](https://developer.spotify.com/documentation/web-api/concepts/quota-modes) describes development mode as limited to five allowlisted users and extended mode as subject to Spotify review; its page says new partner applications are accepted from organizations. Check current eligibility and terms.
- [Spotify developer access update](https://developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security) describes development mode as non-commercial and unsuitable for scaling a business. Its historical client-ID limit was later changed; consult [the July quota update](https://developer.spotify.com/blog/2026-07-23-web-api-quota-updates) for the current quota model.
- [Spotify developer policy](https://developer.spotify.com/policy) and [terms](https://developer.spotify.com/terms) must be reviewed for the proposed monetization, branding, data use, sharing, embeds, and each API-based use case. Spotify access is not assumed.
- The finder can use email sign-in and manually entered clues independently of Spotify API approval. Spotify sign-in and some paid tools remain dependent on access.

## User-Supplied Projects

| Project | Capability | Initial notes |
| --- | --- | --- |
| [your_spotify](https://github.com/Yooooomi/your_spotify) | Ongoing listening tracking and dashboard; history imports | Self-hosted application polling Spotify API; inspect its GPL-3.0 license and architecture before adaptation. The user listed it twice. |
| [spotify-downloader / spotDL](https://github.com/spotDL/spotify-downloader) | Music download based on Spotify references | MIT software license; the project says it obtains matching audio from YouTube. License does not grant music rights; review source terms, copyright, and Spotify policy before offering. |
| [Exportify](https://github.com/watsonbox/exportify) | Export playlist metadata | MIT; relies on Spotify Web API. |
| [spotify-dedup](https://github.com/JMPerez/spotify-dedup) | Remove duplicates in playlists | MIT; confirm current API compatibility and authorization scopes. |
| [spotify-statistics](https://github.com/piebro/spotify-statistics) | Analyze exported listening history | MIT; inspect upload requirements, handling of personal data, and dependencies. |

Confirm exact upstream versions, notices, transitive dependencies, compatibility and obligations during implementation research; do not assume these observations establish permission for the proposed service.

## Subscription and Open Research

- User selected [Creem](https://docs.creem.io/) for a single monthly subscription. Investigate checkout, signed webhooks, subscription changes, cancellation, entitlements, supported regions and costs before implementation.
- Compare similar services and estimate hosting, storage, email, partner and support costs before proposing a price.
- Research the architecture, reliable partner synchronization, abuse controls, privacy and retention, embeddable authentication, monitoring, and actual Wrapped clue fields. No stack or hosting decision has been made.
