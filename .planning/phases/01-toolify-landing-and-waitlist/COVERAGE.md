# API Coverage — Cloudflare Turnstile

> Full coverage by default. Opt-outs are explicit, reasoned decisions.
> Turnstile is the phase's only external API (client widget plus server siteverify). D1 and the rate limiter are platform bindings, not external APIs.

| capability | decision | reason |
|---|---|---|
| client-explicit-render | INTEGRATE | |
| client-reset | INTEGRATE | |
| client-callback | INTEGRATE | |
| client-error-callback | INTEGRATE | |
| client-expired-callback | INTEGRATE | |
| client-timeout-callback | INTEGRATE | |
| client-appearance-interaction-only | INTEGRATE | |
| siteverify-success | INTEGRATE | |
| siteverify-hostname-check | INTEGRATE | |
| siteverify-remoteip | INTEGRATE | |
| client-implicit-render | OPT-OUT | explicit render chosen so one module controls token state and reset after every submit |
| client-get-response | OPT-OUT | token is captured from the success callback, so polling the widget is not needed |
| client-remove | OPT-OUT | static pages never unmount a widget |
| client-execute-mode | OPT-OUT | interaction-only appearance already defers the challenge; no separate execute step needed |
| siteverify-action-cdata | OPT-OUT | test secret returns no action so it cannot be verified locally (RESEARCH A3); tokens are single-use and hostname-bound |
| siteverify-idempotency-key | OPT-OUT | no siteverify retry: any failure or timeout fails closed |
| widget-management-api | OPT-OUT | needs a Cloudflare account login; the owner creates the widget and keys at deploy |
| pre-clearance | OPT-OUT | no Cloudflare WAF challenge in front of this site |
| turnstile-analytics | OPT-OUT | not needed for a launch list; dashboard analytics stay with the owner |
