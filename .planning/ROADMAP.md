# SpotifyHub Roadmap

This roadmap records the agreed direction; detailed technical research, phase plans, and effort estimates remain to be completed. No implementation has started.

## Phase 1: Free Audio Twin Finder

**Goal:** Build the community finder with email accounts, adult participation, structured reciprocal clues, preview and post gate, filtering, explained suggestions, playlist sharing, emoji reactions, private connection requests, alerts, reporting, and administration.

**Success:** A user can create a post, discover and assess candidates, and privately connect after mutual acceptance; an administrator can handle reports. The finder does not depend on Spotify API approval.

**Requirements:** FIND-01–06, SAFE-01–02, QUAL-01, QUAL-02. **UI hint:** yes.

## Phase 2: Partner Network and Finder Launch

**Goal:** Deliver the two-way partner API, consent and removal propagation, cross-site request support with fallback, developer starter kit, and full embedded finder; validate with a test partner and launch the free finder.

**Success:** A test partner can integrate, exchange permitted posts, propagate updates and revocations, and embed the finder; stale posts are hidden. A live outside partner is not required.

**Requirements:** PART-01–04, QUAL-02. **Launch dependency:** Phase 2 is part of the first finder release.

## Phase 3: Subscription Foundation

**Goal:** Add a unified paid-tools area and one monthly Creem subscription with verified billing lifecycle and entitlements when the first paid tool is ready. Research price and operational costs.

**Success:** A user can subscribe, use an available paid tool, manage or cancel the subscription, and receive correct access based on billing state.

**Requirements:** HUB-03, QUAL-02.

## Phase 4: Paid Tools, Released Individually

**Goal:** Review and adapt the linked open-source tools into the hub: live tracking, imported-history statistics, playlist export, deduplication, and the downloader only if its use is cleared. Add Spotify login and API-dependent features when access permits.

**Success:** Each released tool works end-to-end, has documented license and policy review, and is covered by the subscription; unavailable or uncleared tools are not represented as functional.

**Requirements:** HUB-01–02, HUB-04, QUAL-02.
