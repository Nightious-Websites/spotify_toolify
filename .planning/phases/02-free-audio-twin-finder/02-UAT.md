---
status: complete
phase: 02-free-audio-twin-finder
source: [02-01-SUMMARY.md, 02-02-SUMMARY.md, 02-03-SUMMARY.md, 02-04-SUMMARY.md, 02-05-SUMMARY.md, 02-06-SUMMARY.md, 02-07-SUMMARY.md, 02-08-SUMMARY.md, 02-09-SUMMARY.md, 02-10-SUMMARY.md, 02-11-SUMMARY.md, 02-12-SUMMARY.md, 02-13-SUMMARY.md, 02-14-SUMMARY.md, 02-15-SUMMARY.md, 02-16-SUMMARY.md, 02-17-SUMMARY.md, 02-18-SUMMARY.md, 02-19-SUMMARY.md, 02-20-SUMMARY.md, 02-21-SUMMARY.md, 02-22-SUMMARY.md]
started: 2026-12-08T01:54:11.796Z
updated: 2026-12-08T01:54:32.220Z
---

## Current Test

[testing complete]

## Tests

### 1. Cold Start Smoke Test
expected: Start the application from scratch with fresh local D1: migrations and city seed apply, the server boots without errors and the finder and waitlist endpoints return live data.
result: pass
source: automated
evidence: "bash scripts/smoke.sh starts wrangler dev on a fresh local D1 (SMOKE OK, 02-QUAL02-REVIEW section 1; green on HEAD 82dc554 per 02-VERIFICATION)"

### 2. Owner review: rendered finder shot set and taste calls
expected: Owner approves the impeccable shot set for every finder surface and keeps the 390 hero alignment, shared dot icons, Settings repeating the footer links, and the filter legend in Title.
result: pass
reported: "approved"
answered: 2026-12-07

### 3. Owner decision: D-14 amendment and "Usually listens" labels
expected: Post-created message no longer promises an expiry reminder email; labels ship as built (Late night, Early morning, Daytime, Evening, Other); test/finder-copy.test.ts pins the wording.
result: pass
reported: "approved"
answered: 2026-12-07

### 4. iPhone / WebKit device check
expected: On a real iPhone at http://10.0.10.212:4323/finder the city typeahead suggests and selects, the OTP code autofills, and the report/block/request dialogs open modally with the scroll guard holding the page behind them.
result: pass
reported: "looks good!"
answered: 2026-12-07

### 5. Counsel review of privacy and terms text (LEGAL-01)
expected: Counsel and owner reconcile the six privacy-text mismatches (02-QUAL02-REVIEW section 6), fill {CONTROLLER} and {GOVERNING_LAW}, set legal.reviewed and re-pin LEGAL_SHA256.
result: skipped
reason: "Deferred follow-up: owner deploy stop, not a phase gap. Counsel review, the six section-6 mismatches, {CONTROLLER} and {GOVERNING_LAW}; scripts/check-predeploy.sh exits non-zero on them by design, so nothing ships until done"

### 6. Owner deploy stops before release
expected: Owner completes every deploy stop and scripts/check-predeploy.sh then exits 0.
result: skipped
reason: "Deferred follow-up: owner deploy stops, not phase gaps. Real mail sender; production Turnstile keys; wrangler login, D1, secrets and Workers Paid; WAF rules and budget alerts; moderators and Cloudflare Access; trademark, domain, legal entity and art licences. Blocked at release by scripts/check-predeploy.sh"

### 7. 02-16 Worker platform rails
expected: Finder and admin routes answer Cache-Control: private, no-store and noindex; SSR security headers match public/_headers; the cron dispatcher runs each job in isolation.
result: pass
source: automated
evidence: "legacy SUMMARY (no coverage block); smoke.sh header-mirror check, test/http.test.ts, test/cron.test.ts pass (467/467 at 82dc554)"

### 8. 02-01 D1: Emailed 6-digit code signs a visitor in; the session cookie is HttpOnly, SameSite=Lax, __S
expected: Emailed 6-digit code signs a visitor in; the session cookie is HttpOnly, SameSite=Lax, __Secure- prefixed on https
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-01-SUMMARY.md

### 9. 02-01 D2: Wrapper refuses before Better Auth runs: unlisted paths, wrong type, 18+ not exactly true,
expected: Wrapper refuses before Better Auth runs: unlisted paths, wrong type, 18+ not exactly true, bad body, failed Turnstile
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-01-SUMMARY.md

### 10. 02-01 D3: 18+ stamp is server time on create; a client timestamp is ignored
expected: 18+ stamp is server time on create; a client timestamp is ignored
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-01-SUMMARY.md

### 11. 02-01 D4: Attempt cap, replay, concurrency, enumeration safety, schema parity, non-blocking send
expected: Attempt cap, replay, concurrency, enumeration safety, schema parity, non-blocking send
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-01-SUMMARY.md

### 12. 02-01 D5: Signed-in settings page, signed-out redirect, header parity, form sign-out, bundle tripwir
expected: Signed-in settings page, signed-out redirect, header parity, form sign-out, bundle tripwire
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-01-SUMMARY.md

### 13. 02-01 D6: Package legitimacy: pinned versions, integrity, release age, no postinstall, signatures
expected: Package legitimacy: pinned versions, integrity, release age, no postinstall, signatures
result: pass
source: automated
coverage_id: D6
coverage_summary: 02-01-SUMMARY.md

