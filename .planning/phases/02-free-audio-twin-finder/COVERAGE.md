# API Coverage — Qboxmail Email Delivery Send API

> Full coverage by default. Opt-outs are explicit, reasoned decisions. Built in 02-02 (`src/lib/mail.ts`, transport `qbox`).

| capability | decision | reason |
|---|---|---|
| qbox:send-message | INTEGRATE | |
| qbox:bearer-auth | INTEGRATE | |
| qbox:tags | INTEGRATE | |
| qbox:rate-limit-429-handling | INTEGRATE | |
| qbox:batch-send-500 | OPT-OUT | not needed yet: the outbox drains at most 50 rows per cron run, one message per call keeps failover per recipient |
| qbox:metadata | OPT-OUT | not needed: keeps per-message data minimal (no identifiers sent to the provider beyond the recipient) |
| qbox:custom-headers | OPT-OUT | not needed: no list-unsubscribe or threading needs for transactional OTP and notification mail |
| qbox:attachments | OPT-OUT | explicitly out of scope: finder mail never carries files |
| qbox:templates | OPT-OUT | not needed: all copy is externalised in src/config/site.ts (D-13) |
| qbox:delivery-webhooks | OPT-OUT | not needed yet: bounce and delivery events are a follow-up once the owner picks the provider |
| qbox:suppression-management | OPT-OUT | not needed yet: provider-side suppression applies; managed in the dashboard |
| qbox:domain-verification-api | OPT-OUT | owner stop: SPF, DKIM and DMARC are set up in the dashboard |
| qbox:statistics | OPT-OUT | not needed yet: budget alerts and dashboard stats cover OPS-01 |

# API Coverage — Cloudflare Email Sending (send_email binding)

> Second integration against the same need: re-decided from the full baseline. Built in 02-02 (transport `cf`).

| capability | decision | reason |
|---|---|---|
| cf-email:send-message | INTEGRATE | |
| cf-email:text-body | INTEGRATE | |
| cf-email:html-body | INTEGRATE | |
| cf-email:error-codes | INTEGRATE | |
| cf-email:rate-and-quota-errors | INTEGRATE | |
| cf-email:batch-send | OPT-OUT | not needed yet: one message per call, same as the qbox transport, so failover stays per recipient |
| cf-email:custom-headers | OPT-OUT | not needed: no list-unsubscribe or threading needs for transactional mail |
| cf-email:reply-to | OPT-OUT | not needed: replies go to the no-reply sender; the privacy contact is in the legal pages |
| cf-email:attachments | OPT-OUT | explicitly out of scope: finder mail never carries files |
| cf-email:email-routing-inbound | OPT-OUT | explicitly out of scope: the finder does not receive mail |

# API Coverage — Discord webhook

> Built in 02-20 (`src/lib/alerts.ts`). Payload carries only a report id and a reason code (D-16).

| capability | decision | reason |
|---|---|---|
| discord:execute-webhook-content | INTEGRATE | |
| discord:allowed-mentions | INTEGRATE | |
| discord:embeds | OPT-OUT | not needed: alerts carry only an id and a reason code, no rich content (D-16) |
| discord:username-avatar-override | OPT-OUT | not needed: the webhook's configured name is enough |
| discord:file-uploads | OPT-OUT | explicitly out of scope: no content leaves the Worker in alerts |
| discord:threads | OPT-OUT | not needed: one alerts channel |
| discord:wait-for-message | OPT-OUT | not needed: fire-and-forget inside waitUntil |
| discord:edit-delete-message | OPT-OUT | not needed: the moderator page is the source of truth |

# API Coverage — Cloudflare Turnstile Siteverify

> Existing integration (`src/lib/turnstile.ts`), reused for OTP send (02-01) and post creation (02-04).

| capability | decision | reason |
|---|---|---|
| turnstile:siteverify | INTEGRATE | |
| turnstile:remoteip | INTEGRATE | |
| turnstile:hostname-check | INTEGRATE | |
| turnstile:timeout-fail-closed | INTEGRATE | |
| turnstile:idempotency-key | OPT-OUT | not needed: tokens are verified once and never retried |
| turnstile:action-check | OPT-OUT | not needed yet: one widget per form and single-use tokens; revisit if tokens are seen crossing forms |
| turnstile:cdata-check | OPT-OUT | not needed: no per-request binding data |
| turnstile:ephemeral-id | OPT-OUT | not available on this plan (Enterprise Bot Management) |

# API Coverage — GeoNames data dump

> Data download, not a live API. Built in 02-05 (`scripts/seed-cities.py`).

| capability | decision | reason |
|---|---|---|
| geonames:cities15000-dump | INTEGRATE | |
| geonames:country-info | INTEGRATE | |
| geonames:admin1-codes | INTEGRATE | |
| geonames:alternate-names | OPT-OUT | not needed: dropped for size and because some alternates trip the brand rule |
| geonames:search-web-service | OPT-OUT | not needed: lookups run on the local D1 table, no runtime calls to GeoNames |
| geonames:postal-codes | OPT-OUT | explicitly out of scope: city plus country only (FIND-01) |
