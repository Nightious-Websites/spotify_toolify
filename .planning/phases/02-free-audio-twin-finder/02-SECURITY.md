---
phase: "02"
slug: "free-audio-twin-finder"
status: verified
asvs_level: 1
block_on: high
created: "2026-12-07"
audited: 2026-12-07
# 79 numbered threats + T-02-SC (one ID repeated in all 22 plans)
threats_total: 80
threats_closed: 80        # 76 mitigated + 4 accepted
threats_accepted: 4       # T-02-08, T-02-21, T-02-47, T-02-57 (Access part)
# threats_open = count of OPEN threats at or above workflow.security_block_on severity (the blocking gate)
threats_open: 0
verdict: SECURED
---

# Phase 2 — Security Verification

**Threats closed:** 80/80 | **ASVS level:** 1 | **threats_open:** 0

These are ASVS L1 grep and read checks, run by three parallel `gsd-security-auditor` passes (plans 01-07, 08-14 and 15-22). None of them ran `smoke.sh`: it stops the owner's dev server on 8790. Smoke and e2e mitigations were checked by confirming that each probe exists in the script source. They lean on the recorded runs in `02-QUAL02-REVIEW.md` §1. The only script that ran was `scripts/check-brand-probe.sh` (PROBE OK). Paths are relative to the repo root.

## Trust Boundaries

