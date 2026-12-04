# Phase 4: Paid Tools and Billing — draft implementation plan

**Status:** Revised 2026-12-03 after the plan review (`.planning/research/2026-12-03-PLAN-REVIEW.md`). Not approved for execution. This phase (numbered 3 until the landing split on 2026-12-03) merges the original Phase 3 (Subscription Foundation) and Phase 4 (Paid Tools): billing goes live only together with the first cleared tool (user decision). Evidence lives in `.planning/research/pre-workers/04-RESEARCH.md` (tools, policy, pinned upstreams) and `.planning/research/pre-workers/04-BILLING-RESEARCH.md` (Creem, consumer law, pricing). Both were written under the old numbering.

## Decisions recorded in review (2026-12-03, user)

- Tools in v1 are **upload-only**. They work on the user's own Spotify "Download your data" export, processed in the browser, and nothing is stored on the server. A reload clears the data unless the user opts in to local storage.
- **No v1 feature calls the Spotify Web API**, including in development mode, and no feature asks users for their own Spotify client ID. Spotify sign-in, live tracking and in-place dedup move to the backlog (HUB-04). Extended access needs a registered organisation with ≥250k MAU; development mode allows 5 users and is non-commercial.
- The **downloader is dropped** (HUB-02 closed). Creem prohibits "Spotify downloaders", and Spotify's Developer Terms IV forbid facilitating stream ripping. This holds whether the downloader is free or paid.
- The finder uses plain playlist links, not Spotify embeds, so Toolify never accepts the Developer Terms through a widget. This also reduces the risk that Spotify's "usage statistics" clause is applied to the Stats tool.
- **Pricing** (monthly vs one-time, and the price) is decided before Creem go-live. The default is one monthly subscription; research suggests $4.99/month including tax.

## Still open (gates before go-live)

- Legal entity form and tax residence (operator in Florida, USA), and whether that country is on Creem's supported list.
- Trademark knockout search for TOOLIFY in classes 9/35/42. A USPTO mark "TOOLIFY.AI" exists in 42/35. Creem rejects stores with trademark conflicts, and a rejection is final.
- Confirm that the `toolify.services` registration seen at 2026-12-03 22:03 UTC (NameCheap) is the user's.
- A written legal opinion on charging for analysis of uploaded exports (Developer Terms I/II, Policy III.13).
- Whether to ask Last.fm (partners@last.fm) for commercial consent for a future tracking tool.
- Grace period for failed payments, and the refund policy.

## Release slices and estimates (solo developer)

| Slice | Scope | Effort |
|---|---|---|
| 3.1 Toolify Stats + billing go-live | First tool (≈6 pd) + Creem billing (≈5.5 pd) | ≈11.5 pd (9–14), plus 1–3 working days of Creem review |
| 3.2 Playlist CSV + duplicate report | Second tool from the account-data package | ≈2 pd |

Target: around early January 2027. Spotify delivers the extended history in up to 30 days, so users who request it after Wrapped receive it around then.

## Work packages