### 14. 02-02 D1: sendMail delivers through MAIL_PRIMARY and fails over to MAIL_FALLBACK on 429, 5xx, timeou
expected: sendMail delivers through MAIL_PRIMARY and fails over to MAIL_FALLBACK on 429, 5xx, timeout, network error, E_DAILY_LIMIT_EXCEEDED and E_RATE_LIMIT_EXCEEDED, never on a 4xx or E_RECIPIENT_SUPPRESSED
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-02-SUMMARY.md

### 15. 02-02 D2: qbox request shape (Bearer, messages array, text_body, 10 s timeout, 202 accepted) and cf 
expected: qbox request shape (Bearer, messages array, text_body, 10 s timeout, 202 accepted) and cf binding call
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-02-SUMMARY.md

### 16. 02-02 D3: OTP send refused with 429 after the IP burst, inside the 60 s email cooldown, past 5 per e
expected: OTP send refused with 429 after the IP burst, inside the 60 s email cooldown, past 5 per email or 20 per IP bucket per hour; 503 send_busy at the global ceiling; none of these reach Turnstile or Better Auth
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-02-SUMMARY.md

### 17. 02-02 D4: After 10 failed codes for one email in an hour verify is 429 before Better Auth runs
expected: After 10 failed codes for one email in an hour verify is 429 before Better Auth runs
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-02-SUMMARY.md

### 18. 02-02 D5: Counter keys are HMAC digests, never a raw email or IP
expected: Counter keys are HMAC digests, never a raw email or IP
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-02-SUMMARY.md

### 19. 02-02 D6: README documents the low, base and spike mail and cost model and every mail owner stop
expected: README documents the low, base and spike mail and cost model and every mail owner stop
result: skipped
coverage_id: D6
reason: "Deferred follow-up: owner deploy stop, not a phase gap. Cost and mail figures are re-checked by the owner at the mail sender / credentials stop; scripts/check-predeploy.sh blocks release while MAIL_PRIMARY/MAIL_FALLBACK are stub"

### 20. 02-03 D1: A visitor signs in with an emailed 6-digit code in a real browser, by mouse and by keyboar
expected: A visitor signs in with an emailed 6-digit code in a real browser, by mouse and by keyboard only, and lands on the page named by a safe next
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-03-SUMMARY.md

### 21. 02-03 D2: Client validation sends nothing for an empty form, an email without the 18+ box, a ticked 
expected: Client validation sends nothing for an empty form, an email without the 18+ box, a ticked box without an email or a malformed address; each failure shows its named copy in its slot
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-03-SUMMARY.md

### 22. 02-03 D3: Redirect allowlist: next is honoured only for internal /finder and /admin paths; //host, s
expected: Redirect allowlist: next is honoured only for internal /finder and /admin paths; //host, scheme, backslash and javascript: values land on the default
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-03-SUMMARY.md

### 23. 02-03 D4: Sign-in page structure: one h1, non-affiliation footer, noindex, one Turnstile script, no 
expected: Sign-in page structure: one h1, non-affiliation footer, noindex, one Turnstile script, no data-form attribute, no inline style or script, status copy by key
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-03-SUMMARY.md

### 24. 02-03 D5: axe reports no serious or critical violation on sign-in step 1, step 2 and settings in the
expected: axe reports no serious or critical violation on sign-in step 1, step 2 and settings in the shell
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-03-SUMMARY.md

### 25. 02-03 D7: Sign-in art within the route budget: ev-exhibit, ev2-tile-a, sw-echo (54 KB of 150 KB), ar
expected: Sign-in art within the route budget: ev-exhibit, ev2-tile-a, sw-echo (54 KB of 150 KB), art-crops --check and --self-check pass
result: pass
source: automated
coverage_id: D7
coverage_summary: 02-03-SUMMARY.md

### 26. 02-03 D6: Sub-nav: four 48px chips, two rows at 320px with a two-digit badge, no overflow; aria-curr
expected: Sub-nav: four 48px chips, two rows at 320px with a two-digit badge, no overflow; aria-current on the current page
result: pass
coverage_id: D6
coverage_summary: 02-03-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved; Owner reply \"looks good!\" (2026-12-07): iPhone/WebKit check on http://10.0.10.212:4323/finder (city typeahead, OTP autofill, dialogs with the scroll guard) passed"

### 27. 02-04 D1: A signed-in adult creates one post behind Turnstile; stored with season 2026, schema versi
expected: A signed-in adult creates one post behind Turnstile; stored with season 2026, schema version 1, published 10 minutes later, expiring 60 days later, optional fields NULL
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-04-SUMMARY.md

### 28. 02-04 D2: Field validation with named codes: countries, city id from another country, joined pair, l
expected: Field validation with named codes: countries, city id from another country, joined pair, listens other, ages, contacts, lengths; nothing written on rejection
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-04-SUMMARY.md

### 29. 02-04 D3: One post per season: 409 while live, in-batch renewal after expiry, edit never moves publi
expected: One post per season: 409 while live, in-batch renewal after expiry, edit never moves published_at or expires_at, 404 on expired or missing, delete removes contacts and keeps connections
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-04-SUMMARY.md