| Boundary | Data crossing |
|---|---|
| browser -> /api/auth/* (wrapper -> Better Auth) | untrusted email, code, Turnstile token, 18+ flag; only allowlisted paths pass |
| browser -> /api/finder/{post,request,report,block,account,cities} | untrusted clue, city, contact, reason, details, target ids, cc/q |
| URL query -> redirect / getFeed | `next`, `status`, filters, cursor (attacker-controlled) |
| DAL -> template / preview -> public HTML | only redacted view models; preview is the only page without an account |
| session -> locals.viewer | a valid cookie of a banned account |
| any user / moderator -> /admin/* | must 404 for non-moderators; privileged state changes |
| Worker -> mail providers / Discord | notification mail, webhook outside the processor list |
| cron -> D1 | unattended bulk deletes |
| browser storage | editor draft on a possibly shared device |
| GeoNames download -> seed script; npm registry -> repo | untrusted third-party files and packages |
| repo config -> deploy | test configuration, vars and comments could ship |

## Threat Register

| ID | Category | Component | Sev | Disp | Status | Evidence |
|---|---|---|---|---|---|---|
| T-02-01 | Spoofing | auth-gate | high | mitigate | closed | `src/lib/auth-gate.ts:23-27` 3-route allowlist (no check-verification-otp), `:78` sign-in type only; `src/lib/turnstile.ts:3-25` fail closed |
| T-02-02 | Info disclosure | send-verification-otp | med | mitigate | closed | `src/lib/auth.ts:34` hashed OTP; `test/auth.test.ts:101` identical bytes known/unknown |
| T-02-03 | Tampering | 18+ confirmation | high | mitigate | closed | `auth-gate.ts:70` `ageConfirmed === true`; `auth.ts:24,27` server stamp, client value ignored; `test/auth.test.ts:56` |
| T-02-04 | Spoofing | session cookie | high | mitigate | closed | `auth.ts:19` Secure + `__Secure-`, `:22-23` no cookie cache; `test/auth.test.ts:45-48`; `scripts/smoke.sh:275-282` sign-out clears |
| T-02-05 | Tampering (CSRF) | auth and sign-out | med | mitigate | closed | `auth-gate.ts:66` JSON only, `:116-122` bodyless sign-out; Better Auth origin check on; Astro `checkOrigin` default true |
| T-02-06 | Info disclosure | logs | high | mitigate | closed | `auth-gate.ts:110` `e.name` only; `turnstile.ts:12`, `mail.ts:70` reason codes; `scripts/check-predeploy.sh:23-28` refuses stub sender |
| T-02-07 | Info disclosure | SSR responses | med | mitigate | closed | `src/lib/headers.ts:3-17` mirrors `_headers` + private no-store; `src/middleware.ts:17`; `smoke.sh:65-81` parity |
| T-02-08 | DoS | Worker size/startup | low | accept | closed (accepted) | `smoke.sh:283-290` 1,500 KiB gzip tripwire; production startup measured at the owner's first deploy |
| T-02-09 | Spoofing | OTP brute force | high | mitigate | closed | `wrangler.jsonc:25` 60 s cooldown; `auth-gate.ts:81` 5/h, `:104-107` 10-failure lock; `auth.ts:33` 5 tries/code (residual below) |
| T-02-10 | DoS | mail flooding | high | mitigate | closed | `auth-gate.ts:75` IP burst, `:80-82` email/IP caps, `:86` global send_busy, `:92-98` Turnstile (production keys: owner stop at deploy) |
| T-02-11 | DoS | provider quota | med | mitigate | closed | `auth-gate.ts:86` OTP_GLOBAL_HOURLY_MAX; `mail.ts:78` failover on retryable errors only (residual below; real sender: owner stop at deploy) |
| T-02-12 | Info disclosure | rate_counter keys | med | mitigate | closed | `src/lib/limits.ts:81-86` HMAC-SHA256 `rl:` domain; `dal/account.ts:10` `tomb:`; `dal/lifecycle.ts:54,59` 8-day purge via `cron.ts:21` |
| T-02-13 | Info disclosure | mail logs | med | mitigate | closed | `mail.ts:92-105` builders take address, ids, codes only; `:70` |
| T-02-14 | Tampering | failover to suppressed recipient | low | mitigate | closed | `mail.ts:37,44,55` final errors; `test/mail.test.ts:82,~115` |
| T-02-15 | Spoofing | open redirect `next` | med | mitigate | closed | `src/lib/next-path.ts:2-8`; `src/pages/finder/sign-in.astro:19`; `test/next-path.test.ts:12-14`; `scripts/e2e/feed.cjs:179` |
| T-02-16 | Tampering (XSS) | copy block / status | med | mitigate | closed | `sign-in.astro:26` fixed copy keys; `FinderLayout.astro:42` escapes `<`; `signin.ts:40,72,103` textContent |
| T-02-17 | Info disclosure | email/code in browser | low | mitigate | closed | `src/scripts/finder/signin.ts` has no web storage, history or cookie use (grep) |
| T-02-18 | Tampering | clickjacking sign-in | low | mitigate | closed | `headers.ts:5,9` frame-ancestors none + XFO DENY; `public/_headers:2,6` |
| T-02-19 | Tampering | seed SQL from city name | med | mitigate | closed | `scripts/seed-cities.py:52-53` quote doubling, `:215,233` self-check; `python3 -I` |
| T-02-20 | Tampering (SQLi) | q / cc | med | mitigate | closed | `src/lib/cities.ts:19-21,30-31` binds; `:42` cc allowlist |
| T-02-21 | DoS | typeahead flooding | low | accept | closed (accepted) | `cities.ts:19` LIMIT 8; `migrations/0005_cities.sql:16` index; per-IP WAF: owner stop at deploy |
| T-02-22 | Repudiation | data provenance | low | mitigate | closed | `02-05-SUMMARY.md:115-123` sha256/size/rows/date; `README.md:23`, `src/config/site.ts:302`, `CityField.astro:3` CC BY |
| T-02-23 | EoP (IDOR) | edit/delete post | high | mitigate | closed | `src/pages/api/finder/post.ts:32,40,53` viewer.id; `dal/posts.ts:103-114`; `test/post.test.ts:246` |
| T-02-24 | Tampering (SQLi) | post fields | high | mitigate | closed | `dal/posts.ts:5-11,86,103` binds, fixed column list; `test/dal.test.ts:103`, `smoke.sh:408-410` DAL-only gate |
| T-02-25 | Info disclosure | liveness/ban/block | high | mitigate | closed | `src/lib/dal/live.ts:13-33` single predicate used by feed/preview/connections; `test/dal.test.ts:18-62` nine cases |
| T-02-26 | DoS | post spam | med | mitigate | closed | `post.ts:30` burst, `:44-50` Turnstile, `:51` 3/day; `dal/posts.ts:81` 10-min delay; `test/post.test.ts:289,304` |
| T-02-27 | Tampering (CSRF) | PUT/DELETE | med | mitigate | closed | `post.ts:36` JSON only; SameSite=Lax (`test/auth.test.ts:48`); checkOrigin default |
| T-02-28 | Repudiation | stale contacts | low | mitigate | closed | `dal/connections.ts:18-25,52,81` snapshots at request and accept |
| T-02-29 | Tampering | counter race | med | mitigate | closed | `limits.ts:62-68` conditional upsert; `test/limits.test.ts:19-23` single winner |
| T-02-30 | Repudiation | privacy text drift | med | mitigate | closed | `src/config/legal-text.ts:4-13,94-100` from finder constants; `test/legal.test.ts:21-24` |
| T-02-31 | Repudiation | draft as final | high | mitigate | closed | `site.ts:44,49` placeholder + `reviewed: false`; `DraftNote.astro:6`; `check-predeploy.sh:17-19` |
| T-02-32 | Tampering | legal text edits | low | mitigate | closed | `scripts/check-glass-css.sh:71-73` sha256 pin, matches current file |
| T-02-33 | Info disclosure | conflicting clue values | high | mitigate | closed | `src/lib/disclose.ts:46`; `test/disclose.test.ts:23,41,48`, `test/feed.test.ts:68-73`; rendered probes |
| T-02-34 | Info disclosure | preview clues | high | mitigate | closed | `dal/preview.ts:9` two columns; `test/feed.test.ts:217` |
| T-02-35 | Info disclosure | bulk scraping | high | mitigate | closed | `quota.ts:10,22-23` 60 filters/h, 300 cards/day; `dal/feed.ts:69-73` 20/page + repeat offenders; no totals, no JSON list |
| T-02-36 | Tampering | forged cursor | med | mitigate | closed | `src/lib/cursor.ts:15-26` `subtle.verify`, failure -> page 1; `dal/feed.ts:43` viewer-bound key |
| T-02-37 | DoS | pool CPU | med | mitigate | closed | `src/config/finder.ts:17` POOL_CAP 5000; `feed.ts:56`; `scripts/bench-score.mjs`; `02-19-SUMMARY.md:93-102` median 25.1 ms |
| T-02-38 | EoP | decide others' request | high | mitigate | closed | `connections.ts:74` recipient_id + pending; `test/connections.test.ts:73,142` |
| T-02-39 | Info disclosure | contacts before accept/after block | high | mitigate | closed | `connections.ts:92`; `dal/safety.ts:75-78` one batch; `0004_finder.sql:96` cascade |
| T-02-40 | Tampering | accept/decline race | med | mitigate | closed | `connections.ts:28,81` WHERE EXISTS in same batch; `test/connections.test.ts:165` |
| T-02-41 | Info disclosure | PII in alerts | high | mitigate | closed | `src/lib/alerts.ts:4-7` id + reason; `mail.ts:93-105`, `outbox.ts:31`; `test/safety.test.ts:107-142` |
| T-02-42 | Spoofing | repeated requests | med | mitigate | closed | `0004_finder.sql:90` UNIQUE pair; `connections.ts:43`; `live.ts:30`; `request.ts:22,31` |
| T-02-43 | DoS | mail flood to recipient | med | mitigate | closed | `outbox.ts:18` hourly dedupe (UNIQUE `0004_finder.sql:164`), `:15,57,77` 60-min spacing |
| T-02-44 | Info disclosure | Discord @mentions | low | mitigate | closed | `alerts.ts:6` `allowed_mentions: { parse: [] }`; `test/safety.test.ts:124` |
| T-02-45 | Info disclosure | contacts in draft | med | mitigate | closed | `src/scripts/finder/editor.ts:12-14` DRAFT_FIELDS, `:133` dropDraft; `scripts/e2e/editor.cjs:46-55,189-193` |
| T-02-46 | Tampering (XSS) | city names/copy | med | mitigate | closed | no innerHTML in `src/scripts/`; `cities.ts:42-45`, `editor.ts:75-84` value/textContent |
| T-02-47 | Tampering | client validation bypass | low | accept | closed (accepted) | server `parsePostInput` authoritative at `post.ts:37` |
| T-02-48 | Info disclosure | rendered feed HTML | high | mitigate | closed | `disclose.ts:8-19,43-48`; `scripts/e2e/feed.cjs:24-27`; `smoke.sh:296,384-399` |
| T-02-49 | Info disclosure | totals | med | mitigate | closed | `dal/feed.ts:36` no total; `feed.cjs:52` |
| T-02-50 | Tampering | filter/cursor params | low | mitigate | closed | `src/pages/finder/index.astro:33-35`; `cursor.ts:20` |
| T-02-51 | Info disclosure | caching personal pages | med | mitigate | closed | `headers.ts:12,17` private no-store; `middleware.ts:19`; `smoke.sh:335` |
| T-02-52 | Tampering (CSRF) | account deletion | high | mitigate | closed | `src/pages/api/finder/account.ts:22` JSON + `confirm === true`; `src/lib/http.ts:13` exact type; SameSite=Lax |
| T-02-53 | Info disclosure | residual data | high | mitigate | closed | `dal/account.ts:28-42` one batch, cascades, HMAC tombstone; `test/account.test.ts:23,60-65` |
| T-02-54 | Repudiation | data request | med | mitigate | closed | `account.ts:52-56` row + operator mail; `legal-text.ts:109` one month |
| T-02-55 | DoS | cron over-run | med | mitigate | closed | `dal/lifecycle.ts:10-20` 500 x 10; `test/cron.test.ts:62,74` |
| T-02-56 | Spoofing | ban evasion | med | mitigate | closed | `account.ts:31` max(banned); `auth-gate.ts:52,88`; `test/auth-gate.test.ts:293` |
| T-02-57 | EoP | admin page/actions | critical | mitigate | closed (code) + accepted (Access) | `src/pages/admin/reports.astro:14`, `src/pages/api/admin/report-action.ts:24` 404 unless isModerator; Cloudflare Access: owner stop at deploy |
| T-02-58 | Tampering (CSRF) | moderator forms | high | mitigate | closed | Astro checkOrigin default; SameSite=Lax |
| T-02-59 | Repudiation | moderator actions | med | mitigate | closed | `dal/admin.ts:124-126` moderation_audit in same batch |
| T-02-60 | Tampering (XSS) | report details | high | mitigate | closed | no set:html on report data; `scripts/e2e/admin.cjs:12,65-66` inert script tag |
| T-02-61 | Info disclosure | banned oracle | med | mitigate | closed | `auth-gate.ts:44,88-90` same bytes, no mail, generic code; `test/auth-gate.test.ts:263-280` |
| T-02-62 | Info disclosure | PII on moderation page | med | mitigate | closed | `admin.ts:21-31` view model; `admin.cjs:64` no @ in tiles |
| T-02-63 | Tampering (XSS) | notes/handles | high | mitigate | closed | no innerHTML in `connect.ts`; Astro escaping in `InboxContext.astro` |
| T-02-64 | Info disclosure | inbox contacts | high | mitigate | closed | `connections.ts:92`; `scripts/e2e/connect.cjs:202-216` |
| T-02-65 | Spoofing | mailto injection | low | mitigate | closed | `InboxContext.astro:18` encodeURIComponent; address from user row |
| T-02-66 | Tampering (CSRF) | decide forms | med | mitigate | closed | form post under checkOrigin; SameSite=Lax; `connections.ts:74` |
| T-02-67 | Info disclosure | disclosure/header regressions | high | mitigate | closed | `smoke.sh:65-80,296-399,401-406` |
| T-02-68 | EoP | admin route regressions | high | mitigate | closed | `smoke.sh:320,328,380-381` 404 for signed-out and non-moderators |
| T-02-69 | Tampering | CSP bypass in checks | low | mitigate | closed | `scripts/finder-e2e.cjs:77` axe context only; `:124` render keeps CSP |
| T-02-70 | Tampering | gates loosened | med | mitigate | closed | 02-15 gate diff only tightens (`a11y.cjs` CLS_MAX back to 0); chain re-run in `02-QUAL02-REVIEW.md:45-64` |
| T-02-71 | Repudiation | pre-release review | low | mitigate | closed | `02-QUAL02-REVIEW.md` §1 gates, §3 licences, §9 owner stops |
| T-02-72 | Info disclosure | review screenshots | low | mitigate | closed | `git ls-files .impeccable/review` empty; `.gitignore:11` |
| T-02-73 | Tampering | deploy with test config | high | mitigate | closed | `check-predeploy.sh:17-32` placeholders, test key, stub/missing MAIL_PRIMARY, BETTER_AUTH_URL |
| T-02-74 | Info disclosure | secrets in config | high | mitigate | closed | `wrangler.jsonc:32-33` named in comment only; `vitest.config.ts:24-39` fake values; `.dev.vars` ignored |
| T-02-75 | Spoofing | homoglyph mark | med | mitigate | closed | `scripts/check-brand.sh:89-112` Rule D NFKC; `check-brand-probe.sh` PROBE OK (run) |
| T-02-76 | EoP | banned live session | high | mitigate | closed | `src/lib/viewer.ts:16-17`; `middleware.ts:12-15`; `auth.ts:22` no cookie cache; `test/dal.test.ts` |
| T-02-77 | DoS | report flooding | med | mitigate | closed | `report.ts:29,39` burst + 10/day; `alerts.ts:15` `report:<id>` dedupe; `safety.ts:9` no user "scraping" reason |
| T-02-78 | Info disclosure | preview leaks | high | mitigate | closed | `ConcealedCard.astro` props handle/postedHoursAgo/swirl; `preview.ts:9`; `scripts/e2e/preview.cjs:10,24-28` |
| T-02-79 | Info disclosure | community size | low | mitigate | closed | `preview.ts:9,15` max 3 of 200 newest; `preview.cjs:37,66` |
| T-02-SC | Tampering | npm installs | high | mitigate | closed | `package.json:25,30` exact pins (better-auth 1.7.29, axe-core 4.14.1), lock hashes match `02-RESEARCH.md:127`, no install scripts; lockfile last changed in 02-01 (`ac4ed90`) |

*Status: open · closed · open — below high threshold (non-blocking)*
*Severity: critical > high > medium > low — only open threats at or above `block_on: high` count toward threats_open*

## Accepted Risks Log

| Risk ID | Threat Ref | Rationale | Accepted By | Date |
|---|---|---|---|---|
| AR-02-01 | T-02-08 | Production Worker startup is measured at the first deploy; the 1,500 KiB gzip tripwire guards the size until then | plan disposition (02-01) | 2026-12-07 |
| AR-02-02 | T-02-21 | Typeahead is one indexed query capped at 8 rows. Per-IP WAF rules: owner stop at deploy | plan disposition (02-05) | 2026-12-07 |
| AR-02-03 | T-02-47 | Client checks are a convenience; server `parsePostInput` is authoritative | plan disposition (02-09) | 2026-12-07 |
| AR-02-04 | T-02-57 (Access layer) | Cloudflare Access on `/admin/*`: owner stop at deploy. Server-side isModerator 404 is in code | orchestrator rule | 2026-12-07 |
| AR-02-05 | T-02-09 residual | Verify lock reads then increments, so parallel guesses can overshoot 10; Better Auth's 5 tries per code still holds (`auth-gate.ts:103`) | 02-02 SUMMARY | 2026-12-07 |
| AR-02-06 | T-02-11 residual | Global ceiling counted before Turnstile; `shortcut:` comment at `auth-gate.ts:84-85` says to move it if bots drain it | 02-02 SUMMARY | 2026-12-07 |
| AR-02-07 | T-02-10, T-02-11, T-02-06, T-02-73 | Production Turnstile keys, real mail sender and budget alerts: owner stop at deploy. `check-predeploy.sh` refuses the test key and the stub sender | orchestrator rule | 2026-12-07 |

*Accepted risks do not resurface in future audit runs.*

## Non-blocking notes (not counted in threats_open)

1. `check-predeploy.sh:30` takes any `BETTER_AUTH_URL` that starts with `https://toolify.services`, so `https://toolify.services.example` would pass. The script is also not wired to a deploy command, so it only protects a deploy if the owner runs it by hand.
2. T-02-75: NFKC catches fullwidth and compatibility forms but not cross-script lookalikes such as Cyrillic letters. The plan only promised NFKC.
3. Cross-site form protection (T-02-05/27/52/58/66) relies on Astro's default `checkOrigin: true`. `astro.config.mjs` does not set it explicitly and no probe sends a cross-origin form post.
4. `src/pages/finder/index.astro:44,63` and `src/pages/finder/requests.astro:35` log the whole error object rather than `e.name`. These are DB errors, not the auth path T-02-06 covers.
5. `auth-gate.ts:47`: a banned send answers faster than a normal one (no Turnstile call, no mail). The bytes are identical, which is what T-02-61 promised. The timing difference is a documented shortcut.
6. `dal/feed.ts:88` `cardsByPostId` (requests inbox) is not counted against the 300-cards/day quota. This is intentional: the inbox shows only the viewer's own connections.
7. T-02-17's grep gate was a one-time plan check, not a standing gate.

## Security Audit Trail

| Audit Date | Threats Total | Closed | Open | Run By |
|---|---|---|---|---|
| 2026-12-07 | 80 | 80 | 0 | gsd-secure-phase (3 x gsd-security-auditor, ASVS L1) |

## Sign-Off

- [x] All threats have a disposition (mitigate / accept / transfer)
- [x] Accepted risks documented in Accepted Risks Log
- [x] `threats_open: 0` confirmed
- [x] `status: verified` set in frontmatter

**Approval:** verified 2026-12-07