0. **Day-0 prerequisites (start now, no code).**
   - The owner requests their own Account data and Extended streaming history from spotify.com/account/privacy (account data in ≤5 days, extended history in ≤30 days). Keep these files gitignored and never commit them.
   - Collect "notify me" opt-ins for paid tools on the landing page. **Demand gate:** review the opt-in count before committing the ≈11.5 pd.
   - Ask Creem support for written pre-clearance. Quote the tool description ("analyses the user's own data export in their browser; no Spotify API, no downloading") and describe the finder as a music community, not dating or people-search (both are on Creem's prohibited list). If the finder is refused, host it on a separate domain.

1. **Clearance (HUB-01, QUAL-02).**
   - All five upstreams are **reference only**; record their pinned SHAs as listed in `.planning/research/pre-workers/04-RESEARCH.md`.
   - Port only the MIT spotify-dedup matching rule (about 40 lines) and the field knowledge from piebro, with a NOTICE file. Copy no your_spotify client code: it is GPL-3.0, and shipping it in a JS bundle counts as conveying.
   - Tool pages load nothing from Spotify (no embeds, cover art or API calls), only plain links.
   - Record a go/no-go decision for each tool, with the reviewer named.

2. **Toolify Stats (slice 3.1; HUB-01).**
   - **File intake** runs in a Web Worker:
     - Accepts multiple JSON files and ZIP archives (via `fflate`).
     - A filename filter skips Payments and Userdata entries without decompressing them.
     - Caps apply per file, in total, and on uncompressed size (against ZIP bombs).
     - Files are processed one at a time.
   - **Field whitelist at parse time:** drop `ip_addr*`, username, user_agent and `conn_country`.
   - **Deduplication:** de-duplicate on `(ts, uri, ms_played)` across overlapping files.
   - **Aggregations:**
     - totals;
     - top tracks, artists, albums and shows, by minutes and by plays;
     - per-year and per-month series;
     - hour × weekday in the browser's timezone, including DST;
     - skip rate, first listens, streaks, podcasts vs music;
     - "your Wrapped for any year".
   - **UI:** a shareable card rendered with canvas to PNG on the device. Charts are accessible.
   - **Privacy enforcement:** there is no upload endpoint. The tool route has its own CSP, `default-src 'self'; connect-src 'self'`, with no analytics, Turnstile or third-party scripts. Browser storage is opt-in, cleared on sign-out, and has a delete button.

3. **Billing, built in Creem test mode in parallel and live only with slice 3.1 (HUB-03, LEGAL-02).**
   - **Pre-review gate:** all of these must be true before Creem live review:
     - the tool is live on `toolify.services`;
     - the pricing page and the legal pages are live;
     - `support@toolify.services` works;
     - the trademark search is clean;
     - Creem pre-clearance is on file;
     - the legal entity and tax residence are recorded.
   - **Store and checkout:** the store name and card descriptor are `CREEM.IO* TOOLIFY`. Checkout is created on the server and tied to the account through an opaque reference. Use plain `fetch` + `node:crypto`; the `creem` SDK is too new and unstable to pin.
   - **Entitlement** follows subscription *status* only, never the amount paid (the reviewer's test order is $0):
     - access is granted for `active`, `trialing`, `scheduled_cancel` until period end, and `past_due` during the agreed grace period;
     - every other status, including unknown ones, is denied;
     - `subscription.expired` never revokes access by itself.
     - Enforce the entitlement on the tool route **and** on the worker chunk. A browser success redirect alone grants nothing.
   - **Webhooks:**
     - Verify `creem-signature` (HMAC-SHA256) over the raw body before parsing, with a constant-time compare.
     - Reply 2xx within 15 s and do heavy work asynchronously.
     - Exempt `/webhooks/creem` from bot protection.
     - Write state with an upsert that applies only if `object.updated_at` ≥ the stored `provider_updated_at`. A manual resend arrives with a new event id, so event-id deduplication alone is not enough.
     - Key side effects on `(subscription_id, status, period_end)`.
     - An hourly reconcile job calls `GET /v1/subscriptions` for stale or non-terminal rows.
     - Alert when an event stays unprocessed for more than 15 minutes.
     - The app refuses to start if the key mode doesn't match the environment.
   - **Consumer law (LEGAL-02):**
     - Renewal terms are shown next to the checkout button.
     - Checkout records consent to immediate performance (EU 14-day right).
     - A "Withdraw from contract" function is available for 14 days (EU Art. 11a, in force since 2026-06-19).
     - A two-step cancel flow on the site ("Cancel contract here" → "Cancel now"; German §312k), followed by a confirmation email.
     - A stored consent record (text version + timestamp) kept for max(3 years, 1 year after termination), per the California ARL.
     - An annual renewal reminder.
   - **Privacy and records:**
     - Creem (Armitage Labs OÜ) is listed as an independent controller.
     - No personal data goes into Creem metadata.
     - Webhook payloads are nulled after 90 days.
     - Billing records follow the ARL floor and the bookkeeping period of the tax residence.
     - Support replies within 3 business days; otherwise Creem may refund on its own.
   - **Unified hub:** a hub page lists the tools, marks unavailable ones as unavailable, and shows the subscribe/manage state.
   - **Pricing:** the fee model is 3.9% + $0.40 on the tax-inclusive total, plus $25 per chargeback and the payout fee (7 USD/EUR or 1%, $50 minimum). Record the price in PROJECT.md before the live product is created.

4. **Playlist CSV + duplicate report (slice 3.2; HUB-01).**
   - Works from the account-data "Playlist" file.
   - CSV formula-injection escaping.
   - The copy states it cannot remove duplicates inside Spotify.
   - Check against a real export whether track URIs are present.

## Acceptance and checks (measurable)

- `! grep -rnE 'accounts\.spotify\.com|api\.spotify\.com' src .next/static` and `! grep -rniE 'spotdl|yt-dlp|download (songs|music|mp3)' src package.json` both pass in CI.
- Stats aggregates match hand-computed fixture totals. Overlapping files produce no double counts. Timezone and DST buckets are correct. Malformed JSON shows an error and doesn't crash. The size and ZIP-bomb caps are enforced. The whitelisted fields drop IP, username, user agent and country.
- `REAL_EXPORT=<path> npx vitest run tests/manual/real-export.test.ts` reports zero unknown-record errors. This is a launch gate.
- Playwright `e2e/tools/stats-isolation.spec.ts`: after a file is selected, no request carries a body and no third-party host is contacted.
- `e2e/tools/entitlement.spec.ts`: a non-subscriber gets the paywall or a 403 on the tool route and on the worker chunk; a subscriber gets 200; a forged success redirect grants nothing.
- In Creem test mode: checkout, activation, renewal, scheduled cancel, expiry, failed payment and grace, refund, dispute and a $0 100%-discount order all produce the entitlement the status table prescribes. An invalid signature is rejected. A resend with a new id and an old state changes nothing. An admin view shows the event log and Creem state and can reconcile drift without showing secrets.
- The withdrawal button, the two-step cancel, the stored consent record and the annual reminder each have a test.
- Mobile memory smoke test with the largest fixture on an iOS Safari device. axe reports 0 serious violations.
- Tool 2: `tests/unit/playlists.test.ts` covers CSV escaping and duplicate detection.
- NOTICE contains the MIT texts, and the reviewer confirms there are no GPL-derived files.

**Requirement coverage:** HUB-01, HUB-03, LEGAL-02, applicable QUAL-02. HUB-02 is closed (will not build). HUB-04 is in the backlog (v2).
