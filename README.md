# Toolify

Landing page and launch list for Toolify, starting with the Audio Twin finder. Astro on Cloudflare Workers, with D1 for the list and Cloudflare Turnstile on the forms.

## Local quickstart

Needs Node 22.23.4 or newer.

```bash
npm ci
npm run typegen                        # creates .dev.vars from .dev.vars.example (Cloudflare's public test keys)
npm run db:local                       # applies the D1 migrations to the local database
npm run preview -- --port 8790         # build and serve the site locally
npm test                               # unit tests
npm run smoke                          # end-to-end checks against a local server
bash scripts/check-brand.sh            # brand guard over source and built output
```

Everything runs locally. Nothing here logs in to Cloudflare or deploys.

## City data

City data © GeoNames, CC BY 4.0. The finder city typeahead reads the GeoNames `cities15000` file (primary names only, no alternate names). The generated SQL stays under the ignored `.wrangler/` directory; nothing from the download is committed.

```bash
python3 -I scripts/seed-cities.py --write                              # download, validate, write .wrangler/seed/cities.sql
python3 -I scripts/seed-cities.py --check                              # re-validate the generated SQL
npx wrangler d1 execute DB --local --file .wrangler/seed/cities.sql    # load into the local database
```

Owner step, after `wrangler login` and `d1 create`: `npx wrangler d1 execute DB --remote --file .wrangler/seed/cities.sql`.

## Finder mail and running costs

Sign-in codes and finder notices leave through one function, `sendMail` in `src/lib/mail.ts`. Providers are `qbox` (Qboxmail Email Delivery HTTP Send API), `cf` (Cloudflare Email Sending, the `EMAIL` binding) and `stub` (local only). **`MAIL_PRIMARY` and `MAIL_FALLBACK` in `wrangler.jsonc` are the only switch**; no code path picks a provider. The fallback is tried only after a retryable failure (429, 5xx, timeout, network error, Cloudflare `E_DAILY_LIMIT_EXCEEDED` or `E_RATE_LIMIT_EXCEEDED`), never after a validation error or `E_RECIPIENT_SUPPRESSED`. Both vars are `stub` today and the deploy check refuses the stub.

Every figure below is an estimate to re-check at the credentials stop. They rest on research assumption A2 (1.3 sign-in mails per signup) and on prices as published at research time. The low case (a tenth of base) is an assumption of this README, not a research number.

| Case | Signups | Mails | Qboxmail Delivery (per month) | Cloudflare Email overflow (Workers Paid, $0.35 per 1,000 after 3,000 included) |
|------|---------|-------|-------------------------------|------------------------------------------------|
| Low | about 700 | about 910 | Free plan, 5,000 messages | about $0 (inside the 3,000 included) |
| Base | about 7,000 | about 9,100 | 50,000 messages, EUR 20 | about $2.1 |
| Spike | about 70,000 | about 91,000 | 100,000 messages, EUR 40 | about $30.8 |

A Qboxmail hosting mailbox over SMTP is capped at 250 messages a day (5,000 at most), which is below the base day, so it cannot carry launch.

Mail owner stops (nothing here is done by the code or by an agent):

1. Choose the primary provider (Qboxmail Email Delivery or Cloudflare Email Sending) and record it in `STATE.md`; then set `MAIL_PRIMARY` and `MAIL_FALLBACK`.
2. Create a Qboxmail Send API token (a Management API token does not work) and store it with `wrangler secret put QBOX_SEND_TOKEN`.
3. Verify the sending domain for each active provider: SPF, DKIM and DMARC. Cloudflare Email needs the domain on Cloudflare DNS.
4. File the Cloudflare Email Sending daily-quota increase request before launch; the new-account quota is unpublished.
5. Set budget alerts for Workers, D1 and Email Sending in the Cloudflare dashboard.

## Deploy is held

The site is not deployed yet. Before it can be, the owner has to:

1. Create the real Turnstile widget and put its site key in `wrangler.jsonc`.
2. Create the D1 database and put its id in `wrangler.jsonc`.
3. Store the Turnstile secret as a Worker secret.
4. Set up the `privacy@` contact alias in Cloudflare Email Routing.
5. Replace the controller value in `src/config/site.ts` and the governing-law placeholder in `src/config/legal-text.ts`, then have counsel review the privacy notice and terms.
6. Clear or replace the home page art. `public/art/*` and `public/og.png` are crops of third-party campaign artwork (cut by `scripts/art-crops.py` from `references/`, logo-free). Shipping them is an accepted pre-launch risk recorded on 2026-12-04; before launch, license them or swap in original art made with the same pipeline. This sits next to the trademark knockout search as a launch blocker.
