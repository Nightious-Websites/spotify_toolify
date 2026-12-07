# Finder data protection impact assessment

DRAFT, needs counsel review

Status: draft prepared with the finder build (phase 02). It is not legal advice and not signed off. Numbers come from `src/config/finder.ts`, which is also where the privacy notice takes them from.

## 1. Purpose and scope

The finder lets an adult post clues about an "Audio Twin" shown in their Wrapped story (city, age, star sign, listening time, join date, artists, genre, song) and a few clues about themselves. Other adults see which of their clues agree, differ or are missing with a post, and can send a request. Contact details are shared only after the post's author accepts. There is no identity verification, no Spotify login and no Spotify API.

In scope: sign-in by emailed code, posts, requests, blocks, reports, moderation, the daily retention jobs. Out of scope: the partner network (phase 3, which needs its own consent per partner and an Art 19 log) and the waitlist (covered by the privacy notice and its consent record).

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
| Provider copies | Cloudflare D1 Time Travel | Recovery | Backups age out within 30 days |

## 3. Necessity and proportionality

- Evidence only: a card shows a clue's value only when it agrees with the viewer's clue, and says "differs" or "not shared" otherwise. We never claim anyone is who they say they are.
- Contacts are held separately from the post and revealed only to the other person after acceptance, as a snapshot. The sender's copy is made when the request is sent and is deleted as soon as the request can no longer be accepted, so a declined or lapsed request leaves no contact details behind. A copy is a point in time: a sender who edits a contact out of their post after sending does not change a request that is already pending.
- No precise location is shown; city clues use a list of places, and matching uses a radius.
- Short retention: 60 days visible, 30 days to hard delete, 12 months of inactivity, 30 days for the tombstone.
- The 18+ confirmation is recorded, not checked. The notice and terms say so, and under-18 is a report reason.
- Lawful bases: contract for running the finder, legitimate interests for safety, anti-abuse and moderation, legal obligation for rights requests.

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
8. Privacy notice: it does not yet mention the on-device post draft (`localStorage`, cleared on sign-out and account deletion) or that a sender's contact copy is made when a request is sent (and deleted on decline or lapse). `src/config/legal-text.ts` is frozen for counsel; both belong in the next reviewed text.