### 30. 02-04 D4: Write limits: POST_WRITE burst on all three methods and 3 creates per user per UTC day
expected: Write limits: POST_WRITE burst on all three methods and 3 creates per user per UTC day
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-04-SUMMARY.md

### 31. 02-04 D5: No brand mark in any table, column, index or handle word; 12 STRICT tables; handles use ge
expected: No brand mark in any table, column, index or handle word; 12 STRICT tables; handles use getRandomValues
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-04-SUMMARY.md

### 32. 02-04 D6: FIND-04 (playlist link and emoji reactions) recorded as slice 1B, not built
expected: FIND-04 (playlist link and emoji reactions) recorded as slice 1B, not built
result: skipped
coverage_id: D6
reason: "Deferred follow-up: FIND-04 (playlist link and reactions) is slice 1B by design (ROADMAP Phase 2 goal); nothing in 1A builds it"

### 33. 02-05 D1: Reproducible GeoNames seed: 34,267 rows load into local D1 and a prefix lookup returns Bar
expected: Reproducible GeoNames seed: 34,267 rows load into local D1 and a prefix lookup returns Barcelona
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-05-SUMMARY.md

### 34. 02-05 D2: Accent- and case-insensitive prefix search capped at 8 by population; Python and TS normal
expected: Accent- and case-insensitive prefix search capped at 8 by population; Python and TS normalise identically
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-05-SUMMARY.md

### 35. 02-05 D3: Public /api/finder/cities validates cc, returns [] for short q, attribution in README
expected: Public /api/finder/cities validates cc, returns [] for short q, attribution in README
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-05-SUMMARY.md

### 36. 02-05 D4: Exact D1 counters: max calls per window, parallel edge admits exactly one, HMAC-keyed coun
expected: Exact D1 counters: max calls per window, parallel edge admits exactly one, HMAC-keyed counter keys
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-05-SUMMARY.md

### 37. 02-06 D2: Consent version bumped, waitlist consent and error wording unchanged, drafts stay drafts
expected: Consent version bumped, waitlist consent and error wording unchanged, drafts stay drafts
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-06-SUMMARY.md

### 38. 02-06 D3: Rule 9 keeps form.ts and _headers frozen and pins legal-text.ts by sha256
expected: Rule 9 keeps form.ts and _headers frozen and pins legal-text.ts by sha256
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-06-SUMMARY.md

### 39. 02-06 D5: Phase 02 copy-freeze baseline recorded; the previous baseline differs only on /privacy and
expected: Phase 02 copy-freeze baseline recorded; the previous baseline differs only on /privacy and /terms
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-06-SUMMARY.md

### 40. 02-06 D1: Built /privacy and /terms describe the finder (data, bases, processors, transfers, retenti
expected: Built /privacy and /terms describe the finder (data, bases, processors, transfers, retention, rights, cookie, terms) with numbers taken from finder.ts
result: skipped
coverage_id: D1
reason: "Deferred follow-up: owner deploy stop, not a phase gap. LEGAL-01 counsel review (02-QUAL02-REVIEW section 6); release is blocked by scripts/check-predeploy.sh until counsel signs off"

### 41. 02-06 D4: DPIA draft with owner and counsel items; DATA-01 says 30 days
expected: DPIA draft with owner and counsel items; DATA-01 says 30 days
result: skipped
coverage_id: D4
reason: "Deferred follow-up: owner deploy stop, not a phase gap. LEGAL-01 counsel review (02-QUAL02-REVIEW section 6); release is blocked by scripts/check-predeploy.sh until counsel signs off (DPIA)"

### 42. 02-07 D1: A conflicting clue value is absent from the whole feed page (JSON), and its row is differs
expected: A conflicting clue value is absent from the whole feed page (JSON), and its row is differs with no value key
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-07-SUMMARY.md

### 43. 02-07 D2: Feed ranking is tier, score, newest, id from a pool excluding other seasons, blocked, expi
expected: Feed ranking is tier, score, newest, id from a pool excluding other seasons, blocked, expired and other countries; cards show city and country and carry no totals
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-07-SUMMARY.md

### 44. 02-07 D3: Paging is signed: 20-card pages without duplicates, tampered, malformed or foreign cursors
expected: Paging is signed: 20-card pages without duplicates, tampered, malformed or foreign cursors return page 1
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-07-SUMMARY.md

### 45. 02-07 D4: Filter cap of 60 per hour and 300 distinct cards per day are exact; three quota days withi
expected: Filter cap of 60 per hour and 300 distinct cards per day are exact; three quota days within seven file one open scraping report
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-07-SUMMARY.md

### 46. 02-07 D5: Preview returns at most 3 cards with only handle and postedHoursAgo, none when nothing is 
expected: Preview returns at most 3 cards with only handle and postedHoursAgo, none when nothing is live
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-07-SUMMARY.md

### 47. 02-07 D6: Copy never claims identity or reciprocity beyond the evidence (this plan emits data only; 
expected: Copy never claims identity or reciprocity beyond the evidence (this plan emits data only; wording is 02-10)
result: pass
coverage_id: D6
coverage_summary: 02-07-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved (finder copy, incl. D-14 amendment)"

### 48. 02-08 D1: A signed-in user with a live post and a chosen contact sends a request with a note of up t
expected: A signed-in user with a live post and a chosen contact sends a request with a note of up to 280 characters; the sender's contacts are snapshotted at request time
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-08-SUMMARY.md

