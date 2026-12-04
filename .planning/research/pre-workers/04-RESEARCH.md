# Phase 3 (was Phase 4): Paid Tools and Billing - Research

> **Numbering note (2026-12-03):** phase numbers in this document predate the landing split. Current numbering: 1 Landing and Waitlist, 2 Finder, 3 Partner Network, 4 Paid Tools and Billing (see `.planning/ROADMAP.md`). File paths have been updated.

> **Review note (2026-12-03):** Written before the plan review, so it uses the old phase numbers (this was Phase 4; billing was Phase 3). Decisions since then: product renamed **Toolify** (`toolify.services`); order is landing → finder → partner network → paid tools; billing (old Phase 3) is folded into the first paid tool (now Phase 3); Phase 2 no longer gates the finder launch. See `.planning/research/2026-12-03-PLAN-REVIEW.md`. Findings below are unchanged.

**Researched:** 2026-12-03 (all web sources accessed 2026-12-03; GitHub data read via `git ls-remote` and the GitHub API the same day)
**Domain:** Spotify platform policy, upstream open-source licensing, client-side processing of personal data exports, choice of the first paid tool
**Confidence:** MEDIUM overall. Spotify terms and quota text and the upstream SHAs and licenses are HIGH (read verbatim this session). The legal reading of whether uploaded exports fall outside the Developer Terms is LOW-MEDIUM: no authoritative Spotify statement exists. Demand and effort are MEDIUM/ASSUMED.

## Summary

Three of the four HUB-01 tools, plus the HUB-04 sign-in, depend on the Spotify Web API: live tracking (your_spotify), playlist export (Exportify) and deduplication (spotify-dedup). Toolify cannot get public API access in v1. Development mode is capped at **5 users** and needs the owner to have Premium. Spotify calls it "intentionally limited and should not be relied on as a foundation for building or scaling a business". Extended quota requires an "Established Business Entity", a launched service and "at least 250k MAUs" [VERIFIED: developer.spotify.com quota-modes and the 2026-02-06 blog]. Since March 2026, development-mode apps have also lost batch endpoints, `email` from `GET /me`, and the contents of playlists the user does not own [VERIFIED: February 2026 migration guide]. **API-based tools and Spotify sign-in are therefore out of reach for v1, not merely delayed.**

