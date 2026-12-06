# Phase 2: Free Audio Twin Finder - Context

**Gathered:** 2026-12-06 (assumptions mode, `--auto`)
**Status:** Ready for planning

<domain>
## Phase Boundary

This phase covers **slice 1A of the finder**, built on the approved Toolify site (Phase 01.2):
- email OTP accounts with 18+ confirmation;
- one post per account per season, holding structured directional clues;
- a concealed 3-card preview, with a post gate enforced on the server;
- evidence-based directional ranking, with filters for location tier and mutual-only;
- private connection requests (accept or decline, revealing only the contact details the owner chose);
- block, report and moderation;
- anti-scraping controls;
- 60-day post expiry with hard delete;
- the finder legal and privacy set.

The requirements covered are BRAND-01 (finder surfaces), FIND-01/02/03/05, FIND-06 (request emails only), SAFE-01/02, ABUSE-01, DATA-01, OPS-01, LEGAL-01 (finder), QUAL-01 and QUAL-02.

Slice 1B is out of scope, and so is anything that needs the Spotify API. 1B covers reactions, playlist links, strong-match alerts and digest, the notification centre, the full admin UI, extra locales, self-serve JSON export and the restore drill.
</domain>

<decisions>
## Implementation Decisions

### Auth and email
- **D-01 (locked by the owner on 2026-12-03):**
  - Sign-in uses Better Auth's email-OTP plugin on D1, with 6-digit codes, no magic links, and a long-lived session cookie stored in a D1 session table.
  - Auth is mounted under `/api/auth/*`. There is no Supabase and no KV.
  - The cookie prefix is renamed to a Toolify name.
  - Better Auth's tables go into a numbered file in `migrations/`, so that vitest and `db:local` create them.
  - Do not use Better Auth's in-memory rate limiter for security.
  - Fallback: if a pinned Better Auth release (at least 7 days old) does not run cleanly on workerd and D1, use a self-built OTP and session on D1 (two tables, reusing `normalizeEmail` and `ipBucket`). The research must prove Better Auth with a spike first.