### 49. 02-08 D2: Only the recipient decides; concurrent accept and decline give exactly one winner; recipie
expected: Only the recipient decides; concurrent accept and decline give exactly one winner; recipient contacts exist only if accept won; the loser gets action_failed
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-08-SUMMARY.md

### 50. 02-08 D3: After accept each side sees exactly the other side's snapshot, unchanged by later post edi
expected: After accept each side sees exactly the other side's snapshot, unchanged by later post edits; a stranger sees nothing
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-08-SUMMARY.md

### 51. 02-08 D4: No re-request after a decline (from either side) and no hint of why; request_already while
expected: No re-request after a decline (from either side) and no hint of why; request_already while pending or accepted
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-08-SUMMARY.md

### 52. 02-08 D5: Request mail is one per recipient per hour (dedupe key plus 60-minute spacing, queued rows
expected: Request mail is one per recipient per hour (dedupe key plus 60-minute spacing, queued rows folded) and carries no handle, note, clue or sender address
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-08-SUMMARY.md

### 53. 02-08 D6: pendingCount counts pending incoming requests from senders who are not blocked or banned; 
expected: pendingCount counts pending incoming requests from senders who are not blocked or banned; the inbox returns view models for pending, accepted and declined
result: pass
source: automated
coverage_id: D6
coverage_summary: 02-08-SUMMARY.md

### 54. 02-08 D7: Accept and decline work as plain form posts that redirect 303 to /finder/requests
expected: Accept and decline work as plain form posts that redirect 303 to /finder/requests
result: pass
source: automated
coverage_id: D7
coverage_summary: 02-08-SUMMARY.md

### 55. 02-08 D8: Outbox drain retry and addressing: deleted recipients done unsent, attempts increment and 
expected: Outbox drain retry and addressing: deleted recipients done unsent, attempts increment and stop at 5, operator rows to the legal address, moderator rows to each MODERATOR_EMAILS address with id and reason code only
result: pass
source: automated
coverage_id: D8
coverage_summary: 02-08-SUMMARY.md

### 56. 02-09 D1: A signed-in user publishes a post from the browser: countries, typeahead or free-text city
expected: A signed-in user publishes a post from the browser: countries, typeahead or free-text city, contact, Turnstile; success panel with focus on its heading; the page is then the edit form
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-09-SUMMARY.md

### 57. 02-09 D2: City typeahead: no request before a country, one request per pause, aborted request leaves
expected: City typeahead: no request before a country, one request per pause, aborted request leaves no stale options, exact match sets the id, free text and failed suggestions announced on blur
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-09-SUMMARY.md

### 58. 02-09 D3: Failed submit shows the error summary with one link per invalid field and focus on it
expected: Failed submit shows the error summary with one link per invalid field and focus on it
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-09-SUMMARY.md

### 59. 02-09 D4: Edit prefilled by the server with the expiry caption, optional clues with a live count, Sa
expected: Edit prefilled by the server with the expiry caption, optional clues with a live count, Save announces Changes saved with focus on Save, delete through a native dialog with initial focus on Keep my post, Esc returns focus to the trigger
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-09-SUMMARY.md

### 60. 02-09 D5: axe reports no serious or critical violation on the create and edit pages
expected: axe reports no serious or critical violation on the create and edit pages
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-09-SUMMARY.md

### 61. 02-09 D6: Look of the editor (case panels, select chevron, summary tile, dialog), 320px, 400% zoom, 
expected: Look of the editor (case panels, select chevron, summary tile, dialog), 320px, 400% zoom, forced colours, iOS WebKit datalist and dialog
result: pass
coverage_id: D6
coverage_summary: 02-09-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved; Owner reply \"looks good!\" (2026-12-07): iPhone/WebKit check on http://10.0.10.212:4323/finder (city typeahead, OTP autofill, dialogs with the scroll guard) passed"

### 62. 02-10 D1: A viewer with a post sees ranked evidence cards (mutual first), the badge, location row, p
expected: A viewer with a post sees ranked evidence cards (mutual first), the badge, location row, pips, details; the feed state is server-rendered
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-10-SUMMARY.md

### 63. 02-10 D2: A seeded conflicting sentinel value is absent from the HTML and from every attribute for a
expected: A seeded conflicting sentinel value is absent from the HTML and from every attribute for a viewer with a post
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-10-SUMMARY.md

### 64. 02-10 D3: Filters (GET, never auto-submit), 20 then 5 paging with no repeats, tampered cursor return
expected: Filters (GET, never auto-submit), 20 then 5 paging with no repeats, tampered cursor returns page 1, no totals, no sideways scroll at 320px
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-10-SUMMARY.md

### 65. 02-10 D4: Daily quota tile, filter caption at 10 or fewer, inline alert at the hourly cap
expected: Daily quota tile, filter caption at 10 or fewer, inline alert at the hourly cap
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-10-SUMMARY.md

### 66. 02-10 D5: axe reports no serious or critical violation on the feed (details open), end, filtered, fi
expected: axe reports no serious or critical violation on the feed (details open), end, filtered, filtered-empty, quota and cap states
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-10-SUMMARY.md

### 67. 02-10 D6: A signed-in viewer without a post lands on /finder/post; with one on /finder; a safe next 
expected: A signed-in viewer without a post lands on /finder/post; with one on /finder; a safe next wins
result: pass
source: automated
coverage_id: D6
coverage_summary: 02-10-SUMMARY.md

