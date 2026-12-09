# Finder data protection impact assessment

DRAFT, needs counsel review

Status: draft prepared with the finder build (phase 02). It is not legal advice and not signed off. Numbers come from `src/config/finder.ts`, which is also where the privacy notice takes them from.

## 1. Purpose and scope

The finder lets an adult post clues about an "Audio Twin" shown in their Wrapped story (city, age, star sign, listening time, join date, artists, genre, song) and a few clues about themselves. Other adults see which of their clues agree, differ or are missing with a post, and can send a request. Contact details are shared only after the post's author accepts. There is no identity verification, no Spotify login and no Spotify API.

In scope: sign-in by emailed code, posts, requests, blocks, reports, moderation, the daily retention jobs, and from slice 1B (phase 02.1) reactions, an optional playlist link, a language choice, in-app updates, opt-in match updates with a daily email, a self-serve data export and a restore procedure. Out of scope: the partner network (phase 3, which needs its own consent per partner and an Art 19 log) and the waitlist (covered by the privacy notice and its consent record).

## 2. Data inventory

| Data | Where | Purpose | Retention |
| --- | --- | --- | --- |
| Email address, 18+ confirmation time (server-stamped) | Better Auth user table | Sign-in, safety | Until account deletion, or 365 days without use |
| Post draft: the location and clue fields only, never contacts or the email address | The browser's `localStorage` on the user's own device (`toolify:finder:draft:v1`); never sent to us | Resume an unfinished post | Until the post is published or deleted, the user discards it, or the user signs out or deletes the account (cleared when the sign-in page is next opened) |
| Sign-in session, one cookie `toolify.session_token` | Better Auth session table | Keep the user signed in | 90 days, removed at sign-out and at expiry |
| One-time sign-in codes | Better Auth verification table | Sign-in | 10 minutes, removed at expiry |
| Post: own clues, twin clues, generated handle, dates | `posts` | The finder | Visible 60 days, hard-deleted 30 days later |
| Contact choices for a post (email flag, Instagram, Discord, other) | `post_contacts` | Contact after acceptance | With the post |
| Requests and short notes | `connections` | Connect two people | Until either account is deleted |
| Contact snapshots: the sender's copy is taken when the request is sent, the recipient's when they accept | `connection_contacts` | Contact after acceptance | The sender's copy is deleted on a decline, when either person deletes their post, and by the daily job once the recipient has no live post or the request is older than a post's life (60 days); both copies of an accepted request stay with the connection |
| Blocks | `blocks` | Safety | Until either account is deleted |
| Reports (reason, details, reporter, reported account or keyed email hash) | `reports` | Moderation | Until the reporter or reported account is deleted, then the link is cleared |
| Moderation audit rows (moderator email, action) | `moderation_audit` | Accountability | Kept while moderation runs; reviewed by the owner |
| Hide marker (user id, season, time) | `post_hidden` | So a moderator hide survives the owner deleting and rewriting the post | Until a moderator restores it, or with the account |
| Cards viewed per day | `card_view` | Scraping limit | 2 days |
| Account state (ban time, last-seen day) | `account_state` | Safety, inactivity deletion | With the account |
| Keyed hash of an email address | `tombstone` | So a ban survives deletion | 30 days |
| Mail queue rows (kind, recipient id, reference) | `email_outbox` | Request and review emails | 7 days after sending |
| Data request log | `data_request` | Answer rights requests within one month | Until fulfilled, then with the account |
| Keyed hashes of IP address or email address and counts | `rate_counter` | Rate limits | 8 days |
| Reaction (post id, reacting account id, one of five emoji keys, time) | `reaction` | Let people respond to a card without a message | Until the reactor changes or removes it, the post is deleted, either account is deleted, or a block or ban removes the pair's reactions. Others see only per-emoji counts |
| Notification (account id, kind `request`, `accepted` or `match`, the other account's id, time, read time) | `notification` | In-app updates; `match` rows only for accounts that opted in | 30 days; also removed on a block, a ban, and when either account is deleted |
| Match-updates preference and consent record: opt-in flag, `consented_at`, `consent_version`, `opted_out_at`, `last_eval_day`, `last_digest_at` | `notification_prefs` | Proof of consent (what, when, which text version) and scheduling of the daily evaluation | Until account deletion. A row exists only after the account first changes the setting |
| Digest outbox rows (kind `digest`, recipient id, count of new matches as `ref_id`, dedupe key) | `email_outbox` | The daily match email: a count and links, no name or clue | Sent rows 7 days after sending (the existing purge). An unsent row older than 36 hours is dropped unsent, and unsent rows are deleted when the account turns match updates off |
| Data export | Built per request by `POST /api/finder/export`; never stored, never emailed | Art 15 and 20 self-service | Not retained. Limited to 3 a day per account (`rate_counter`, 8 days) |
| Playlist id, 22 characters only | `posts.playlist_id` | Shown as a plain link on a card, never fetched or embedded | With the post |
| Language choice | `account_state.locale` | Site and mail language | Until account deletion |
| Unsubscribe token | Not stored: `userId.HMAC` derived from the Worker secret `UNSUB_HMAC_KEY`, carried in each digest link | Turn match updates off without signing in | Valid until the secret is rotated; it only ever turns match updates off for the account it names |
| Provider copies | Cloudflare D1 Time Travel | Recovery | Backups age out within 30 days |

## 3. Necessity and proportionality

- Evidence only: a card shows a clue's value only when it agrees with the viewer's clue, and says "differs" or "not shared" otherwise. We never claim anyone is who they say they are.
- Contacts are held separately from the post and revealed only to the other person after acceptance, as a snapshot. The sender's copy is made when the request is sent and is deleted as soon as the request can no longer be accepted, so a declined or lapsed request leaves no contact details behind. A copy is a point in time: a sender who edits a contact out of their post after sending does not change a request that is already pending.
- No precise location is shown; city clues use a list of places, and matching uses a radius.
- Short retention: 60 days visible, 30 days to hard delete, 12 months of inactivity, 30 days for the tombstone.
- The 18+ confirmation is recorded, not checked. The notice and terms say so, and under-18 is a report reason.
- Lawful bases: contract for running the finder, legitimate interests for safety, anti-abuse and moderation, legal obligation for rights requests.

### Restore and re-erasure

A Time Travel restore (30 days, Workers Paid) rewinds the whole database, so accounts erased after the restore point come back, tombstones written after it vanish, and sign-ins revive. The owner runbook is `docs/restore-runbook.md`: export the live tombstone table before restoring, restore, re-import the tombstones, run `POST /api/admin/re-erase` (deletes every account whose tombstone is newer than the account, repeated until it reports 0), end all sessions, and only then restore traffic. `scripts/restore-drill.sh` rehearses the export, import, integrity and count checks locally. No data leaves Cloudflare. The runbook works while the live database is still readable; a continuous erasure ledger outside the database is not built (counsel item below).

## 4. Risks and controls

| Risk | Control | Plan |
| --- | --- | --- |
| Re-identification of a poster from clues | Handles are generated, evidence-only cards, no contact before acceptance, city clues not exact | 02-04, 02-07 |
| Scraping of posts | Turnstile at sign-in, per-day card-view quota, publication delay, cursor paging with a keyed cursor, pool cap | 02-05, 02-07 |
| Harassment and impersonation | Blocks, reports, moderator hide, restore and ban, a ban that survives deletion through the keyed tombstone | 02-04, 02-08, 02-11, 02-12, 02-13 |
| Minors | 18+ confirmation before sign-in completes, server stamp, report reason, moderator ban | 02-01, 02-12 |
| Mis-sent or lost mail (wrong recipient, provider outage) | One send function, failover between Qboxmail and Cloudflare, one request email per recipient per hour, no addresses in logs | 02-02 |
| Over-collection | Fixed clue schema, length limits on notes and report details, no free analytics or ad tools | 02-04 |
| Retention drift between text and code | Notice numbers rendered from `src/config/finder.ts`, asserted by `test/legal.test.ts`, daily jobs tested | 02-06, 02-11 |
| Digest mail leaks personal detail or reaches someone who has not agreed | The mail holds a count and two links, never a name, clue, handle or location; off by default; consent time and text version recorded; opt-in re-checked at send time; a one-click `List-Unsubscribe` header and a signed link that works signed out; at most one mail a day per account; stale rows dropped after 36 hours | 02.1-14, 02.1-17, 02.1-18 |
| The export exposes a third party | Built from named columns for the signed-in account only; blocks as dates without the other id; an accepted request shows only the counterpart's contacts the counterpart chose to share, never their email; reports about the user, sessions, tokens, tombstones, mail queue, rate counters, card views and moderation audit rows are excluded; POST only, `no-store`, 3 a day, never emailed | 02.1-09 |
| A reaction or a notification identifies a person | Reactor identity is never returned; counts only; notifications hold ids and kinds and render as the handle only while the other post is visible to the viewer; both are deleted on block and ban | 02.1-08, 02.1-12 |
| A playlist link tracks or exposes a viewer | Only the 22-character id is stored and the link is rebuilt from a constant; never fetched, embedded or previewed; `noopener noreferrer` and no-referrer; shown only on cards the viewer may browse | 02.1-03, 02.1-13 |
| A restore revives an erased person | Pre-restore tombstone export, re-import, `re-erase` before traffic; drilled locally | 02.1-05 |
| Moderator access | Allowlist of moderator emails plus session, Cloudflare Access in production, alerts carry only a report id and a reason code | 02-12 |

## 5. Residual risk

A determined person can still guess who a poster is from agreeing clues, and a user can share a contact with someone who is not who they claim to be. Both are explained in the notice and terms. We rate residual risk medium and acceptable for launch only after the owner and counsel items below are closed.

## 6. Owner and counsel items

1. Controller identity: replace `{CONTROLLER}` in `src/config/site.ts`.
2. Governing law: replace `{GOVERNING_LAW}` in `src/config/legal-text.ts`.
3. Art 27 EU and UK representatives: decide whether the US operator must appoint them and appoint them.
4. Processor DPAs: sign with Cloudflare and with Qboxmail (and confirm which email provider is primary).
5. Named moderators: set the allowlist and train them on the report reasons.
6. Counsel review of the privacy notice, terms and this DPIA, then set `legal.reviewed` to true and re-pin `LEGAL_SHA256` in `scripts/check-glass-css.sh`.
7. Confirm the Workers Paid plan, so D1 Time Travel gives the 30-day backup window the notice states.
8. Privacy notice: it does not yet mention the on-device post draft (`localStorage`, cleared on sign-out and account deletion) or that a sender's contact copy is made when a request is sent (and deleted on decline or lapse). Plan 02.1-21 edited the finder set only for the 1B flows and did not reopen these two; both belong in the next reviewed text.
9. Counsel review of the 1B additions: the match-updates consent record (the model is the ICO consent-record elements and EU Art 7: what, when, text version, and the opt-out time; counsel may require more fields), and whether automated matching for the daily evaluation needs extra wording.
10. Digest sender identity: the mail carries the English non-affiliation line but no postal or controller line, because `{CONTROLLER}` is still a placeholder. Counsel decides what the mail must show; it then reuses `{CONTROLLER}`.
11. Export scope: reports other people made about the user are left out of the export (they can identify the reporter). Counsel decides whether they may be withheld, and what the email data request must then provide.
12. Erasure ledger: decide whether a continuous erasure ledger outside the database is required, or whether the pre-restore export in `docs/restore-runbook.md` is enough.
13. Admin history retention beyond the 30-day `AUDIT_DAYS`, the digest volume against the mail provider's cap, and a native-speaker review of the es and pt-BR decks (the legal text stays English).
