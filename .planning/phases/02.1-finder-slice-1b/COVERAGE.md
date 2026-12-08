# API Coverage — Qboxmail Email Delivery Send API

> Re-decided for 02.1 from the full baseline (Phase 2 COVERAGE.md). The daily match-updates email (02.1-17) needs List-Unsubscribe and List-Unsubscribe-Post (RFC 8058), so custom headers move to INTEGRATE. Everything else is unchanged.

| capability | decision | reason |
|---|---|---|
| qbox:send-message | INTEGRATE | |
| qbox:bearer-auth | INTEGRATE | |
| qbox:tags | INTEGRATE | |
| qbox:rate-limit-429-handling | INTEGRATE | |
| qbox:custom-headers | INTEGRATE | |
| qbox:batch-send-500 | OPT-OUT | not needed yet: the drain sends at most 100 digest rows per run, one message per call keeps failover per recipient |
| qbox:metadata | OPT-OUT | not needed: keeps per-message data minimal (no identifiers sent to the provider beyond the recipient) |
| qbox:attachments | OPT-OUT | explicitly out of scope: finder mail never carries files (the data export is a download, never mailed) |
| qbox:templates | OPT-OUT | not needed: all copy is externalised in src/config/site.ts and the locale decks |
| qbox:delivery-webhooks | OPT-OUT | not needed yet: bounce and complaint events are a follow-up once the owner confirms the provider plan |
| qbox:suppression-management | OPT-OUT | not needed yet: provider-side suppression applies; the finder's own opt-out is the stored preference |
| qbox:domain-verification-api | OPT-OUT | owner stop: SPF, DKIM and DMARC are set up in the dashboard |
| qbox:statistics | OPT-OUT | not needed yet: budget alerts and dashboard stats cover OPS-01 |

# API Coverage — Cloudflare Email Sending (send_email binding)

> Second integration against the same need: re-decided from the full baseline for the same reason as above (02.1-17, transport `cf`).

| capability | decision | reason |
|---|---|---|
| cf-email:send-message | INTEGRATE | |
| cf-email:text-body | INTEGRATE | |
| cf-email:html-body | INTEGRATE | |
| cf-email:error-codes | INTEGRATE | |
| cf-email:rate-and-quota-errors | INTEGRATE | |
| cf-email:custom-headers | INTEGRATE | |
| cf-email:batch-send | OPT-OUT | not needed yet: one message per call, same as the qbox transport, so failover stays per recipient |
| cf-email:reply-to | OPT-OUT | not needed: replies go to the no-reply sender; the privacy contact is in the legal pages |
| cf-email:attachments | OPT-OUT | explicitly out of scope: finder mail never carries files |
| cf-email:email-routing-inbound | OPT-OUT | explicitly out of scope: the finder does not receive mail; unsubscribe is a web link, not a mailto |

# No other external APIs in 02.1

> Discord webhook and Turnstile Siteverify are unchanged from Phase 2 (no new calls). The playlist link (02.1-03, 02.1-13) stores an id and renders a plain link: the playlist host's API, embeds and oEmbed are not integrated and are never fetched (project rule). Locales, reactions, notifications, export and the restore drill are first-party.