### 68. 02-10 D7: Look of the card and feed (tint, pips, redaction bar, spacing), no shaming or urgency lang
expected: Look of the card and feed (tint, pips, redaction bar, spacing), no shaming or urgency language in quota states
result: pass
coverage_id: D7
coverage_summary: 02-10-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved"

### 69. 02-11 D1: A signed-in user deletes their account from settings; no row in any table references them 
expected: A signed-in user deletes their account from settings; no row in any table references them and only the keyed tombstone (banned if they were) remains; repeat is ok and the cookies are cleared
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-11-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 70. 02-11 D2: Request my data records a data_request and one address-free operator outbox row, once per 
expected: Request my data records a data_request and one address-free operator outbox row, once per user per day, as a plain form post
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-11-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 71. 02-11 D3: Every retention window the privacy text quotes (post +30 days, tombstone 30, inactivity 12
expected: Every retention window the privacy text quotes (post +30 days, tombstone 30, inactivity 12 months, counters 8, card views 2, sent mail 7, sessions) is enforced by a bounded, boundary-tested job
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-11-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 72. 02-11 D4: The */5 cron drains the outbox, the 03:17 cron runs the four jobs in order, and one throwi
expected: The */5 cron drains the outbox, the 03:17 cron runs the four jobs in order, and one throwing job does not stop the next
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-11-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 73. 02-11 D5: Settings panels read well on a phone and the danger tile and dialog look right
expected: Settings panels read well on a phone and the danger tile and dialog look right
result: pass
coverage_id: D5
coverage_summary: 02-11-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved"

### 74. 02-12 D1: A moderator hides a reported post with one action: it leaves the feed and the preview at o
expected: A moderator hides a reported post with one action: it leaves the feed and the preview at once, the report is resolved with the moderator's address and time, one audit row is written, and the reporter gets one review-complete mail
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-12-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 75. 02-12 D2: /admin/reports and its endpoint answer 404 (site 404 page, empty 404) to signed-out visito
expected: /admin/reports and its endpoint answer 404 (site 404 page, empty 404) to signed-out visitors and non-moderators, with the allowlist compared case-insensitively after NFKC; the page shows no @ and renders script-tag details as inert text
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-12-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 76. 02-12 D3: Ban stamps account_state.banned_at, deletes every session of the person, hides their post 
expected: Ban stamps account_state.banned_at, deletes every session of the person, hides their post and audits; the old cookie is signed out on the next request. Restore, dismiss and a system scraping flag behave as planned (no review mail for scraping)
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-12-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 77. 02-12 D4: A send for a banned account's address, or an address whose tombstone is banned, returns th
expected: A send for a banned account's address, or an address whose tombstone is banned, returns the same bytes as a normal send, sends no mail and never calls Better Auth; an unbanned tombstone sends normally
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-12-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 78. 02-12 D5: Audit rows lose the id and address of a deleted account (replaced by the keyed hash) and a
expected: Audit rows lose the id and address of a deleted account (replaced by the keyed hash) and are purged at the 30 day window
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-12-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 79. 02-12 D6: A 500-character detail and a long free-text clue wrap inside the moderator tile at 320px a
expected: A 500-character detail and a long free-text clue wrap inside the moderator tile at 320px and 400% zoom without clipping
result: pass
coverage_id: D6
coverage_summary: 02-12-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved"

### 80. 02-13 D1: From a feed card a user opens the request dialog by keyboard (focus in the note, handle in
expected: From a feed card a user opens the request dialog by keyboard (focus in the note, handle in the h2, only their own chosen contacts listed), sends with a note, and sees Request sent on the card, the announcement and focus on the status region
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-13-SUMMARY.md

### 81. 02-13 D2: Requests inbox: tabs with aria-current, incoming pending rows with Accept request and Decl
expected: Requests inbox: tabs with aria-current, incoming pending rows with Accept request and Decline request as plain POST forms (working without script), accepted rows with Their details (email as mailto), nothing of the sender's contacts before accept, No longer available rows
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-13-SUMMARY.md

### 82. 02-13 D3: Cards reflect an existing connection in either direction: Request sent, Connected, Request
expected: Cards reflect an existing connection in either direction: Request sent, Connected, Request declined, They sent you a request with Review request
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-13-SUMMARY.md

### 83. 02-13 D4: The pending incoming count is a badge on Requests for every signed-in finder page, two dig
expected: The pending incoming count is a badge on Requests for every signed-in finder page, two digits included
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-13-SUMMARY.md

### 84. 02-13 D5: Report needs one of five reasons, keeps the card with an inline note; Block has Keep them 
expected: Report needs one of five reasons, keeps the card with an inline note; Block has Keep them unblocked as initial focus and says there is no unblock; success removes the card or row, announces and focuses the status region; details are gone from the DOM and after a reload
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-13-SUMMARY.md

### 85. 02-13 D6: Dialogs scroll inside themselves at 320x568 and 320x300 and the page behind holds when the
expected: Dialogs scroll inside themselves at 320x568 and 320x300 and the page behind holds when the dialog overflows; four chips with a two-digit badge wrap to two 48px rows at 320px; axe clean with each dialog open and in forced colours
result: pass
source: automated
coverage_id: D6
coverage_summary: 02-13-SUMMARY.md

### 86. 02-13 D7: Visual quality of the dialogs and the inbox against the Operate design (Impeccable shape, 
expected: Visual quality of the dialogs and the inbox against the Operate design (Impeccable shape, critique, audit and the shot review)
result: pass
coverage_id: D7
coverage_summary: 02-13-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved"

### 87. 02-14 D1: smoke.sh checks every finder route signed out and signed in (status, redirects, one h1, fo
expected: smoke.sh checks every finder route signed out and signed in (status, redirects, one h1, footer line, noindex rule, no data-form, no style attribute, no executable inline script, five headers, private no-store) plus the sign-in page section
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-14-SUMMARY.md

### 88. 02-14 D2: Conflicting sentinel absent from every byte served to the viewer; no list or export endpoi
expected: Conflicting sentinel absent from every byte served to the viewer; no list or export endpoint; /admin/reports 404 for a non-moderator; no posts SQL outside src/lib/dal/
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-14-SUMMARY.md

### 89. 02-14 D3: glass-suite wave B renders finder routes (signed out and signed in) for layout, contrast a
expected: glass-suite wave B renders finder routes (signed out and signed in) for layout, contrast and scroll, and stripes signed-out /finder and /finder/sign-in with at least 3 art families
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-14-SUMMARY.md

### 90. 02-14 D4: check-glass-css.sh requires the finder vocabulary and enforces the three UI-SPEC gate rule
expected: check-glass-css.sh requires the finder vocabulary and enforces the three UI-SPEC gate rules
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-14-SUMMARY.md

### 91. 02-14 D5: Every finder route and state: axe clean in four modes at 390x844 and 1280x900, 48px target
expected: Every finder route and state: axe clean in four modes at 390x844 and 1280x900, 48px targets, keyboard reach with visible focus, no animation under reduced motion, no sideways scroll or clipping at eight widths including 320
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-14-SUMMARY.md

### 92. 02-14 D6: Sub-nav, card header and card footer wrap with no clipping or overlap at 320x844 and at 40
expected: Sub-nav, card header and card footer wrap with no clipping or overlap at 320x844 and at 400% zoom
result: pass
coverage_id: D6
coverage_summary: 02-14-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved"

### 93. 02-15 D1: Every phase-close gate passes in one run on the final tree; check-predeploy.sh still fails
expected: Every phase-close gate passes in one run on the final tree; check-predeploy.sh still fails by design (MAIL_PRIMARY and MAIL_FALLBACK are stub)
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-15-SUMMARY.md

### 94. 02-15 D2: Impeccable P0 and P1 findings on the finder surfaces fixed or recorded; polish and harden 
expected: Impeccable P0 and P1 findings on the finder surfaces fixed or recorded; polish and harden applied before the owner review
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-15-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 95. 02-15 D3: QUAL-02 record covers licences, platform terms, content rights, privacy, abuse prevention 
expected: QUAL-02 record covers licences, platform terms, content rights, privacy, abuse prevention and owner stops
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-15-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 96. 02-15 D4: Owner approved the impeccable shot set for every finder surface
expected: Owner approved the impeccable shot set for every finder surface
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-15-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 97. 02-17 D1: Finder, admin and mail copy deck externalised in site.ts with finder routes and the D-14 a
expected: Finder, admin and mail copy deck externalised in site.ts with finder routes and the D-14 amendment
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-17-SUMMARY.md

### 98. 02-17 D2: Brand Rule D catches NFKC and fullwidth spellings; output is sorted
expected: Brand Rule D catches NFKC and fullwidth spellings; output is sorted
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-17-SUMMARY.md

### 99. 02-17 D3: Predeploy refuses stub mail sender and non-production auth URL; typegen covers finder secr
expected: Predeploy refuses stub mail sender and non-production auth URL; typegen covers finder secrets
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-17-SUMMARY.md

### 100. 02-17 D4: Copy wording matches the UI-SPEC and the D-14 amendment reads right to the owner
expected: Copy wording matches the UI-SPEC and the D-14 amendment reads right to the owner
result: pass
coverage_id: D4
coverage_summary: 02-17-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): D-14 amendment and copy wording approved"