The only tools that work without the API are built on the user's own **"Download your data"** export. The Developer Terms bind only parties that "use or otherwise access the Spotify Platform" (APIs, SDKs, Widgets). Spotify's own privacy policy gives users the right "to transmit that personal data for use in another party's service". A tool that never touches the Spotify Platform is therefore, on the plain text, not an SDA. One residual risk remains: if the same operator accepts the Developer Agreement elsewhere (the finder's playlist embeds), the Terms define "Spotify Content" to include data "made available … by Spotify". Policy III.13 then bans analysing Spotify Content to create "usage statistics" or "user metrics". No Spotify statement resolves this either way.

The downloader (HUB-02) should be **formally dropped**, for three reasons. Creem prohibits "Spotify downloaders". The Developer Terms forbid "facilitating 'stream ripping'". spotDL itself depends on `yt-dlp` and `spotipyFree`, "a Spotipy-compatible wrapper using SpotAPI", an unofficial Spotify client.

**Primary recommendation:** The first paid tool should be **"Toolify Stats"**: listening statistics from the user's uploaded Extended Streaming History, computed **entirely in the browser**. The files never leave the device, no Spotify Platform is used, no images come from the API, and the tool page loads no third-party scripts. Ship it in the same release as the Creem billing from Phase 3. Effort is about **6 person-days for the tool plus about 5.5 for billing, so about 11.5 (range 9–14)**. Optional tool #2 is a **playlist CSV export and duplicate report** from the same export's account-data package, about 2 person-days and also API-free. Rewrite HUB-01, HUB-02 and HUB-04 as proposed in this file.

## User Constraints

No `04-CONTEXT.md` exists, because `/gsd-discuss-phase 4` has not been run. The constraints below are quoted verbatim from the planning docs and are treated as locked.

### Locked (verbatim)
- "Revenue: one monthly Creem subscription unlocks all available paid tools; the finder is free." (PROJECT.md:14)
- "One monthly subscription covers all paid tools. Integrate them into one coherent account and interface. Include both ongoing tracking and uploaded history analysis where feasible. Price after research." (PROJECT.md:49)
- Out of scope: "Shipping capabilities before their license, content rights, platform access, and policy review — adapt or omit capabilities that cannot be offered as proposed." (PROJECT.md:35)
- "Support email and Spotify sign-in, but launch with email and manual clues if Spotify approval is unavailable. Do not make the finder depend on Spotify API access." (PROJECT.md:45)
- 04-DRAFT: "Do not advertise a blocked tool as available." "use authorization code with PKCE where applicable … without workarounds for access restrictions."

### Inputs established today (orchestrator; not re-researched unless contradicted)
- The product is renamed **Toolify**, with the domain **toolify.services**. "SpotifyHub" is dropped (Spotify Developer Terms VII and IV.2, Developer Policy VI).
- Creem prohibits "Spotify downloaders" (04-RESEARCH.md).
- The launch-order advisor recommends folding Phase 3 billing into the first cleared tool of Phase 4.

### Claude's discretion
Which tool goes first, the processing location, the stack details within the Phase 1 stack, the test approach, and the proposed requirement wording.

### Deferred
None recorded.

## Project Constraints (from CLAUDE.md)

- The project `CLAUDE.md` asks Claude to offer the `refero-design` skill once if it is missing. That matters for the UI phase, not for this research.
- Global: use Orca for worktrees and agents, and consult repowise when a `.repowise/` index exists. There is none, and there is no application code.
- Stack from 02-RESEARCH (recommended, not yet approved): Next.js 16 App Router, Supabase, Vercel Pro, Resend, Turnstile, Vitest 5 and Playwright 1.65. This research stays within it.

<phase_requirements>
## Phase Requirements

| ID | Description (verbatim, REQUIREMENTS.md:25-33) | Research Support |
|----|-------------|------------------|
| HUB-01 | "A unified hub offers approved tools for ongoing listening tracking, uploaded history statistics, playlist export, and deduplication, as each becomes available." | Upload-based stats are viable (§First tool). Export and dedup are viable only as upload-based variants (§Tool 2). Live tracking is blocked: it needs the API (§Spotify policy per tool); Last.fm needs commercial consent. Proposed rewording below |
| HUB-02 | "Evaluate the requested downloader and offer it only if a legally and contractually viable form is established; otherwise adapt or omit it." | Evaluated: omit (Creem ban, Developer Terms IV, spotDL dependencies). Proposed closure wording below |
| HUB-04 | "Add optional Spotify sign-in and API-dependent tools when the required public access is approved; do not block the free finder on it." | Unreachable in v1: an organisation with ≥250k MAU is required, and dev mode no longer returns `email`. Proposed rewording below |
| QUAL-02 | "Review upstream licenses, platform terms, content rights, privacy, abuse prevention, and operational needs before launch." | Pinned SHAs and licenses (§Upstream), GPL-3.0 analysis, privacy (Art. 9 inference, IPs in the export), CSP and network isolation |
| HUB-03 (folded) | "One Creem monthly subscription unlocks all available paid tools…" | Phase 3 research reused unchanged; fold it into this slice (§Phase order) |
</phase_requirements>

### Proposed requirement wording (the user decides; this research does not edit REQUIREMENTS.md)

- **HUB-01 (reworded):** "The hub offers paid tools that work from the user's own Spotify data export, processed in the user's browser: listening statistics (first) and playlist export with a duplicate report (second). Tools that need the Spotify Web API are not offered in v1."
- **HUB-02 (closed):** "Will not build. No downloader, ripper or audio-sourcing feature in any form (Creem acceptable-use ban; Spotify Developer Terms IV prohibits facilitating stream ripping). Metadata export is covered by HUB-01."
- **HUB-04 (moved to backlog/v2):** "Spotify sign-in and API-dependent tools (live tracking, in-place dedup) are out of scope until Toolify is a registered organisation whose Spotify partner application is approved (current criteria include ≥250k MAU). No v1 feature may depend on the Spotify Web API, including in development mode, and no v1 feature may ask users to supply their own Spotify client IDs."

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Unzip, parse and aggregate the export | Browser (Web Worker) | — | Files never leave the device. This removes server compute, storage and breach exposure for listening data |
| Rendering of stats and charts | Browser | — | Pure function of the aggregates |
| Optional "keep my stats on this device" | Browser (IndexedDB) | — | Off by default; needs a clear-data button |
| Entitlement check before serving the tool | API / Backend | Database (subscription row) | Same server-side gate as Phase 3. The client-side code is still bypassable (accepted, see Pitfall 6) |
| Billing (checkout, webhook, portal) | API / Backend | Creem (MoR) | Unchanged from 04-RESEARCH |
| Tool content-security policy | Frontend server (response headers) | — | `connect-src 'self'` proves the files do not leave the device |
| License notices for ported MIT logic | Static | — | NOTICE file plus an about page |

## Upstream Projects at Pinned Revisions

All values were read this session with `git ls-remote https://github.com/<repo> HEAD` and `gh api repos/<repo>/commits/<sha>`.

| Project | Default branch | **Pinned HEAD SHA** | HEAD commit date | LICENSE at SHA (first line verbatim) | Last LICENSE-touching commit | Activity | Stars / open issues |
|---|---|---|---|---|---|---|---|
| Yooooomi/your_spotify | master | `fdd81ef89119159eac375fa2422d83e1765cff5e` | 2026-07-10 ("fixed crashing mui menu item") | "GNU GENERAL PUBLIC LICENSE / Version 3, 29 June 2007" | `cf4aeab` | Maintained but slow (about 5 months since last push) | 4,643 / 140 |
| spotDL/spotify-downloader | master | `58ced9af69dce17d33ff280bafbcc917a9dba0aa` | 2026-10-26 ("Publish v4.6.0 (#2814)") | "MIT License / Copyright (c) 2021 spotDL Developers" | `9bc35dd` | Active (pushed 2026-11-22) | 27,050 / 105 |
| watsonbox/exportify | master | `d8eaeb92e7911a2bb626bdcb9d378b0cfe086c12` | 2026-10-20 ("Stop the search box breaking the toolbar on small screens") | "The MIT License (MIT) / Copyright (c) 2015 Howard Wilson" | `4708651` | Active | 4,339 / 18 |
| JMPerez/spotify-dedup | master | `5742217f733f9f0191c0be6f3cdc80bec57ae0de` | 2026-05-22 ("Update Polish string in Portuguese locale - fixes #200") | "MIT License / Copyright (c) 2018 José M. Pérez" | `27b7b8c` | Low activity (repo pushed 2026-06-12 on another branch) | 1,170 / 33 |
| piebro/spotify-statistics | main | `746b036d5e88b6de38b894b01afb802c54f6012b` | 2025-02-07 ("Merge pull request #2 … stats-using-the-spotify-api") | "MIT License / Copyright (c) 2023 Piet Brömmel" | `61b0b40` | **Dormant** (about 22 months) | 28 / 1 |

[VERIFIED: GitHub API and git ls-remote, 2026-12-03]

### Per-project notes

**your_spotify (GPL-3.0). Reference only, do not copy.**
- Architecture at the SHA: an Express 5 and MongoDB/Mongoose server plus a React 19/MUI 9/Redux/Recharts client. The pnpm monorepo has `apps/client`, `apps/server` and `apps/dev`. Server dependencies (verbatim keys): `express`, `mongodb`, `mongoose`, `multer`, `jsonwebtoken`, `prom-client`, `zod`, among others [VERIFIED: apps/server/package.json at SHA]. Transitive licenses were not audited.
- README line 12: "It's composed of a web server which polls the Spotify API every now and then". Its history **import still calls the Spotify API**: "The import process uses cache to limit requests to the Spotify API" (README:135). Accepted file patterns: "`StreamingHistoryX.json`" for privacy data and "`Streaming_History_Audio_YYYY-YYYY_X.json`" for full privacy data (README:146, 156) [VERIFIED: README.md at SHA]. **[CHANGED vs 2026-12-03 research]** Old: "history imports" was listed as if file-only. New: its import path is API-dependent, so it is not a model for an API-free tool.
- **GPL-3.0 and a hosted SaaS:** GPL-3.0 §0 says: "To "convey" a work means any kind of propagation that enables other parties to make or receive copies. Mere interaction with a user through a computer network, with no transfer of a copy, is not conveying." [VERIFIED: LICENSE at SHA, lines 99-101]
  - Running *modified server code* on our host is **not** conveying, so there is no duty to publish it. The license is GPL, not AGPL. AGPL §13 would add a source offer to network users; GPL has no such clause [ASSUMED: AGPL text not fetched this session].
  - The **client bundle is sent to every browser, which is conveying.** Any your_spotify client code copied into the Toolify front end would make that bundle (the combined work) GPL-3.0, with Corresponding Source owed to every visitor.
  - Copying server code also becomes risky as soon as anything is distributed, for example the PART-04 "integration library" or an embeddable SDK.
  - **Recommendation:** clean-room only. Read for ideas, copy nothing. The point is moot for v1 anyway, because the tool needs the API.

**spotDL (MIT). Do not use; drop HUB-02.**
- `pyproject.toml` at the SHA (verbatim excerpts): `"spotipyFree>=1.9.13,<2"`, `"ytmusicapi>=1.12.1,!=1.12.2,!=1.12.3,<2"`, `"yt-dlp[default]>=2026.10.21,<2027"`, `"soundcloud-v2>=1.6.0,<2"` [VERIFIED: pyproject.toml at SHA].
- PyPI summaries: `spotipyFree` 1.9.15 is "A Spotipy-compatible wrapper using SpotAPI", an unofficial Spotify access path. `yt-dlp` is "A feature-rich command-line audio/video downloader" (license expression `Unlicense`). `ytmusicapi` is "Unofficial API for YouTube Music" (MIT) [VERIFIED: pypi.org JSON API].
- README:158-161: "spotDL uses YouTube as a source for music downloads… Users are responsible for their actions and potential legal consequences." [VERIFIED: README at SHA]
- **[CHANGED vs 2026-12-03 research]** Old: "obtains matching audio from YouTube". New: it also pulls from SoundCloud (`soundcloud-v2`) and uses an unofficial Spotify client (`spotipyFree`/SpotAPI). That adds Spotify Developer Terms IV "Improper use … any robot, spider … to retrieve … Spotify Content" exposure on top of the content rights problem.

**Exportify (MIT). Reference only. Its API code uses endpoints a new development-mode app cannot call.**
- It is a Vite/React SPA. README:9 says "No data will be saved - the entire application runs in the browser." Dependencies at the SHA: `axios`, `bottleneck`, `jszip`, `file-saver`, `bootstrap`, `react-bootstrap`, `i18next`, and **`@bugsnag/js`**. That last one is third-party error telemetry, which would contradict a "data never leaves your device" claim if copied as is [VERIFIED: package.json at SHA].
- `src/components/data/TracksArtistsData.ts:34` calls `https://api.spotify.com/v1/artists?ids=…`, and `TracksAudioFeaturesData.ts:39` calls `https://api.spotify.com/v1/audio-features?ids=…` [VERIFIED: source at SHA].
  - Batch `GET /artists` is "no longer available" for development-mode apps [VERIFIED: February 2026 migration guide].
  - "Audio Features" was removed for new apps on 2024-11-27 [VERIFIED: developer.spotify.com/blog/2024-11-27-changes-to-the-web-api].
- **Reuse:** only the CSV column ideas. The CSV writer is about 30 lines. No API code is reusable.

**spotify-dedup (MIT). Algorithm reusable with attribution. Its API layer is pre-February-2026.**
- It is a Next.js 15.0.3 / React 18 app (`package.json` license field `"MIT"`, version `2.0.0`).
- `dedup/deduplicator.ts:15-56`, `findDuplicatedTracks`, flags duplicates as `'same-id'`, or as `'same-name-artist'` when `` `${track.name}:${track.artists[0].name}`.toLowerCase() `` matches and `Math.abs(duration - track.duration_ms) < 2000` [VERIFIED: source at SHA].
- `deduplicator.ts:70` still uses `playlist.tracks.href`. For development-mode apps, `/playlists/{id}/tracks` was renamed `/items`, and "Playlist contents … are only returned for playlists the user owns or collaborates on" [VERIFIED: migration guide].
- **Reuse:** port the roughly 40-line duplicate rule into the export-based duplicate report, and keep the MIT notice. The export has no `duration_ms`, so drop the duration check and use the URI or a normalised name and artist.

**spotify-statistics (MIT). Best functional reference for Tool 1. Reimplement in TypeScript; do not ship its runtime.**
- The website runs pandas in **Pyodide loaded from jsDelivr** (`import('https://cdn.jsdelivr.net/pyodide/v0.24.1/full/pyodide.js')`, `website/index.js:628`). It also loads Plotly from `cdn.plot.ly` and a **Plausible analytics** script (`index.html:13-14`). The page says: "Your data is only processed in your browser." (`index.html:33`) [VERIFIED: source at SHA]. A multi-megabyte Python runtime is too heavy for a mobile-first product. The aggregations are simple group-bys and are cheaper to write in TypeScript.
- **Field list for the extended history, verbatim from `website/data_crunching.py:11-40`:** `"ts"`, `"platform"`, `"ms_played"`, `"conn_country"`, `"ip_addr_decrypted"`, `"master_metadata_track_name"`, `"master_metadata_album_artist_name"`, `"master_metadata_album_album_name"`, `"spotify_track_uri"`, `"episode_name"`, `"episode_show_name"`, `"spotify_episode_uri"`, `"reason_start"`, `"reason_end"`, `"shuffle"`, `"skipped"`, `"offline"`, `"offline_timestamp"`, `"incognito_mode"` (and commented out: `"username"`, `"user_agent_decrypted"`). It then renames `"ip_addr_decrypted": "ip_addr"` [VERIFIED: data_crunching.py at SHA]. Whether current exports use `ip_addr` or `ip_addr_decrypted` is **[ASSUMED]**. The parser must whitelist the fields it needs, so the IP field is never read either way.
- Python scripts (`src/enrich_with_internet_data.py`) enrich via the Spotify API and Wikidata. **Do not port the enrichment**, because it brings back the API dependency.

## Spotify Policy per Tool

Sources: Developer Terms "Version 10, effective as of 15 May, 2025" and Developer Policy "Effective as of 15 May, 2025" [VERIFIED: developer.spotify.com/terms and /policy, fetched 2026-12-03; both unchanged since the earlier research].

### Clauses that decide the question (verbatim)

| Clause | Text | Bears on |
|---|---|---|
| Terms I (acceptance) | "If you use or otherwise access the Spotify Platform, you will be deemed to have accepted the Developer Agreement" | Who is bound |
| Terms II "Spotify Platform" | "our developer tools accessible (e.g. APIs, SDKs, Widgets) and documentation described on our Developer Website" | Scope |
| Terms II "SDA" | "any application, website or service that accesses the Spotify Service or Spotify Content through, or which incorporates, the Spotify Platform. Please note that Widgets are not included in the definition of an SDA." | An upload-only tool is not an SDA |
| Terms II "Spotify Content" | "any content, data, information or material made available through the Spotify Platform, Spotify Service **or by Spotify**. This may include … metadata, playlists, and user data including Spotify Personal Data." | **Residual risk**: an export is data "made available … by Spotify" |
| Policy III.13 | "Do not analyze the Spotify Content or the Spotify Service for any purpose, including without limitation, creating new or derived listenership metrics, benchmarking, functionality, usage statistics, user metrics, or building profiles of users…" | Stats and tracking tools, *if* the operator is bound |
| Policy III.9 | "Do not build an SDA that enables the transfer of data to another service, except for the purpose of enabling a user to transfer their personal data, or the metadata of the user's playlists to another service." | Export is expressly carved out |
| Policy II | "You must not offer metadata, cover art, and/or Audio Preview Clips as a standalone service or product." | An API-based export would need care; the upload-based one does not touch the Platform |
| Policy IV | "Limited commercial use permitted for Non-Streaming SDAs … the sale of, or sale of access to, a Non-Streaming SDA" | A paid non-streaming app is allowed |
| Compliance Tips | Allowed: "Making a playlist manager app and charging users $5/month to use it." Not allowed: "Repackaging data that you've gathered from the API and selling it to businesses" | Paid playlist tools are explicitly fine **if access exists** |
| Terms IV (storage) | "you may not store, aggregate or create compilations or databases of Spotify Content, other than as strictly necessary to operate your SDA… Do not store Spotify Content indefinitely." | Tracking (it stores history indefinitely) |
| Terms IV (unauthorized access) | "facilitating "stream ripping" or other functionalities that make it easier for users to capture or otherwise make permanent copies of Spotify Content" | Downloader |
| Terms V | "You will not sell any Spotify Content or other data obtained from Spotify." | Selling access to a tool is allowed; selling the data is not |
| Terms VII | "You agree not to attempt to use or register any trademark or domain name that includes the word "Spotify," … or any name that is confusingly similar" | Naming |
| Policy VI | "the name should not begin with "Spot" or be confusing in sound or spelling to Spotify" | Naming ("Toolify": see Naming) |
| Spotify Privacy Policy (effective 12 June 2026) | Data portability: "Request a copy of your personal data in electronic format and the right to transmit that personal data for use in another party's service." | Users may lawfully give their export to Toolify |

[VERIFIED: developer.spotify.com/terms, /policy, /compliance-tips; spotify.com/uk/legal/privacy-policy, all fetched 2026-12-03]

### Are uploaded "Download your data" exports outside the Developer Terms?

- **No authoritative Spotify statement exists**, either way. A targeted search found none (no observation, not a declared absence).
- **Reading of the text [ASSUMED, needs counsel]:** a service that never calls an API, loads an SDK or embeds a Widget does not "use or otherwise access the Spotify Platform". It therefore never accepts the Developer Agreement and is not an SDA. The user's GDPR Art. 20 portability right, which Spotify's own policy describes, covers handing the file to "another party's service".
- **The residual risk is the operator, not the tool.** The definition of "Spotify Content" reaches data "made available … by Spotify". If the Toolify operator *is* bound because the finder uses Spotify playlist embeds (02-RESEARCH treats embed use as acceptance), Spotify could argue that Policy III.13 reaches the stats tool. The counter-argument: Policy III lists "types of SDA and functionality that you must not build", and an upload-only tool is not an SDA.
- **Mitigations, cheapest first:**
  1. Stats pages load nothing from Spotify: no embeds, no cover art, no API. Links to `open.spotify.com/track/<id>` are plain hyperlinks, which are not Platform.
  2. Never sell or share aggregates. Terms V and IV "transfer to third parties" do not apply when the data never leaves the user's browser.
  3. **Decision D3:** drop the finder's playlist *embeds* and use plain links instead. The operator then never accepts the Developer Agreement at all.
  4. Get a short written legal opinion before taking money.
- Market evidence (not legal evidence): stats.fm has sold history import behind "stats.fm Plus" for years. "To be able to import your Spotify streaming history, you need to have stats.fm Plus." [CITED: support.spotistats.app/docs/import/spotify-import]
- **[CHANGED vs 2026-12-03 research]** Old: "It is not established here whether user-supplied exported history is covered … no assumption that it bypasses policy." New: the Terms' scope (Platform use) and the portability statement support the upload-only reading. The open risk narrows to the operator-level "Spotify Content" definition and is mitigated by D3. It is still unconfirmed by Spotify, so treat it as `[ASSUMED]`.

### Per-tool verdict

| Tool | Needs Platform? | Policy blockers | Access blocker | v1 verdict |
|---|---|---|---|---|
| Uploaded-history stats (piebro-like) | **No** | III.13 applies only if the operator is bound (mitigate with D3) | None | **GO, first tool** |
| Playlist export, API-based (Exportify) | Yes | Allowed (III.9 carve-out; Compliance Tips) | Dev mode: 5 users; non-owned playlists return no `items` | NO for v1 (HUB-04) |
| Playlist export and duplicate **report** from the export | No | None found | None | **GO, tool 2** (cannot remove duplicates in Spotify; the user does that manually) |
| In-place dedup (spotify-dedup) | Yes (write scopes) | Allowed (a "playlist manager") | Same as above | NO for v1 (HUB-04) |
| Live tracking (your_spotify) | Yes (polls recently-played) | III.13 "usage statistics" plus Terms IV "Do not store Spotify Content indefinitely" | Dev mode | **NO** even with access; high policy risk |
| Live tracking via Last.fm instead | Last.fm API | Last.fm: "If you wish to use the API or Last.fm Data for commercial purposes … you must contact us and get Last.fm's consent *before* using the API"; cap of "no more than 50,000 requests per calendar month" [VERIFIED: last.fm/api/tos] | Consent needed | NO unless partners@last.fm consents (optional outreach) |
| Downloader (spotDL) | Unofficial Spotify access plus YouTube/SoundCloud | Terms IV stream ripping; Creem ban | — | **DROP** |

### Web API access: current state

| Item | Current (2026-12-03) | Source |
|---|---|---|
| Dev mode users | "Up to 5 authenticated Spotify users"; allowlist required | [VERIFIED: quota-modes] (unchanged) |
| Dev mode owner | "The app owner must have a Spotify Premium account for apps in development mode to function." | [VERIFIED: quota-modes; Feb 2026 blog] |
| Dev mode purpose | "intentionally limited and should not be relied on as a foundation for building or scaling a business on Spotify" | [VERIFIED: blog 2026-02-06] |
| Client IDs per developer | 1 (Feb 2026), then **25** (July 2026); quota "counted per developer account" | [VERIFIED: changelog July 2026; blog 2026-07-23] |
| Quota error | 429 with `"reason": "QUOTA_EXCEEDED"` | [VERIFIED: changelog July 2026] |
| Extended quota criteria | Organisations only since 15 May 2025; "Established Business Entity", "Operating an active, and Launched Service", "at least 250k MAUs", "Being available in key Spotify markets", "Commercial Viability", "Adherence to Terms" | [VERIFIED: quota-modes] (unchanged) |
| Dev-mode endpoint removals (new apps from 11 Feb 2026; existing ones from 9 Mar 2026) | Batch `GET /tracks`, `/albums`, `/artists` etc. removed; `GET /users/{id}` and `/users/{id}/playlists` removed; `GET /browse/*` and `/artists/{id}/top-tracks` removed; `/search` limit max 10 | [VERIFIED: February 2026 migration guide] |
| Dev-mode field removals | User (`GET /me`): `country`, **`email`**, `explicit_content`, `followers`, `product`; Track/Artist `popularity`; playlist `tracks` renamed `items`, and contents only for owned or collaborative playlists. `external_ids` was reverted (still present) in March 2026 | [VERIFIED: migration guide; changelog March 2026] |
| May 2026 | `account_id` added to `GET /me` ("Use account_id rather than id when linking user accounts") | [VERIFIED: changelog May 2026] |
| Nov 2024 removals (new and dev-mode apps) | Recommendations, Audio Features, Audio Analysis, Featured Playlists, Category's Playlists, 30-second preview URLs in multi-get responses, algorithmic and Spotify editorial playlists | [VERIFIED: blog 2024-11-27] (unchanged) |
| Note: the March 2026 postponement | "we have decided to postpone endpoint access changes for existing integrations". This applied to **existing** apps only. A new Toolify app gets the restricted set | [VERIFIED: blog 2026-02-06, "Update March 9"] |

**HUB-04 consequence:** even the 5-user dev-mode sign-in cannot return the user's `email`, so "Sign in with Spotify" cannot create or link an email account without asking for the email separately. Combined with the 250k MAU rule, HUB-04 is unreachable for v1. **Reject "bring your own client ID"**, the Exportify-style `?app_client_id=` pattern: it is a workaround for the access restriction (the draft plan forbids those), and dev mode is "not … a foundation for building … a business".

## First Paid Tool: Recommendation and Evaluation

### Toolify Stats (uploaded Extended Streaming History, processed in the browser)

| Criterion | Assessment |
|---|---|
| Legal to charge? | **Probably yes** [ASSUMED]: not an SDA; portability right; Creem's prohibited list does not cover it (04-RESEARCH). Mitigate the residual risk with D3 and a written opinion |
| Spotify access needed | None |
| Privacy | Best possible: the operator never receives the file. Art. 9 inference risk (below) stays on the user's device. The CSP makes the claim testable |
| Compute cost | About $0 marginal (static JS plus one entitlement check). A server-side version would need direct-to-storage uploads (Vercel Functions accept "request bodies up to **4.5 MB** by default", 20 MiB in beta; memory 2–4 GB [VERIFIED: vercel.com/docs/functions/limitations, last_updated 2026-08-24]), plus storage, deletion jobs and breach exposure for 10–300 MB of personal data per user. **Do not build server-side** |
| Demand | MEDIUM-LOW for *paid*. Free browser-only analysers exist: piebro (MIT), a recent "Show HN: Explore your own Spotify history", and several GitHub dashboards [CITED: web search]. stats.fm charges for import (Plus) [CITED]. The differentiator has to be polish, mobile UX, Wrapped-style shareable cards and privacy ("never uploaded") |
| Timing | Spotify: extended history "shouldn't take longer than 30 days" (quoted by stats.fm) [CITED: support.spotistats.app]; your_spotify README: "Takes a maximum of 30 days" [VERIFIED]. Users who request after Wrapped (2 Dec) receive files around late December or January. **Launch the tool by about early January and collect "notify me" opt-ins on the finder now** |
| Effort | About 6 person-days (table below) plus about 5.5 for billing |
| Subscription fit | **Weak.** It is a one-shot analysis sold as a monthly subscription, so expect month-1 churn and EU 14-day withdrawal refunds (04-RESEARCH: proportionate refund for services; Creem may refund within 60 days). Decision D4 |

**Effort (solo, assumes Phase 1 app, auth and Phase 3 billing code):**

| Work | Person-days |
|---|---|
| Worker: file intake (multi-select JSON **and** ZIP via `fflate` with a filename filter), field whitelist, size caps, dedupe across files | 1.0 |
| Aggregations (TS): totals; top tracks, artists, albums and shows by minutes and by plays; per-year and per-month series; hour × weekday in the browser's timezone; skip rate; first-listen dates; streaks; podcasts vs music; "your Wrapped for any year" | 1.5 |
| UI: upload and progress, results views, shareable card (canvas to PNG, no server), empty and error states, accessible charts (CSS bars plus one SVG column chart) | 2.0 |
| Entitlement gate on the tool route, CSP headers, privacy copy ("files never leave your device"), NOTICE for MIT-ported logic | 0.5 |
| Tests: synthetic fixtures, network-isolation E2E, mobile memory smoke test | 1.0 |
| **Total** | **≈6 (range 5–8)** |

### Tool 2 (optional, about 2 person-days): Playlist export and duplicate report from the account-data package

Spotify's account data "Playlist" file includes the "Name of playlist", "Names of songs contained within the playlist", "Names of artists for each song", "Names of albums or episodes" and more [VERIFIED: support.spotify.com/us/article/understanding-my-data]. Account data arrives sooner than extended history ("Takes a maximum of 5 days" per your_spotify README:141 [VERIFIED]). The tool converts it to CSV (Exportify-style columns) and lists duplicates using the dedup rule without duration. It cannot delete anything inside Spotify; the user removes duplicates in the Spotify app. Whether playlist items carry track URIs is **[ASSUMED]**: the support page lists names only. Verify against a real export.

## Standard Stack (additions to the Phase 1 stack only)

| Library | Version | Purpose | Why |
|---|---|---|---|
| `fflate` | 0.8.3 (MIT; published 2026-05-16) | Unzip `my_spotify_data.zip` in the browser; `unzipSync(zipped, { filter(file) {…} })` skips unwanted files (Payments, User Data) without decompressing them | Small, no dependencies, filter API shown in its README [VERIFIED: github.com/101arrowz/fflate README; npm view] |
| Web Worker (platform) | — | Keeps parsing off the main thread | No dependency |
| `Intl.DateTimeFormat().resolvedOptions().timeZone` | — | Local-time bucketing of the UTC `ts` | No dependency |
| Canvas `toBlob` | — | Share card PNG generated in the browser | No dependency |

**Not added:** a chart library (CSS bars plus one hand-written SVG column chart cover v1; use the `dataviz` skill in the UI phase), Pyodide/pandas, Plotly, and any analytics or error-telemetry SDK on tool pages. No Creem SDK, per 04-RESEARCH.

```bash
npm i fflate@0.8.3
```

## Package Legitimacy Audit

| Package | Registry | Age (latest) | Downloads | Source Repo | Verdict | Disposition |
|---|---|---|---|---|---|---|
| fflate | npm | latest 2026-05-16; repo since 2020 [ASSUMED repo start] | ≈162.9M/week | github.com/101arrowz/fflate (MIT, 3,120 stars, not archived) | OK (gsd gate; no postinstall) | Approved |

**Packages removed due to [SLOP] verdict:** none. **Flagged [SUS]:** none. Phase 1 packages were audited in 02-RESEARCH. Not installed: `spotdl`, `yt-dlp`, `spotipyFree` (HUB-02 dropped).

## Architecture Patterns

### System Architecture Diagram

```
User requests export at spotify.com/account/privacy ──(≤5 days account data / ≤30 days extended)──► ZIP or JSON files on device
                                                                                                    │
Browser: /tools/stats  ◄── server checks session + entitlement (Phase 3 table) ── 403/paywall if none
   │  (CSP: default-src 'self'; connect-src 'self'; no third-party scripts)
   ▼
File picker (JSON multi-select or ZIP) ──► Web Worker
                                            ├─ fflate unzipSync + filter: keep only Streaming_History_Audio_*.json / *Video* / Playlist*.json
                                            ├─ per file: JSON.parse → whitelist fields → drop ip/username/user_agent/conn_country
                                            ├─ dedupe key (ts, uri, ms_played) → incremental aggregates; raw array discarded
                                            └─ postMessage(aggregates)  [never fetch()]
   ▼
Results UI (tables, CSS bars, SVG chart) ──► optional: save aggregates to IndexedDB (opt-in) / download share PNG / CSV
Server never receives file bytes or aggregates.
```

### Recommended Project Structure (inside the Phase 1 app)
```
src/app/(hub)/tools/stats/        # gated route; page loads worker
src/features/stats/worker.ts      # intake, whitelist, aggregate (pure functions imported from ./aggregate)
src/features/stats/aggregate.ts   # pure, unit-tested
src/features/playlists/           # tool 2: export CSV + duplicate report
tests/fixtures/spotify-export/    # synthetic files; real export kept out of git
```

### Pattern 1: Whitelist at parse time
Read only the fields you aggregate into a narrow record, and never copy the raw object. The IP, username and user-agent fields then never exist in app memory beyond `JSON.parse`, never reach IndexedDB, and never appear in error messages.

### Pattern 2: Sequential per-file processing
Extended history arrives as multiple JSON files (piebro notes about 10.5 MB each [CITED: search summary of the piebro source]). Parse one file, fold it into `Map`s, release it, then move to the next. Mobile Safari memory is the binding constraint, not CPU.

### Pattern 3: The privacy claim is enforced by headers and tested
`Content-Security-Policy: connect-src 'self'` on tool routes, plus a Playwright test that fails if any request after file selection carries a body. "Your files never leave your device" becomes a tested property, not just marketing copy.

### Anti-Patterns to Avoid
- **Enriching with the Spotify API** (cover art, genres, popularity). That makes the tool an SDA, brings in III.13 and needs access you do not have. Show text from the user's file only.
- **Server upload "for convenience".** It turns the operator into the controller of location and IP histories plus Art. 9 inferences, and runs into the 4.5 MB body limit.
- **Copying your_spotify client code** (GPL conveyance via the JS bundle).
- **Loading Bugsnag, Plausible or CDN scripts on tool pages** (Exportify and piebro both do). This breaks the privacy claim and the CSP.
- **Asking users for their own Spotify client ID** to unlock API features (a quota workaround).

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---|---|---|---|
| ZIP central directory and inflate | Custom ZIP parser | `fflate` | ZIP64, data descriptors, bomb caps via `file.originalSize` |
| Billing and entitlements | New logic | Phase 3 design (REST plus HMAC, status table) | Already researched |
| Timezone bucketing | Manual offset maths | `Intl.DateTimeFormat` with `timeZone` | DST |
| Duplicate rule | New heuristic | Port the `findDuplicatedTracks` rule (MIT, with attribution) | Proven behaviour |

**Key insight:** the risky parts of this phase are legal and privacy, not code. Every line not written (no upload server, no API client, no chart library) is one less claim to defend.

## Common Pitfalls

### Pitfall 1: The real export format differs from assumptions
**What goes wrong:** the fixtures are invented, and the real `Streaming_History_Audio_*.json` or `Playlist1.json` keys differ (for example `ip_addr` vs `ip_addr_decrypted`, or `trackUri` missing).
**How to avoid:** **the user should request their own Account data and Extended streaming history today**; delivery takes up to 30 days. Build against synthetic fixtures, then validate against the real export before launch. Parse defensively and count unknown records.

### Pitfall 2: Double counting
**What goes wrong:** the user uploads both the account-data `StreamingHistory*.json` (last year, different schema) and the extended files, or the same file twice.
**How to avoid:** dedupe on `(ts, uri, ms_played)`. Prefer extended data when both are present, and say which files were used.

### Pitfall 3: Mobile memory crash
**What goes wrong:** about 10 files of about 10 MB each, all parsed together, crash iOS Safari.
**How to avoid:** sequential parsing in a worker, a total-size cap with a clear message, and a smoke test on a real low-end phone.

### Pitfall 4: UTC timestamps shown as local
**What goes wrong:** "Usually listens at 3am" when `ts` is UTC.
**How to avoid:** bucket in the browser's timezone and note it in the UI. Do not infer location from `conn_country`.

### Pitfall 5: Definition of a "play"
**What goes wrong:** counts disagree with Wrapped.
**How to avoid:** show minutes as the primary metric. A play counts at `ms_played >= 30000` [ASSUMED threshold; make it a named constant]. Never claim equality with Wrapped.

### Pitfall 6: Paywall on client-side code is bypassable
**What goes wrong:** someone extracts the worker bundle and uses it without a subscription.
**How to avoid:** serve the tool route and chunk only after the server-side entitlement check, and accept the residual risk. The value is low and DRM is not worth building.

### Pitfall 7: The subscription is sold for a one-shot job
**What goes wrong:** users subscribe, analyse, then cancel or withdraw within 14 days and are refunded, and chargebacks cost $25 each (04-RESEARCH).
**How to avoid:** Decision D4 (price model). At minimum, record express consent to immediate performance at checkout, per the 04-RESEARCH compliance section.

### Pitfall 8: Third-party scripts on the tool route
**What goes wrong:** the Phase 1 app adds analytics or the Turnstile script globally, and they also run on the tool route.
**How to avoid:** use a per-route CSP. The tool page has no Turnstile, embeds or analytics.

### Pitfall 9: CSV formula injection (tool 2)
**What goes wrong:** a playlist or track name such as `=HYPERLINK(...)` executes in Excel.
**How to avoid:** prefix cells starting with `=`, `+`, `-`, `@`, tab or CR with `'` (OWASP CSV injection guidance [ASSUMED: not fetched]).

## Code Examples

```ts
// src/features/stats/intake.ts — illustrative; key names from piebro data_crunching.py:11-40 (verify vs real export)
import { unzipSync } from 'fflate';

const WANTED = /(^|\/)(Streaming_History_(Audio|Video)_[^/]*\.json|Playlist\d*\.json)$/;
const MAX_FILE = 50_000_000; // shortcut: per-file cap; raise only after a real-export memory test

export function extract(zip: Uint8Array): Record<string, Uint8Array> {
  return unzipSync(zip, { filter: f => WANTED.test(f.name) && f.originalSize <= MAX_FILE });
}

type Play = { ts: string; ms: number; uri: string | null; track: string | null; artist: string | null; album: string | null; skipped: boolean | null };

export function narrow(r: any): Play {           // whitelist: ip/username/user_agent/conn_country never copied
  return {
    ts: String(r.ts), ms: Number(r.ms_played) || 0,
    uri: r.spotify_track_uri ?? r.spotify_episode_uri ?? null,
    track: r.master_metadata_track_name ?? r.episode_name ?? null,
    artist: r.master_metadata_album_artist_name ?? r.episode_show_name ?? null,
    album: r.master_metadata_album_album_name ?? null,
    skipped: r.skipped ?? null,
  };
}
```

```ts
// Dedupe across overlapping uploads (Pitfall 2)
const seen = new Set<string>();
const isNew = (p: Play) => { const k = `${p.ts}|${p.uri}|${p.ms}`; return seen.has(k) ? false : (seen.add(k), true); };
```

## Privacy (uploaded histories)

| Issue | Finding | Action |
|---|---|---|
| Special-category inference | CJEU C-184/20 (1 Aug 2022): data that *indirectly* reveals sexual orientation is Art. 9 data, regardless of intent [CITED: IAPP, Bird & Bird, Covington summaries; judgment text not read]. Listening and podcast history can reveal religion, politics, health or sexuality [ASSUMED] | Keep processing on the device, so the operator does not process it. Never send aggregates to the server. No DPIA is needed for data never received [ASSUMED; confirm with counsel] |
| Location and device data in the export | Extended history includes "IP address used when streaming the track", "Country code…", "User agent…", "Your Spotify username" [VERIFIED: support.spotify.com understanding-my-data] | Whitelist; never read these fields |
| Account-data ZIP contains Payments and User Data | "Payments … last four digits … Postal Code" [VERIFIED: same page] | The ZIP filter skips them (never decompressed) |
| Retention | Nothing is stored server-side. IndexedDB is opt-in with a "Delete from this device" button | Privacy policy says so plainly |
| Processing location | The user's device. The operator receives only account, billing and entitlement data | List the processors from 01/03 research; no new processor |
| Shared devices | Opt-in persistence only; clear on sign-out | Default: no persistence |

## Naming: Toolify and toolify.services

- **[CHANGED vs 2026-12-03 input]** Old: "toolify.services (unregistered per RDAP today)". New: RDAP now shows `toolify.services` **registered 2026-12-03T22:03:00Z** with registrar "NameCheap, Inc.", status `client transfer prohibited` and `add period`, expiring 2027-12-03 [VERIFIED: rdap.org, queried 22:06Z]. **If the user did not register it in the last hour, someone else has.** Confirm ownership.
- **toolify.ai** is live (it returned HTTP 403 to curl). Third-party trademark aggregators list **USPTO "TOOLIFY.AI"** registrations for a Guangzhou company (Class 42 and/or Class 35, reg. no. 8174977/8174978, registered 2026-03-17). They also list unrelated "TOOLIFY" marks in Class 25 (clothing) and Class 7 (engraving machines), plus a pending stylised mark by Bufferzone LLC (tools) [CITED: markinton.com, justia, trademarkdir via search; not verified on USPTO TSDR; LOW].
- **Risk assessment [ASSUMED]:** MEDIUM. The same word is used for an online directory of software tools (Class 42/35), and Toolify would be an online software-tools service, also Class 42. That overlap is enough for a confusion claim and for Creem's "No trademark conflicts" review, whose rejection is final.
  - Policy VI risk is LOW: the name does not begin with "Spot". It shares only the generic "-ify" suffix (as Shopify does), but next to "for Spotify" copy it should be reviewed.
- **Action:** before the Creem review, run a knockout search on USPTO TSDR, EUIPO eSearch and WIPO Global Brand Database for "TOOLIFY" in Classes 9, 35 and 42. Consider a distinctive compound name (for example "Toolify Music") only if the search is not clear. Decision D1.

## Phase Order (3 → 4)

Confirmed. Merge into a single **"first paid slice" = Toolify Stats + HUB-03 billing**, built in Creem test mode in parallel and taken live together (04-RESEARCH §Phase Order). Prerequisites for the live Creem review:
- the tool is live on the custom domain;
- the pricing page;
- the legal pages;
- `support@toolify.services`;
- written pre-clearance from Creem support describing the tool ("analyses the user's own data export in their browser; no Spotify API, no downloading").

Total about 11.5 person-days, plus 1–3 working days of Creem review.

## Runtime State Inventory (rename SpotifyHub → Toolify)

| Category | Items Found | Action Required |
|---|---|---|
| Stored data | None: no app or database exists (verified: the repo has only `.planning/`, `.claude/`, `.codex/`) | None |
| Live service config | None. No Creem, Supabase, Vercel, Resend or Spotify app has been created (per STATE.md and the 03/01 environment tables) | Create them under the new name only |
| OS-registered state | None | None |
| Secrets/env vars | None exist | Name env vars neutrally (`CREEM_*`, not `SPOTIFYHUB_*`) |
| Build artifacts | None. Planning docs still say "SpotifyHub" (PROJECT.md, REQUIREMENTS.md, ROADMAP.md, STATE.md `milestone_name`) | Doc edit (user or `/gsd-phase`), not part of this research |

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|---|---|---|---|
| Dev-mode apps could call batch endpoints and read any playlist | Batch calls removed; playlist items only for owned or collaborative playlists; no `email` | Feb–Mar 2026 | Exportify and dedup code are not reusable on a new app |
| One client ID per developer in dev mode | 25 client IDs sharing one quota | July 2026 | No workaround through multiple apps |
| Extended access available to individuals | Organisations with ≥250k MAU | 15 May 2025 | HUB-04 is unreachable |
| Audio features, recommendations | Removed for new apps | 27 Nov 2024 | Exportify's audio-features export is unavailable |
| Last.fm API as a free tracking source | Pro account required for personal use; commercial use needs prior consent; 50k requests/month | Current ToS (date not shown on the page) | The tracking alternative is gated |

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|---|---|---|
| A1 | An upload-only tool is not an SDA, and the portability right makes processing exports lawful | Policy | **High**: Spotify complaint or Creem rejection. Mitigate with D3 and a legal opinion |
| A2 | The finder's embed use binds the operator, and "Spotify Content" could then reach exports | Policy | Medium: if wrong, the risk is lower (good) |
| A3 | Export key names (`ip_addr` vs `ip_addr_decrypted`, `Playlist*.json` structure, presence of `trackUri`) | Intake | Medium: parser rework. Mitigate with a real export |
| A4 | 30 s play threshold | Pitfall 5 | Low |
| A5 | Toolify trademark risk is MEDIUM | Naming | High: final Creem rejection or rebrand |
| A6 | Effort of 6 pd (tool) and 2 pd (tool 2) | Effort | Medium |
| A7 | Demand for a *paid* stats tool given free alternatives | Demand | High: revenue |
| A8 | Turbopack/Next 16 supports `new Worker(new URL(..., import.meta.url))` | Stack | Low: fallback is a static `/public` worker |
| A9 | No DPIA is needed when data never reaches the operator | Privacy | Medium |
| A10 | AGPL §13 wording; CSV injection guidance | Licenses / Pitfall 9 | Low |

## Open Questions (decisions the user must make)

1. **D1 Name:** keep "Toolify" after a knockout search, or pick a more distinctive name? Confirm that the 22:03Z registration of toolify.services is yours.
2. **D2 Requirements:** accept the proposed HUB-01, HUB-02 and HUB-04 wording (upload-only tools; drop the downloader; move API tools and Spotify sign-in to the backlog)?
3. **D3 Embeds:** replace the finder's Spotify playlist embeds with plain links, so the operator never accepts the Developer Agreement? This lowers the Phase 4 risk at a small UX cost to FIND-04.
4. **D4 Price model:** monthly $4.99 (per 04-RESEARCH) for a mostly one-shot tool, or argue for a one-time or annual pass? HUB-03 currently says "monthly".
5. **D5 Legal opinion:** budget a short written opinion on A1 before taking payments?
6. **D6 Fixture:** will the user request their own Spotify Account data and Extended streaming history today?
7. **D7 Last.fm:** email partners@last.fm about commercial use for a future tracking tool, or drop tracking entirely?

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|---|---|---|---|---|
| Node.js / npm | Build | ✓ | v26.13.1 / 11.20.0 | — |
| Playwright | E2E | ✓ (via npx) | 1.65.2 | — |
| gh / git | Upstream audits | ✓ | gh 2.46.0 | — |
| A real Spotify export (account data and extended) | Fixture validation | ✗ | — | Synthetic fixtures until it arrives (≤30 days). **Blocks launch, not build** |
| Low-end mobile device | Memory smoke test | unknown | — | BrowserStack or a borrowed phone |
| Phase 1 app, auth, DB; Phase 3 billing code | Gate | ✗ | — | Must exist first |

## Validation Architecture

### Test Framework
| Property | Value |
|---|---|
| Framework | Vitest 5.x (unit), Playwright 1.65 (E2E, mobile and desktop projects). Same as Phase 1 |
| Config file | none yet (Phase 1 Wave 0 creates `vitest.config.ts` and `playwright.config.ts`) |
| Quick run command | `npx vitest run tests/unit/stats` |
| Full suite command | `npx vitest run && npx playwright test e2e/tools` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|---|---|---|---|---|
| HUB-01 | `narrow()` drops ip, username, user_agent and conn_country; aggregates match hand-computed totals; dedupe across overlapping files; UTC to local bucketing incl. DST | unit | `npx vitest run tests/unit/stats/aggregate.test.ts` | ❌ Wave 0 |
| HUB-01 | ZIP filter never decompresses `Payments`/`Userdata` entries; per-file and total caps; malformed JSON reports an error without crashing | unit | `npx vitest run tests/unit/stats/intake.test.ts` | ❌ Wave 0 |
| HUB-01 | Upload fixture ZIP → results render; **no request with a body and no third-party host after file selection** (Playwright `page.on('request')` assertion); CSP header has `connect-src 'self'` | e2e | `npx playwright test e2e/tools/stats-isolation.spec.ts` | ❌ Wave 0 |
| HUB-01 | Tool 2: CSV output escapes formula prefixes; duplicate rule matches ported dedup cases | unit | `npx vitest run tests/unit/playlists.test.ts` | ❌ Wave 0 |
| HUB-01/03 | Non-subscriber gets the paywall or 403 on the tool route and worker chunk; subscriber gets 200 | integration | `npx playwright test e2e/tools/entitlement.spec.ts` | ❌ Wave 0 |
| HUB-02 | No downloader route, copy or dependency (`spotdl`, `yt-dlp`) in the build | static check | `! grep -rniE "spotdl\|yt-dlp\|download (songs\|music\|mp3)" src package.json` | ❌ Wave 0 |
| HUB-04 | No Spotify OAuth or API host in the v1 bundle | static check | `! grep -rn "accounts.spotify.com\|api.spotify.com" .next/static src` | ❌ Wave 0 |
| QUAL-02 | NOTICE contains the MIT texts for ported dedup and piebro logic; no GPL-derived files | static check | `grep -c "MIT License" NOTICE` (≥1) plus manual license review | ❌ Wave 0 |
| QUAL-02 | Real-export validation: parse the user's real export with zero unknown-record errors | manual (personal data must not be committed) | `npx vitest run tests/manual/real-export.test.ts` with `REAL_EXPORT=path` (skipped in CI) | ❌ Wave 0 |
| HUB-03 | Billing matrix | per 04-RESEARCH Validation Architecture | (reuse) | ❌ |

### Sampling Rate
- **Per task commit:** `npx vitest run tests/unit/stats` (<10 s)
- **Per wave merge:** the full Vitest suite plus `npx playwright test e2e/tools`
- **Phase gate:** full suite green, a real-export manual test, and a mobile memory smoke test (largest fixture on an iOS Safari device) before `/gsd-verify-work`

### Wave 0 Gaps
- [ ] `tests/fixtures/spotify-export/`: a synthetic generator producing about 3 extended files (overlapping ranges, podcasts, video, null URIs, an `ip_addr` and an `ip_addr_decrypted` variant), an account-data ZIP with a fake `Payments.json`, and a malformed file
- [ ] `tests/unit/stats/*.test.ts`, `tests/unit/playlists.test.ts`
- [ ] `e2e/tools/stats-isolation.spec.ts` (network-body assertion helper), `e2e/tools/entitlement.spec.ts`
- [ ] `tests/manual/real-export.test.ts` (env-gated; `.gitignore` the real export path)
- [ ] CI static checks for HUB-02 and HUB-04

## Security Domain

### Applicable ASVS Categories

| ASVS Category | Applies | Standard Control |
|---|---|---|
| V2 Authentication | yes (inherited) | Phase 1 Supabase Auth |
| V3 Session Management | yes (inherited) | Phase 1 |
| V4 Access Control | yes | Server-side entitlement check on the tool route and chunk (Phase 3 table) |
| V5 Input Validation | yes | Field whitelist, size caps, ZIP filter, defensive JSON handling in the worker; React escaping (no `dangerouslySetInnerHTML`) for track names; CSV formula escaping |
| V6 Cryptography | no (Phase 3 HMAC only) | `node:crypto` |
| V8 Data Protection | yes | On-device processing; opt-in IndexedDB with delete; no server copy |
| V12 Files | yes (client-side) | ZIP-bomb caps via `originalSize`; only named files decompressed |
| V14 Configuration | yes | Per-route CSP (`default-src 'self'; connect-src 'self'`), no third-party scripts on tool pages |

### Known Threat Patterns

| Pattern | STRIDE | Standard Mitigation |
|---|---|---|
| Stored or reflected XSS via track or playlist names from the file | Tampering | React text rendering; CSP without `unsafe-inline` scripts |
| ZIP bomb or oversized JSON | DoS (client) | `filter` with `originalSize` cap, total cap, sequential parsing |
| Exfiltration by a third-party script on the tool page | Information disclosure | CSP `connect-src 'self'`; E2E network assertion |
| CSV formula injection (tool 2) | Tampering | Prefix-escape |
| Paywall bypass by extracting the bundle | Elevation | Server gate; residual risk accepted (low value) |
| Shared-device leakage via IndexedDB | Information disclosure | Opt-in persistence, clear on sign-out, delete button |

## Gaps vs 04-DRAFT.md

| # | Severity | Gap | Fix |
|---|---|---|---|
| G1 | **BLOCK** | The draft treats tracking, export and dedup as candidate tools "subject to access". The access route is closed: organisations only, ≥250k MAU, dev mode capped at 5 users and "not … a foundation for … a business" | Reword HUB-01 and HUB-04 (D2). First tool is upload-only stats |
| G2 | **BLOCK** | Downloader kept as "unavailable until … clearance" | Close HUB-02: Creem ban, Terms IV stream ripping, spotDL depends on unofficial SpotAPI and yt-dlp |
| G3 | **BLOCK** | "HUB-03 is implemented in Phase 3". Billing cannot pass Creem review without a live tool, and rejection is final | Merge into a first paid slice (stats plus billing) |
| G4 | **FLAG** | The draft says "examine whether user-provided exports are treated differently" but gives no criterion | Use the §Policy analysis: no Platform use on the tool; D3 (embeds); D5 (opinion) |
| G5 | **FLAG** | Import guidance ("isolate processing, prohibit logging user files, delete temporary data on an approved schedule") assumes server processing | Replace with on-device processing plus CSP plus a network-isolation E2E test. No server retention schedule is needed |
| G6 | **FLAG** | No Art. 9 inference, IP-address or ZIP-content (Payments) handling | Whitelist and ZIP filter (§Privacy) |
| G7 | **FLAG** | Upstream reuse assumed feasible ("adapt the linked open-source tools") | All five are reference-only. Exportify and dedup use endpoints removed for new dev-mode apps; your_spotify is GPL and API-polling; piebro is dormant, Pyodide-based and loads CDN and analytics scripts. Port only the MIT dedup rule and field knowledge, with NOTICE |
| G8 | **FLAG** | Spotify OAuth plan ("Existing email accounts must continue functioning") overlooks that dev mode no longer returns `email` | Moot for v1 (HUB-04 deferred); record for v2 |
| G9 | **FLAG** | Name and domain not covered; "Toolify" overlaps the USPTO "TOOLIFY.AI" mark (Class 42/35); domain registered at 22:03Z today | D1 knockout search; confirm ownership |
| G10 | **FLAG** | The draft's "Discuss selection and pricing" does not address one-shot use vs a monthly subscription, or EU withdrawal refunds | D4 |
| G11 | **FLAG** | No dependency on a real export; delivery takes up to 30 days | D6: request today |
| G12 | **FLAG** | "Ongoing tracking" in PROJECT.md:49 has no viable path (Spotify API policy plus Last.fm commercial consent) | Record as infeasible in v1; D7 |

## Sources

### Primary (HIGH)
- github.com: Yooooomi/your_spotify@fdd81ef, spotDL/spotify-downloader@58ced9a, watsonbox/exportify@d8eaeb9, JMPerez/spotify-dedup@5742217, piebro/spotify-statistics@746b036. LICENSE, package.json/pyproject.toml, README, and the source files cited (GitHub API, 2026-12-03)
- developer.spotify.com/terms (Version 10, eff. 15 May 2025); /policy (eff. 15 May 2025); /compliance-tips
- developer.spotify.com/documentation/web-api/concepts/quota-modes; /tutorials/february-2026-migration-guide; /references/changes/{february,march,may,july}-2026
- developer.spotify.com/blog/2026-02-06-update-on-developer-access-and-platform-security; /blog/2026-07-23-web-api-quota-updates; /blog/2025-04-15-updating-the-criteria-for-web-api-extended-access; /blog/2024-11-27-changes-to-the-web-api
- support.spotify.com/us/article/understanding-my-data; spotify.com/uk/legal/privacy-policy (eff. 12 June 2026)
- last.fm/api/tos; vercel.com/docs/functions/limitations (last_updated 2026-08-24)
- npm registry (`npm view fflate`), the gsd package-legitimacy gate, github.com/101arrowz/fflate README; pypi.org JSON for spotipyFree, yt-dlp, ytmusicapi
- rdap.org/domain/toolify.services (22:06Z)

### Secondary (MEDIUM)
- support.spotistats.app (stats.fm import requires Plus; "shouldn't take longer than 30 days"; server-side processing)
- IAPP, Bird & Bird, Covington summaries of CJEU C-184/20
- 04-RESEARCH.md and 02-RESEARCH.md (same day; Creem, stack, pricing)

### Tertiary (LOW)
- Trademark aggregators (markinton.com, trademarks.justia.com, trademarkdir.com) via search: TOOLIFY / TOOLIFY.AI records
- Web search for free browser-based history analysers; App Store price ranges for stats.fm (search summaries conflict: Spotify-app Plus listed at $1.99–$17.99 vs $4.99–$20.99 in 04-RESEARCH; not resolved)

## Metadata

**Confidence breakdown:**
- Upstream SHAs, licenses and dependencies: HIGH (read at pinned SHAs)
- Spotify access and quota facts: HIGH (verbatim official pages)
- "Uploaded exports are outside the Developer Terms": LOW-MEDIUM (textual reading only; no Spotify statement)
- First-tool recommendation and effort: MEDIUM
- Demand and paid conversion: LOW
- Trademark: LOW (aggregators only)

**Research date:** 2026-12-03
**Valid until:** 2027-01-03 for Spotify developer pages (they changed four times in 2026) and the trademark status; 2027-03-03 for the license and upstream analysis (re-pin the SHAs before porting code)