- **D-02:** An OTP request requires three things:
  - the existing fail-closed `verifyTurnstile` (hostname allowlist intact; not Better Auth's captcha plugin);
  - an `ipBucket` and per-email burst limit on a Workers Rate Limiting binding;
  - a required 18+ confirmation, recorded with a timestamp on the server when the account is created.
- **D-03:**
  - **Primary sender (owner's choice):** Qboxmail stays the primary sender.
  - **One send function:** all mail goes through a single send function that has a local stub sender.
  - **Overflow provider:** Cloudflare Email Sending (the `send_email` binding) is the overflow provider required by OPS-01.
  - **Cap and transport, for research:**
    - Research decides the transport: SMTP over `cloudflare:sockets` on port 465 or 587, or an HTTP API.
    - Research checks Qboxmail's sending cap against the launch-day estimate (about 7k signups as the base case, about 70k in a spike).
  - **If the cap is too low:** that is an **owner stop**. Recommend Cloudflare Email Sending as primary for OTP and request mail, with Qboxmail kept for human mailboxes. Do not switch without owner approval.

### Data model and lifecycle
- **D-04:** All authorization lives in one server-side data-access module.
  - Every finder query takes the viewer's id and applies the same filters: same season, `expires_at > now`, published, not hidden, and no block in either direction.
  - Connection transitions are single conditional UPDATEs with `UNIQUE(user_lo, user_hi)` and `batch()`, not read-then-write.
- **D-05:** Each 2026 clue gets its own typed column, with no JSON clue blob.
  - Posts carry `season`, `clue_schema_version`, `expires_at` (created + 60 days) and `published_at` (creation + the publication delay), and are `UNIQUE(user_id, season)`.
  - Contacts live in a separate table.
  - No table or column name contains the brand mark. check-brand Rule A scans `migrations/`, so use names like `joined_month`.
- **D-06:**
  - **Expiry and the publication delay are enforced at read time.**
  - **Cron Trigger jobs:**
    - hard delete 30 days after expiry;
    - the 30-day abuse tombstone purge;
    - 12-month inactivity deletion (owner default);
    - draining the email outbox.
  - **Custom Worker entry:** the cron hangs off a custom entry that re-exports `@astrojs/cloudflare/handler` and adds `scheduled`.
- **D-07:** DATA-01's "backups age out within 7 days" becomes **30 days**, because D1 Time Travel keeps data that long. The shipped notice already says "up to 30 days".
  - Amend REQUIREMENTS DATA-01 and the privacy text to match.
  - Research confirms the D1 retention. If it can be shortened to 7 days or less, keep 7.

### Matching, gate and anti-scraping
- **D-08:** Ranking is a pure TypeScript scoring module that runs on a pool narrowed in SQL.
  - **SQL narrowing:** same season, live and unblocked, and either the candidate's own country equals the viewer's twin country, or the candidate's twin country equals the viewer's own country.
  - **Scoring:** each direction is scored separately. The tiers are mutual location agreement, then one-way, then country only.
  - **City agreement:** the same GeoNames id or within 60 km. A free-text city matches only on an exact normalized string.
  - **Freshness:** scores are recomputed on every read; nothing is precomputed.
- **D-09:** The gate and disclosure are enforced when the server builds the response.
  - **Without a post** (anonymous, or signed in with no post): only the 3-card preview, showing a random handle and "posted N h ago".
  - **With a post:** city and country, plus each clue value only where it agrees with the viewer's own twin clues. Otherwise the card shows "differs" or "not given".
  - **Never sent:** conflicting values never leave the Worker, whether in HTML, JSON or hidden fields.
- **D-10:** Anti-scraping limits:
  - **Bursts:** OTP, post create and edit, connection requests and reports use Workers Rate Limiting bindings keyed by `ipBucket` and by account.
  - **Quotas:** exact D1 counters. Starting values are 300 card views per day and 60 filter queries per hour; research may tune them. Repeat offenders are flagged to moderators.
  - **Paging:** a 20-card opaque cursor, with no totals.
  - **WAF:** the per-IP WAF rule is set up in the dashboard at deploy (owner stop).
- **D-11:** City input:
  - a country select built on `Intl.DisplayNames`;
  - a typeahead served from a D1 `cities` table (with lat and lon), seeded by a script from GeoNames cities15000;
  - a free-text fallback.

  The raw dump stays out of the brand-scanned paths. The CC BY 4.0 attribution appears on the finder.

### Rendering, design and scope
- **D-12:** Finder pages are server-rendered (`prerender = false`) under `/finder` and read the session on the server.
  - **Headers:** a middleware sets the same CSP and security headers on SSR responses as `_headers` does, because the Worker's responses don't get `_headers`. Research checks whether Astro 7's `security.csp` fits.
  - **Routing:** `run_worker_first` gains the finder prefix, and `smoke.sh` is updated to match.
  - **Indexing:** gated routes use Base's `noindex`.
- **D-13:** The finder reuses the V3 system and adds no parallel design system.
  - **Reused pieces:** the tokens in `global.css`, the `.glass-*` levels, story cards, the Exhibit A receipt as the evidence card, and the clue meter.
  - **Mode:** Impeccable runs in Operate mode, with no new fonts.
  - **Copy:** copy goes in `src/config/site.ts`.
  - **Forms:** finder forms use their own hook, never `form[data-form]`.
  - **Art and motion:** the art-family gate and D-24 fluid motion apply to the signed-out `/finder` preview. The signed-in app views use restrained motion. All motion is off under reduced motion.
  - **Process:** `/gsd-ui-phase 2` runs before planning.
- **D-14:** This phase builds slice 1A only.
  - **Notifications:** an outbox sending at most one request email per recipient per hour, plus a pending badge.
  - **Rights:** self-serve delete, and data export by email request.
  - **Defaults recorded earlier:**
    - 12-month inactivity deletion;
    - no Google or Apple sign-in;
    - alert clue count K=1 (used in 1B).
- **D-15:** `src/config/legal-text.ts` is **unfrozen for Phase 2**. The 01.2 freeze covered a design phase, and LEGAL-01 requires the finder set.
  - **Rewrite:** the privacy notice and terms are redrafted for the finder: the session cookie, the new processors (Qboxmail, Cloudflare Email, Discord), the new data, the lawful bases, DPIA notes and the 30-day backups.
  - **Version and re-baselines:** bump `legal.consentVersion`, and re-baseline copy-freeze and check-glass-css rule 9.
  - **Still frozen:** `form.ts` and `_headers` stay frozen.
  - **Status:** the text stays a DRAFT for counsel, with the `{CONTROLLER}` and `{GOVERNING_LAW}` placeholders, and `check-predeploy` keeps failing until counsel signs off.
- **D-16:** Moderation for 1A (auto-resolved; the alternative was audited `wrangler d1` scripts):
  - **Admin page:** a minimal `/admin/reports` page offering hide, restore and ban, plus an audit row and the reporter's review-complete email.
  - **Access gate:** an env allowlist of moderator emails, with the Better Auth session required. In production it sits behind Cloudflare Access (owner stop at deploy).
  - **Alerts:** the Discord webhook and email alerts carry only the report id and reason code.
  - **Out of scope:** the full admin UI stays in 1B.
- **D-17:** All of 1A is built and tested locally with:
  - the vitest workerd pool and local D1;
  - Turnstile test keys;
  - Rate Limiting in miniflare;
  - a scheduled-handler test;
  - stub mail and Discord senders.

  Owner stops:
  - Qboxmail credentials and SPF/DKIM/DMARC records;
  - production Turnstile keys;
  - `wrangler login`, `d1 create` and the real `database_id`;
  - the WAF rule and budget alerts;
  - the Discord webhook;
  - named moderators;
  - Cloudflare Access;
  - counsel (controller, governing law, Art 27, DPIA);
  - trademark, domain, legal entity and art licences.

### Claude's Discretion
- Exact quota numbers, the publication delay length (about 10 minutes by default), the scoring weights within tiers, and the card layout details, within the V3 system and the UI-SPEC.
</decisions>

<canonical_refs>
## Canonical References

**Downstream agents MUST read these before planning or implementing.**

- `.planning/ROADMAP.md` § Phase 2 (goal, success criteria, requirement list)
- `.planning/REQUIREMENTS.md`: FIND-01–06, SAFE-01–02, ABUSE-01, DATA-01, OPS-01, LEGAL-01, QUAL-01–02, BRAND-01
- `.planning/STATE.md`: the decisions locked on 2026-12-03 (stack, sender, defaults) and the open blockers
- `.planning/phases/02-free-audio-twin-finder/02-DISCUSSION-NOTES.md`: locked preview rules and the 18+ confirmation; open questions on the "Usually listens" labels and reciprocal pairing
- `.planning/phases/02-free-audio-twin-finder/02-DRAFT.md`: work packages WP1–WP6 and the slice table
- `.planning/research/pre-workers/02-RESEARCH.md`: **input only**. It predates Workers. Its Supabase Auth, RLS and RPCs, `pg_cron`, Supabase Studio, Vercel WAF, Resend/SES cost model, 7-day backups, `messages/en.json`, `joined_spotify` and `season_closes_at` are all superseded.
- `PRODUCT.md`, `.planning/PROJECT.md`, `DESIGN.md`
- `.planning/phases/01.2-site-revamp-owner-chosen-direction/01.2-CONTEXT.md` and `01.2-UI-SPEC.md`: the approved design language, glass and D-24 motion
- `.planning/phases/01-toolify-landing-and-waitlist/01-CONTEXT.md`: legal drafting with placeholders, and the D1 patterns
</canonical_refs>

<code_context>
## Existing Code Insights

### Reusable Assets
- `src/lib/turnstile.ts` (`verifyTurnstile`, hostname allowlist), `src/lib/waitlist.ts` (`FormDeps`, `ipBucket`, limiter injection, `normalizeEmail`)
- `src/pages/api/*`: existing Worker API routes, the pattern for new endpoints
- `migrations/0001_waitlist.sql` (STRICT tables), `npm run db:local`, the vitest workerd pool (`vitest.config.ts`)
- `wrangler.jsonc`: D1 binding, Rate Limiting binding `simple {limit:10, period:60}`, Turnstile vars, `run_worker_first: ["/api/*"]`
- `src/layouts/Base.astro` (`noindex` prop), `src/config/site.ts` (all copy), the V3 components (Field, plates, glass panels, story cards, receipt, clue meter)
- Gates: `check-brand.sh` (Rules A/B/C), `smoke.sh`, `glass-suite.sh` (explicit routes), `copy-freeze.py`, `check-predeploy.sh`, `art-crops.py`

### Established Patterns
- Dependency injection for testable Workers code (`FormDeps`), fail-closed Turnstile, IP bucketing, no inline style or script (CSP), copy only in `site.ts` and `legal-text.ts`
- The `@astrojs/cloudflare` server entry is `{ fetch: handle }`, and `./handler` is exported, which is where the custom entry for cron attaches

### Integration Points
- The hero CTA already links to `/finder` (`src/pages/index.astro`), and no page exists there yet
- `/api/*` routes are served by the Worker first. `/finder/*` must be added there
- `legal-text.ts` and `site.ts` `legal.consentVersion`, plus the copy-freeze baseline, change with the finder legal set
</code_context>

<specifics>
## Specific Ideas

- The evidence card should feel like the home page's Exhibit A receipt: "agrees", "differs (value hidden)" and "not given", with a redaction bar for hidden values.
- The signed-out `/finder` preview is a Persuade-mode surface in the approved V3 look. The signed-in finder is Operate mode.
</specifics>

<deferred>
## Deferred Ideas

- **Slice 1B:** reactions, playlist links, strong-match alerts and daily digest, notification centre, full admin UI, extra locales, self-serve JSON export, restore drill.
- **Open fields, for research or the UI phase to settle with a recorded default:** the "Usually listens" label set beyond "Late night", and whether pairing is reciprocal (`02-DISCUSSION-NOTES.md`).
- **Owner decisions still open:** Art 27 representatives, named moderators, budget caps.

### Reviewed Todos (not folded)
None. There are no pending todos for Phase 2.
</deferred>