### 101. 02-18 D1: One live predicate excludes expired, unpublished, hidden, other-season, banned-owner, bloc
expected: One live predicate excludes expired, unpublished, hidden, other-season, banned-owner, blocked (both directions) and the viewer's own posts
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-18-SUMMARY.md

### 102. 02-18 D2: Read-time expiry and publication delay are applied by the predicate
expected: Read-time expiry and publication delay are applied by the predicate
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-18-SUMMARY.md

### 103. 02-18 D3: A banned account is signed out at the middleware; last_seen_day is stamped at most once a 
expected: A banned account is signed out at the middleware; last_seen_day is stamped at most once a day
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-18-SUMMARY.md

### 104. 02-18 D4: No SQL against posts outside src/lib/dal/
expected: No SQL against posts outside src/lib/dal/
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-18-SUMMARY.md

### 105. 02-19 D1: City agreement boundary: Barcelona to Badalona 10.0 km agrees; 60.0 km agrees; 60.1 km doe
expected: City agreement boundary: Barcelona to Badalona 10.0 km agrees; 60.0 km agrees; 60.1 km does not; default radius equals CITY_RADIUS_KM
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-19-SUMMARY.md

### 106. 02-19 D2: Same geoname id agrees without coordinates; free text agrees only with equal NFKD/accent/c
expected: Same geoname id agrees without coordinates; free text agrees only with equal NFKD/accent/case-normalised free text, never with a GeoNames city
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-19-SUMMARY.md

