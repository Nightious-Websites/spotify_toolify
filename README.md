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

## Deploy is held

The site is not deployed yet. Before it can be, the owner has to:

1. Create the real Turnstile widget and put its site key in `wrangler.jsonc`.
2. Create the D1 database and put its id in `wrangler.jsonc`.
3. Store the Turnstile secret as a Worker secret.
4. Set up the `privacy@` contact alias in Cloudflare Email Routing.
5. Replace the controller value in `src/config/site.ts` and the governing-law placeholder in `src/config/legal-text.ts`, then have counsel review the privacy notice and terms.
6. Clear or replace the home page art. `public/art/*` and `public/og.png` are crops of third-party campaign artwork (cut by `scripts/art-crops.py` from `references/`, logo-free). Shipping them is an accepted pre-launch risk recorded on 2026-12-04; before launch, license them or swap in original art made with the same pipeline. This sits next to the trademark knockout search as a launch blocker.