### 107. 02-19 D3: Tiers (mutual, one-way, country only), clue statuses, and the total order tier, score, new
expected: Tiers (mutual, one-way, country only), clue statuses, and the total order tier, score, newest, id
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-19-SUMMARY.md

### 108. 02-19 D4: Scorer handles 20,000 fixtures with a median far under 250 ms
expected: Scorer handles 20,000 fixtures with a median far under 250 ms
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-19-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 109. 02-20 D1: A user reports a post or connection with one of five reasons and up to 500 characters; the
expected: A user reports a post or connection with one of five reasons and up to 500 characters; the row holds the keyed hash of the reported address and never the address; 11th report in a day and the REPORT_WRITE burst answer 429
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-20-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 110. 02-20 D2: Moderators get one Discord call (body keys content and allowed_mentions only) and one mode
expected: Moderators get one Discord call (body keys content and allowed_mentions only) and one moderator_alert outbox mail, both carrying only the report id and reason code; with the webhook unset the report still succeeds and alert:discord-unconfigured is logged
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-20-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 111. 02-20 D3: Blocking removes the pair's connection and contacts at once, hides each side from the othe
expected: Blocking removes the pair's connection and contacts at once, hides each side from the other in the feed and for requests, is idempotent, and has no unblock
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-20-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 112. 02-20 D4: A deleted account leaves only reason and keyed hash on reports; purgeReports removes them 
expected: A deleted account leaves only reason and keyed hash on reports; purgeReports removes them at the tombstone window
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-20-SUMMARY.md
evidence: "coverage block is schema-malformed (non-canonical verification kind or missing rationale); every verification ref records status pass and the verifier re-ran the suite 467/467 at 82dc554 (02-VERIFICATION truths 1-5)"

### 113. 02-21 D1: A reload restores location and clue fields with a notice and Clear draft, never contacts; 
expected: A reload restores location and clue fields with a notice and Clear draft, never contacts; publish clears the key; a malformed value is removed silently
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-21-SUMMARY.md

### 114. 02-21 D2: /finder/post never scrolls sideways at 320x568 and 400% zoom (create, error summary, 80-ch
expected: /finder/post never scrolls sideways at 320x568 and 400% zoom (create, error summary, 80-character city and clue, edit); the delete dialog fits, scrolls inside itself at 400% zoom and the page behind holds
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-21-SUMMARY.md

### 115. 02-21 D3: axe reports no serious or critical issue on create, create with errors and edit with force
expected: axe reports no serious or critical issue on create, create with errors and edit with forced colours and reduced motion on
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-21-SUMMARY.md

### 116. 02-21 D4: Look of the restored notice, Clear draft and the caption at 320, 390, 1440 and in forced c
expected: Look of the restored notice, Clear draft and the caption at 320, 390, 1440 and in forced colours; iOS WebKit behaviour; dialog with the on-screen keyboard open
result: pass
coverage_id: D4
coverage_summary: 02-21-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved; Owner reply \"looks good!\" (2026-12-07): iPhone/WebKit check on http://10.0.10.212:4323/finder (city typeahead, OTP autofill, dialogs with the scroll guard) passed"

### 117. 02-22 D1: Signed-out /finder shows exactly three concealed cards (or fewer, or the empty tile) holdi
expected: Signed-out /finder shows exactly three concealed cards (or fewer, or the empty tile) holding only a handle, a posted line, fixed labels and the lock line
result: pass
source: automated
coverage_id: D1
coverage_summary: 02-22-SUMMARY.md

### 118. 02-22 D2: No seeded city, genre, song, artist or contact value reaches the HTML, any attribute or th
expected: No seeded city, genre, song, artist or contact value reaches the HTML, any attribute or the visible text of the preview or the gate (D-09)
result: pass
source: automated
coverage_id: D2
coverage_summary: 02-22-SUMMARY.md

### 119. 02-22 D3: The preview is indexable (canonical link, no noindex meta or header); the gate is noindex 
expected: The preview is indexable (canonical link, no noindex meta or header); the gate is noindex and no-store
result: pass
source: automated
coverage_id: D3
coverage_summary: 02-22-SUMMARY.md

### 120. 02-22 D4: Signed in without a live post, /finder is the gate (no-post and expired) with the post CTA
expected: Signed in without a live post, /finder is the gate (no-post and expired) with the post CTA, four sub-nav links, the same concealed cards and no feed
result: pass
source: automated
coverage_id: D4
coverage_summary: 02-22-SUMMARY.md

### 121. 02-22 D5: D-24 motion: nothing runs under reduced motion; with motion on the h1, header plate, LCP i
expected: D-24 motion: nothing runs under reduced motion; with motion on the h1, header plate, LCP image, glass panel and their ancestors never animate and nothing loops
result: pass
source: automated
coverage_id: D5
coverage_summary: 02-22-SUMMARY.md

### 122. 02-22 D6: Home page on <Sprite />, keyframes in global.css, visible text unchanged, static pages unh
expected: Home page on <Sprite />, keyframes in global.css, visible text unchanged, static pages unharmed
result: pass
source: automated
coverage_id: D6
coverage_summary: 02-22-SUMMARY.md

### 123. 02-22 D7: Planned crops: six, each once, six families, 108 KB of the 150 KB route budget; layout-str
expected: Planned crops: six, each once, six families, 108 KB of the 150 KB route budget; layout-stripes (families 3) and glass-layout on /finder
result: pass
source: automated
coverage_id: D7
coverage_summary: 02-22-SUMMARY.md

### 124. 02-22 D8: Look and persuasion of the preview and gate (hierarchy, card art, ember band, tone) at 144
expected: Look and persuasion of the preview and gate (hierarchy, card art, ember band, tone) at 1440, 390 and 320
result: pass
coverage_id: D8
coverage_summary: 02-22-SUMMARY.md
evidence: "Owner reply \"approved\" (2026-12-07): rendered finder shot set approved"

## Summary

total: 124
passed: 118
issues: 0
pending: 0
skipped: 6
blocked: 0

## Gaps

[none]

## Deferred Follow-Ups

- test: 5
  idea: "Owner deploy stop: LEGAL-01 counsel review and the six privacy-text mismatches (02-QUAL02-REVIEW section 6); fill {CONTROLLER} and {GOVERNING_LAW}. Blocked at release by scripts/check-predeploy.sh."
  deferred_at: 2026-12-07
- test: 6
  idea: "Owner deploy stops: real mail sender; production Turnstile keys; wrangler login, D1, secrets and Workers Paid; WAF rules and budget alerts; moderators and Cloudflare Access; trademark, domain, legal entity and art licences. Blocked at release by scripts/check-predeploy.sh."
  deferred_at: 2026-12-07
- test: 19
  idea: "owner deploy stop, not a phase gap. Cost and mail figures are re-checked by the owner at the mail sender / credentials stop; scripts/check-predeploy.sh blocks release while MAIL_PRIMARY/MAIL_FALLBACK are stub"
  deferred_at: 2026-12-07
- test: 32
  idea: "FIND-04 (playlist link and reactions) is slice 1B by design (ROADMAP Phase 2 goal); nothing in 1A builds it"
  deferred_at: 2026-12-07
- test: 40
  idea: "owner deploy stop, not a phase gap. LEGAL-01 counsel review (02-QUAL02-REVIEW section 6); release is blocked by scripts/check-predeploy.sh until counsel signs off"
  deferred_at: 2026-12-07
- test: 41
  idea: "owner deploy stop, not a phase gap. LEGAL-01 counsel review (02-QUAL02-REVIEW section 6); release is blocked by scripts/check-predeploy.sh until counsel signs off (DPIA)"
  deferred_at: 2026-12-07

## Owner Deploy Stops (known, not verification gaps)

Same shape as Phase 1 (01-VERIFICATION "Owner deploy blockers") and 01.2 ("Not gaps: deploy blockers"). Each stop needs the owner's accounts, money or legal decisions; `scripts/check-predeploy.sh` exits non-zero until they are done, so nothing can ship meanwhile.

- LEGAL-01 counsel review and the six privacy-text mismatches in 02-QUAL02-REVIEW.md section 6
- `{CONTROLLER}` and `{GOVERNING_LAW}`
- a real mail sender (MAIL_PRIMARY / MAIL_FALLBACK are stub)
- production Turnstile keys
- wrangler login, D1, secrets and Workers Paid
- WAF rules and budget alerts
- moderators and Cloudflare Access on /admin/*
- trademark, domain, legal entity and art licences

Promotion to a ROADMAP backlog phase: not taken (kept here). These are release stops guarded by check-predeploy.sh, not future build work.

## Notes

- Owner answers were relayed verbatim by the orchestrator on 2026-12-07: "approved" (shot set, D-14 amendment, "Usually listens" labels as built, four taste calls kept) and "looks good!" (iPhone/WebKit).
- Coverage blocks with schema errors (recorded as automated passes on their passing refs; fix the SUMMARY kinds if they are ever re-classified):
  - 02-11 D1: invalid_kind (verification[0].kind)
  - 02-11 D2: invalid_kind (verification[0].kind)
  - 02-11 D3: invalid_kind (verification[0].kind)
  - 02-11 D4: invalid_kind (verification[0].kind)
  - 02-12 D1: invalid_kind (verification[0].kind)
  - 02-12 D2: invalid_kind (verification[0].kind)
  - 02-12 D3: invalid_kind (verification[0].kind)
  - 02-12 D4: invalid_kind (verification[0].kind)
  - 02-12 D5: invalid_kind (verification[0].kind)
  - 02-15 D2: missing_rationale (rationale)
  - 02-15 D3: missing_rationale (rationale)
  - 02-15 D4: missing_rationale (rationale)
  - 02-19 D4: invalid_kind (verification[0].kind)
  - 02-20 D1: invalid_kind (verification[0].kind)
  - 02-20 D2: invalid_kind (verification[0].kind)
  - 02-20 D3: invalid_kind (verification[0].kind)
  - 02-20 D4: invalid_kind (verification[0].kind)
- Commit-claim reconciliation: all 22 SUMMARYs consistent (actuals.commits equals plan_head_before..plan_head_after, after is an ancestor of HEAD).
