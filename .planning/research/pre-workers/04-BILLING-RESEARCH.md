# Phase 3 billing (was Phase 3: Subscription Foundation) - Research

> **Numbering note (2026-12-03):** phase numbers in this document predate the landing split. Current numbering: 1 Landing and Waitlist, 2 Finder, 3 Partner Network, 4 Paid Tools and Billing (see `.planning/ROADMAP.md`). File paths have been updated.

> **Review note (2026-12-03):** Written before the plan review, so it uses the old name ("SpotifyHub") and the old phase layout. Decisions since then: product renamed **Toolify** (`toolify.services`); order is landing → finder → partner network → paid tools; billing (old Phase 3) is folded into the first paid tool (now Phase 3); Phase 2 no longer gates the finder launch. See `.planning/research/2026-12-03-PLAN-REVIEW.md`. Findings below are unchanged.

**Researched:** 2026-12-03 (all sources accessed 2026-12-03)
**Domain:** Merchant-of-record subscription billing (Creem), entitlement, EU/US subscription consumer law
**Confidence:** MEDIUM overall. Creem mechanics are HIGH (read from official docs this session). Legal items are MEDIUM/LOW: they come from law-firm summaries, not statute text, and are not legal advice. Pricing comparables are MEDIUM.

## Summary

Creem is still viable for this phase. The headline fee is unchanged at **3.9% + $0.40**, with no monthly fee. Signed webhooks, a hosted customer portal, scheduled cancellation, a test environment and EU/UK withdrawal terms are all documented. Four findings change the plan materially:

1. **Creem account review requires a live product, and it rejects trademark-conflicting names.** Live payments need "Product is live", "Own custom domain", visible pricing, Privacy Policy and Terms of Service, a branded support email, and "No trademark conflicts". Billing therefore cannot go live until a paid tool exists. The name "SpotifyHub" is a likely review failure. Spotify's own Developer Policy VI.2 independently says an app name "should not begin with 'Spot'".
2. **Creem explicitly prohibits "Spotify downloaders".** HUB-02 (the downloader) cannot be sold through Creem in any form that "violate[s] platform Terms of Service". **"Dating sites"** and **"people-search"** are also prohibited. The free Audio Twin finder shares the reviewed domain, so how it is described matters.
3. **The fee is charged on the tax-inclusive order total, and VAT also comes out of the gross price.** At $4.99 tax-inclusive, a German customer nets about **$3.60** (72%), not the $4.39 implied by the earlier research.
4. **Webhook details are now precise.** The signature is HMAC-SHA256 over the raw body in the `creem-signature` header, with **no timestamp**. There are 5 delivery attempts (immediately, then +30s, 5m, 30m and 6h), none after 24h, with a 15s timeout. **A manual resend gets a new event `id`**, so deduplicating on event id alone is not enough. Reconcile against `GET /v1/subscriptions`.

**Primary recommendation:** Fold Phase 3 into the vertical slice for Phase 4's first cleared paid tool. Build the billing code in Creem **test mode** in parallel, and submit the live account review only after renaming to a neutral brand and getting written pre-clearance from Creem support about the finder. Integrate with plain `fetch` and `node:crypto` (four REST calls plus one HMAC). Do not add the Creem SDK.

## User Constraints

No `03-CONTEXT.md` exists; `/gsd-discuss-phase 3` has not been run. These constraints come from PROJECT.md and REQUIREMENTS.md and should be treated as locked:

- "Revenue: one monthly Creem subscription unlocks all available paid tools; the finder is free." (PROJECT.md:14)
- "Price: undecided; research comparable services and costs first." (PROJECT.md:15)
- "One monthly subscription covers all paid tools. Integrate them into one coherent account and interface." (PROJECT.md:49)
- "Shipping capabilities before their license, content rights, platform access, and policy review" is out of scope (PROJECT.md:35)
- HUB-03: "One Creem monthly subscription unlocks all available paid tools, including lifecycle management and entitlement changes. Set price after research."
- From 04-DRAFT.md: "do not launch billing until at least one paid tool has cleared its gates and is ready."

**Claude's discretion (nothing is locked):** integration method (SDK or REST), schema, grace-period policy proposal, and test approach.
**Deferred:** none recorded.

## Project Constraints (from CLAUDE.md)

- Project `CLAUDE.md` asks only to offer the `refero-design` skill for design work. This is not relevant to billing.
- Global instructions cover Orca/repowise tooling. There is no `.repowise/` index and no application code, so nothing constrains the code.
- No stack is approved. The deep research names Next.js + Supabase only as a *candidate* (2026-12-03-DEEP-RESEARCH.md:13). The recommendations here are stack-agnostic: server-side TypeScript plus Postgres.

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|------------------|
| HUB-03 | One Creem monthly subscription unlocks all available paid tools, including lifecycle management and entitlement changes. Set price after research. | Creem checkout, webhook, status and portal mechanics (Architecture, Code Examples); status-to-entitlement table; pricing comparables and margins (Pricing section) |
| QUAL-02 | Review licenses, platform terms, content rights, privacy, abuse prevention and operational needs before launch. | Creem acceptable-use and review findings; Spotify Policy VI.2 naming; EU withdrawal button, German cancellation button, California ARL, FTC status; privacy/processor list and retention (Compliance section) |
</phase_requirements>

## Architectural Responsibility Map

| Capability | Primary Tier | Secondary Tier | Rationale |
|------------|-------------|----------------|-----------|
| Checkout session creation | API / Backend | Creem (hosted checkout) | Product id, `request_id` and metadata must come from the server session, never from client query parameters [CITED: docs.creem.io/code/sdks/nextjs, full docs line 9038-9041] |
| Payment, tax, invoice, card storage | Creem (MoR) | — | Creem is the seller of record. Card data never touches our servers |
| Webhook verification and event inbox | API / Backend | Database | Raw-body HMAC, then dedupe insert, then state update, all in one transaction |
| Entitlement decision | API / Backend | Database | Every paid-tool API checks it server-side. A success redirect never grants access |
| Subscription self-service (card, invoices) | Creem customer portal | API (link generation) | Hosted by Creem. We generate links server-side from the session's customer id |
| Cancellation and withdrawal buttons | Browser + API / Backend | Creem cancel/refund API | Legal flows (German §312k, EU Art. 11a) live on our site and call the Creem API |
| Reconciliation and alerts | Backend scheduled job | Creem `GET /v1/subscriptions` | Covers missed events (no retries after 24h) and manual resends with new ids |

## Creem: Verified Facts (current)

### Pricing and payouts

| Item | Current value | Source |
|------|---------------|--------|
| Transaction fee | "3.9 percent plus 40 US cents"; $0 monthly, $0 setup | [VERIFIED: creem.io/pricing] (same as earlier research) |
| Fee base | "The platform fee is calculated on the total order value" (example: $20 + $4 VAT = $24 total, fee $1.33) | [VERIFIED: docs.creem.io/merchant-of-record/finance/payouts] **[CHANGED vs 2026-12-03 research]**: old math applied the fee to the pre-tax price ($5 → fee $0.595, net $4.405). Fee and VAT both come out of the gross price (see Pricing) |
| Payout fee (bank) | "7 USD/EUR or 1% of the payout amount, whichever is higher" plus partner FX fee if currencies differ | [VERIFIED: docs.creem.io/merchant-of-record/finance/payouts] **[CHANGED]**: was "confirm payout costs"; now known |
| Payout fee (USDC on Polygon) | "2% of the payout volume" | [VERIFIED: same page] |
| Payout schedule and minimum | 1st and 15th; minimum 50 USD/EUR; "Payments may be held for 7-12 days for risk assessment" | [VERIFIED: same page] |
| Refund fee | None, but "the original transaction processing fees remain charged" | [VERIFIED: docs.creem.io/merchant-of-record/finance/refunds-and-chargebacks] |
| Chargeback fee | "25 USD/EUR is charged for each chargeback, including early caught chargebacks" | [VERIFIED: same page] **[CHANGED]**: the pricing page says "chargeback protection included", but the docs charge $25 per chargeback. At ~$5/month, one chargeback costs about 7 months of a subscriber's net revenue |
| Creem-initiated refunds | "Creem reserves the right to issue refunds within 60 days of purchase at our discretion" | [VERIFIED: same page] |
| Extra fees to avoid | Abandoned-cart recovery +5%, affiliates +2%, split payments +2% | [VERIFIED: payouts page]. Leave these features off |
| Tax scope claim | The pricing page says "50+ countries"; the docs say "190+ countries" | [VERIFIED: both pages]. This is an internal inconsistency and does not affect integration |

### Merchant of record, sellers and statement

- The legal seller is **Armitage Labs OÜ (Estonia)**: "Creem acts as the merchant of record for the sale of the Product to the Buyer" (Buyer Terms §3.3.1, effective 16.11.2026) [CITED: creem.io/buyer-terms].
- Merchants are supported in **143 countries and territories**, including Germany, the UK and the USA. Purchases are accepted from all countries except a 32-country list (for example Russia, Iran, North Korea, and Crimea/Donetsk/Luhansk/Kherson/Zaporizhzhia) [VERIFIED: docs.creem.io/merchant-of-record/supported-countries]. **The user's tax residence is not recorded in the planning docs. Confirm it is on the list.**
- Customers see **"CREEM.IO\* STORE"** on card statements [VERIFIED: docs.creem.io/for-customers/why-creem-charged-me]. A store name containing "Spotify" would place "Spotify" on bank statements next to the customer's real Spotify Premium charge. That invites "unrecognized charge" chargebacks at $25 each. [ASSUMED: the store name is what is substituted for STORE]
- Merchant Terms (V2.0, 05.08.2026): "Creem processes the Merchant's personal data as a controller" (§16.1). §17.1.2 places "compliance with consumer protection laws" on the merchant. §10.5 lets Creem "withhold or delay any and all Payouts", and §20.4 lets it suspend "without prior notice" [CITED: creem.io/terms].

### Account review and acceptable use

[VERIFIED: docs.creem.io/merchant-of-record/account-reviews/account-reviews.md lines 19-31, 138-167, 188-191]

- **Checklist (verbatim headings):** "Product is live", "Own custom domain" (no `*.vercel.app`, `*.pages.dev` etc.), "No false information", "Privacy Policy & Terms of Service", "Product clearly visible", "**No trademark conflicts**: Your product name must not infringe existing trademarks or create customer confusion", "Pricing is visible", "Acceptable use", "Customer support email".
- **Timing:** "typically completed within 1-2 working days … up to 3 working days". Outcomes are Approved, Changes requested, or **Rejected, which is "a final decision for this store"** with no re-review button. A bad first submission is therefore expensive.
- **Review test purchase:** "CREEM may perform a limited test purchase … may create and apply a one-time 100% discount code." **The integration must handle $0 orders correctly.**
- **Prohibited items relevant to this project (verbatim):**
  - "Third-party content downloaders and rippers that violate platform Terms of Service, including, but not limited to, YouTube, TikTok, Instagram, or **Spotify downloaders**, streaming service rippers, and DRM removal tools" **[CHANGED vs 2026-12-03 research]**: the deep research treated the downloader as "needs clearance". It is now a hard no on Creem.
  - "**Dating sites**"
  - "Personal data products, including … **people-search** or background-check services"
  - "Account and subscription resale, including … shared or resold seats for streaming, music … subscriptions"
- **Merchant duties:** "Use a branded support email" (for example `support@<brand>.com`). "**Users must be able to cancel subscriptions directly from your product.** You can do this via the Cancel Subscription API or by redirecting users to the Creem Customer Portal." "**Respond to customer requests within 3 business days.** If you do not respond within that timeframe, Creem may issue a refund on your behalf."
- **Guidance:** "If you are unsure whether your content is prohibited, contact Creem support with a description or example before you start selling." **Use this route before building anything.**

**Can Creem sell tools built on Spotify data?** Nothing on the prohibited list bans stats, export or dedupe tools in general. The risks are (a) the downloader ban, (b) "No trademark conflicts" for the name, (c) "Any other products that our providers and partners deem too risky", and (d) Merchant Terms §3.4.6, which requires "ensuring that the Product is not in violation of any third-party rights". A tool that breaches the Spotify Developer Terms is therefore a Creem-terms risk too. [VERIFIED: docs and terms above; overall reading is ASSUMED]

### API, checkout, portal and states

- **Base URLs:** `https://api.creem.io` (production) and `https://test-api.creem.io` (test). Auth uses the `x-api-key` header. Prices are integer cents [VERIFIED: docs.creem.io/llms.txt; getting-started/test-mode.md lines 374-377].
- **Create checkout:** `post /v1/checkouts`. `CreateCheckoutRequest` properties include `request_id` ("Identify and track each checkout request"), `product_id`, `units`, `customer`, `success_url` and `metadata`. The response has `checkout_url` [VERIFIED: docs.creem.io/api-reference/endpoint/create-checkout.md lines 78-156, 235].
- **Success redirect** carries `checkout_id`, `order_id`, `customer_id`, `subscription_id`, `product_id`, `request_id` and `signature`. The signature is "a SHA-256 hex digest of the redirect parameters joined with `|`, with `salt={apiKey}` appended". Creem itself says: "For production applications, we recommend using Webhooks" [VERIFIED: full docs lines 14414-14445]. **Use the redirect for UX only. It never grants access.**
- **Customer portal:** `POST /v1/customers/billing` with `{"customer_id": …}`. Portal capabilities: cancel, resume before the period ends, update card, download invoices. It **cannot** pause, change email or refund ("Refunds are your decision"). Emailed portal links last an hour [VERIFIED: features/customer-portal.md lines 19-66, 193-199].
- **Cancel:** `post /v1/subscriptions/{id}/cancel`, body `mode` enum `immediate` | `scheduled` and `onExecute` enum `cancel` | `pause` [VERIFIED: api-reference/endpoint/cancel-subscription.md lines 84-103].
- **Retrieve:** `get /v1/subscriptions` (by `subscription_id` query parameter) [VERIFIED: full docs lines 1913-1916, 18475].
- **Refund:** `post /v1/refunds` [VERIFIED: full docs lines 2104-2107].
- **`SubscriptionStatus` enum, verbatim** [VERIFIED: cancel-subscription.md lines 550-559]:
  ```
  - active
  - canceled
  - unpaid
  - paused
  - trialing
  - scheduled_cancel
  - past_due
  ```
  The prose docs also list "**Incomplete**" ("must complete payment within 23 hours") and "Scheduled Cancel" [VERIFIED: features/subscriptions/introduction, full docs lines 19036-19042]. The OpenAPI enum and the prose disagree, so **unknown statuses must default to deny**.
- **Webhook event types** [VERIFIED: docs.creem.io/code/webhooks.md headings lines 206-1502]: `checkout.completed`, `subscription.active` ("Use only for synchronization, we encourage using `subscription.paid` for activating access"), `subscription.paid` ("Fires for the first payment and every renewal"), `subscription.canceled` (also fires "when a scheduled cancellation takes effect"), `subscription.scheduled_cancel`, `subscription.past_due`, `subscription.unpaid`, `subscription.expired` ("arrives up to a day after the period ended. The event doesn't change the subscription"), `refund.created`, `dispute.created`, `subscription.update`, `subscription.trialing`, `subscription.paused`, plus `credits.*` and `customer_credits.exhausted`, which are not used here.
- **Signature** [VERIFIED: code/webhooks.md lines 145-200]: "Creem signature is sent in the `creem-signature` header … generated using the HMAC-SHA256 algorithm with the webhook secret as the key, and the request payload as the message." The value is lowercase hex. **There is no timestamp and no replay window.** Source IPs are not static ("do not rely on source-IP allowlists"). Cloudflare Bot Fight Mode can block deliveries.
- **Retries** [VERIFIED: code/webhooks.md line 17]: "5 attempts in total — the initial delivery, then retries after 30 seconds, 5 minutes, 30 minutes and 6 hours. Events are not retried after 24 hours … Creem waits up to 15 seconds … Any 2xx status code counts as delivered … Automatic retries keep the event `id`, but a manual resend is sent with a new `id` and `created_at`." **[CHANGED vs 2026-12-03 research]**: the old research said only "retries and duplicate-safe handling" and cited `docs.creem.io/skills/creem-api/WEBHOOKS`, which **now returns 404**. The canonical page is `docs.creem.io/code/webhooks`.
- **Idempotency for API writes:** Creem documents an `Idempotency-Key` header only for product creation and credit operations, not for checkout creation [VERIFIED: full docs lines 29-33]. A duplicate "Subscribe" click creates two checkout sessions, which is harmless: only a completed checkout creates a subscription.
- **Test mode:** separate keys and data. Test cards: `4111 1111 1111 1111` (success), `4507 9900 0000 0028` (declined), `4507 9900 0000 0010` (insufficient funds), `4507 9900 0000 0044` (incorrect CVC). Dashboard "Send test event". The CLI command `creem listen --forward-to <url>` forwards signed events locally [VERIFIED: getting-started/test-mode.md lines 405-410; code/webhooks.md lines 77-81].

### SDKs (verified on official docs and npm)

| Package | Version (npm, 2026-12-03) | Status |
|---------|---------------------------|--------|
| `creem` | 2.3.0 (published 2026-12-02; 2.0.0 on 2026-11-20 broke every method signature) | Official core SDK per docs.creem.io/code/sdks/typescript. **[WARNING: flagged as suspicious by the legitimacy gate (`too-new`) — verify before using.]** |
| `@creem_io/nextjs` | 0.7.0 (2026-11-20) | Official Next.js adapter. **[WARNING: flagged as suspicious (`too-new`) — verify before using.]** |
| `@creem_io/better-auth` | 3.0.0 | Official, only if Better Auth is chosen. Not checked by the gate |
| `creem_io` | 1.1.0 | **Deprecated** ("Please use the 'creem' package instead") |
| `@creem_io/cli` | — | Official CLI (docs.creem.io/code/cli). Dev tool only |

**Recommendation: do not install an SDK.** The phase needs only four REST calls (create checkout, billing link, cancel, retrieve) and one HMAC. The SDK shipped four releases in 13 days, including a breaking 2.0. Plain `fetch` plus `node:crypto` avoids the churn and the gate checkpoint. If the planner still wants `creem`, pin an exact version that is at least 7 days old and add a `checkpoint:human-verify` task first.

## Package Legitimacy Audit

| Package | Registry | Age | Downloads | Source Repo | Verdict | Disposition |
|---------|----------|-----|-----------|-------------|---------|-------------|
| creem | npm | created 2025-04-03; latest 1 day old | 55,374/wk | github.com/armitage-labs/creem | [SUS] too-new | Not recommended. If used: pin, plus checkpoint |
| @creem_io/nextjs | npm | created 2025-11-18; latest 13 days old | 2,324/wk | github.com/armitage-labs/creem | [SUS] too-new | Not recommended. If used: pin, plus checkpoint |

No postinstall scripts on either package (`npm view … scripts.postinstall` returned nothing).
**Packages removed due to [SLOP]:** none. **Packages flagged [SUS]:** creem, @creem_io/nextjs (planner inserts `checkpoint:human-verify` only if it chooses to install them).
**Recommended install for this phase:** none.

## Architecture Patterns

### System architecture diagram

```
[Signed-in user] --"Subscribe"--> [POST /billing/checkout (server)]
      |                               | reads session user_id; request_id = opaque billing ref
      |                               v
      |                     Creem POST /v1/checkouts --> checkout_url
      |<------------- 303 redirect ---------------------------'
      v
[Creem hosted checkout] --pays--> Creem (MoR: tax, card, invoice)
      |                                   |
      | success_url (UX only, no grant)   | webhook (creem-signature)
      v                                   v
[Success page: "activating…"     [POST /webhooks/creem]
 polls own entitlement API]        1. read RAW body  2. HMAC-SHA256 + timingSafeEqual
                                   3. INSERT event_id ON CONFLICT DO NOTHING (inbox)
                                   4. map subscription.status -> subscriptions row (upsert, newer-wins)
                                   5. 200 within 15s (heavy work async)
                                          |
                                          v
                                 [subscriptions table] <--- [reconcile job: GET /v1/subscriptions
                                          |                   for non-terminal + stale rows; alerts]
                                          v
[Paid tool API] --> hasEntitlement(user) --> allow / 402

[Account > Billing] --> "Manage" -> POST /v1/customers/billing (customer_id from DB) -> portal
                   --> "Cancel subscription" (2-step, §312k) -> POST /v1/subscriptions/{id}/cancel mode=scheduled
                   --> "Withdraw from contract" (≤14 days, EU, Art. 11a) -> cancel immediate + POST /v1/refunds
```

### Data model (minimal)

```
billing_customers(user_id PK/FK, creem_customer_id UNIQUE, created_at)
subscriptions(id = creem subscription id PK, user_id FK, product_id, status text,
              current_period_end timestamptz, canceled_at, provider_updated_at timestamptz,
              last_event_id, updated_at)
webhook_events(event_id PK, event_type, object_id, received_at, processed_at, error text,
               payload jsonb)   -- payload retained 90 days, then nulled
```

- Link users through `request_id` (our opaque ref) and also through `metadata.user_ref`. Metadata is echoed on `subscription.*` payloads [VERIFIED: webhooks.md sample `"metadata"` on subscription objects]. **Never** link by email alone, because a customer can pay with a different email.
- **Ordering:** write only if `object.updated_at >= provider_updated_at` (newer wins). Events can arrive out of order, and retries can take up to 6h.

### Status-to-entitlement table (proposal; grace policy is a user decision)

| `status` | Grants access? |
|----------|----------------|
| `active` | yes |
| `trialing` | yes (no trial planned) |
| `scheduled_cancel` | yes, until `current_period_end_date` |
| `past_due` | **user decision**: recommend yes for a 3-day grace, then no |
| `unpaid`, `canceled`, `paused` | no |
| anything else (for example `incomplete`) | no (default deny) |

`refund.created` and `dispute.created` revoke immediately: cancel the subscription immediately via the API if it is not already canceled.

### Anti-patterns to avoid

- Granting on the success redirect or on `checkout.completed` alone. Use subscription status (the docs recommend `subscription.paid`).
- Parsing JSON before verifying the HMAC. A framework body parser changes the bytes. Read the raw body first.
- Comparing signatures with `===`. Use `crypto.timingSafeEqual` on equal-length buffers.
- Trusting `customerId` or `productId` from client query or props (Creem's own Next.js docs warn about this).
- Doing slow work before replying. Over 15s counts as a failure and triggers a retry.
- One webhook secret or API key across test and live. Use separate environment variables and assert the mode at boot.

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| VAT/GST calculation, invoices | Tax engine | Creem MoR (`tax_mode`, invoices) | Creem is the legal seller |
| Card update, invoice download, resume | Custom billing UI | Creem customer portal link | Hosted and maintained |
| Payment retry/dunning | Own retry scheduler | Creem `past_due` handling ("Creem will automatically retry the payment") | Built in |
| HMAC | Custom crypto | `node:crypto` `createHmac('sha256')` + `timingSafeEqual` | Standard library |
| Lifecycle emails (receipts) | Own receipt mailer | Creem receipts | Already sent. Send only the legally required extras (see Compliance) |

## Pricing Research

### Comparables (prices checked 2026-12-03)

| Service | Model | Price | Source |
|---------|-------|-------|--------|
| Soundiiz Premium | Subscription | €5/month or €39/year (€3.25/month); Creator €9.50/month | [VERIFIED: soundiiz.com/pricing.md] |
| TuneMyMusic Premium | Subscription | $4.50/month or $24/year | [CITED: tunemymusic.com/help] |
| stats.fm Plus/Pro | App Store IAP, multiple tiers | Plus $4.99–$20.99, Pro $5.99–$13.99 (US store; model not stated, docs elsewhere say one-time) | [CITED: apps.apple.com/us/app/id1526912392] |
| Skiley PRO | One-time IAP | €9.99 (DE App Store) | [CITED: third-party search summary; LOW] |
| Receiptify | Free | No paid tier shown | [CITED: receiptify.herokuapp.com] |
| Last.fm Pro | Subscription | not retrieved (HTTP 402) | no observation |

Most comparables are free or one-time single tools, while the subscription-priced ones cluster at **$4.50–€5/month**, with annual plans roughly half that.

### Margin examples (current Creem fee on the tax-inclusive total; tax-inclusive pricing; before infra, support and refunds)

| Price | Customer | Creem fee | VAT | Net to you | Net % |
|-------|----------|-----------|-----|-----------|-------|
| $3.99 | US (0% tax assumed) | $0.56 | $0 | $3.43 | 86% |
| $3.99 | DE 19% | $0.56 | $0.64 | $2.80 | 70% |
| $4.99 | US | $0.60 | $0 | $4.40 | 88% |
| $4.99 | DE 19% | $0.60 | $0.80 | **$3.60** | 72% |
| $4.99 | FR 20% | $0.60 | $0.83 | $3.56 | 71% |
| $7.99 | US | $0.71 | $0 | $7.28 | 91% |
| $7.99 | DE 19% | $0.71 | $1.28 | $6.00 | 75% |

- **Payout fee:** 25 EU subscribers at $4.99 give $90 net per month. One $7 payout cuts that to $3.32 per subscriber. At 100 subscribers it is $3.53; at 500, $3.56.
- **Breakeven:** the deep research's illustrative $30–50/month infrastructure needs about **9–14 EU subscribers at $4.99**.
- **One chargeback** ($25 plus the lost fee) erases about 7 months of one subscriber's net revenue.
- **Recommendation for the user to decide:** $4.99/month tax-inclusive (matches Soundiiz/TuneMyMusic). An annual plan is out of scope for HUB-03 ("monthly").

## Compliance (subscription law, privacy, retention)

Not legal advice. Sources are official pages or law-firm summaries. Statute text was not read.

| Topic | Status (2026-12) | Implication | Tag |
|-------|------------------|-------------|-----|
| EU 14-day withdrawal (CRD) | Creem Buyer Terms §8: EU/EFTA/UK consumers "may have the statutory right to withdraw … within 14 days". §8.2 covers express consent to immediate delivery and "aware of the loss of their right of withdrawal" | For a digital *service* (SaaS), losing the right needs full performance. Otherwise a proportionate refund is due. Policy: refund pro rata or in full on withdrawal within 14 days | [CITED: creem.io/buyer-terms]; service/content distinction [ASSUMED] |
| EU withdrawal function ("withdrawal button"), Art. 11a CRD via Dir. (EU) 2023/2673 | **In force since 19 June 2026**. Germany implements it as § 356a BGB, available for the whole withdrawal period. A clearly labelled link is enough. Extra information duties from 27 Sept 2026 | Whose interface carries it (Creem checkout/portal or our site) is unclear. Cheapest safe option: our own "Withdraw from contract" flow (label, statement, confirm) shown for 14 days | [CITED: IHK, Freshfields, KL Gates, Pinsent Masons summaries] |
| German Kündigungsbutton § 312k BGB | In force since 1 July 2022, for paid continuing contracts concluded online | Two-step flow on our site ("Verträge hier kündigen", then a confirmation page with "jetzt kündigen") calling `cancel mode=scheduled`, plus a confirmation email. Satisfies Creem's "cancel directly from your product" too | [CITED: Bitkom guide via search]; exact labels [ASSUMED from training] |
| EU Digital Fairness Act | **Proposed** 11 Nov 2026. Not in force | Monitor only | [CITED: commission.europa.eu review-eu-consumer-law] |
| FTC click-to-cancel | The 2024 rule was **vacated** by the 8th Cir. (July 2025). The FTC restarted with an **ANPRM** (FR 13 Mar 2026, comments closed 13 Apr 2026). No NPRM or final rule found. ROSCA and Section 5 still apply | Nothing new to build. The same flows cover ROSCA | [CITED: govinfo FR 2026-04952; Covington, Kelley Drye] |
| California ARL (AB 2863) | Effective 1 July 2025: express affirmative consent; cancel via the same channel; "annual reminder that includes the renewal frequency, amount charged and clear instructions for cancellation"; keep consent proof "a minimum of three years or one year following contract termination", whichever is longer | Checkout CTA shows renewal terms next to the button. Store a consent record (text version, timestamp). Send an annual reminder email. Online cancel (already covered) | [CITED: btlaw.com alert] |

**Privacy and processor list for billing (privacy policy and RoPA):**
- **Creem (Armitage Labs OÜ, Estonia)** acts as an *independent controller* for buyer payment data as merchant of record (Buyer Terms §3.3.1; Merchant Terms §16.1 "controller") [CITED]. List it as a recipient, not as our processor.
- We hold only: `creem_customer_id`, `subscription_id`, status, period end, event log and consent record. **No card data.**
- The existing stack's processors (host, Postgres, email) also handle billing state.
- Creem receives our user's email and our opaque `request_id`/metadata. Do **not** put the user's email, name or Spotify data in metadata.

**Retention (proposal, user to confirm):**
- Webhook payloads: 90 days, then null `payload` and keep the row.
- Subscription and consent records: account lifetime plus `max(3 years, 1 year after termination)` (California ARL floor).
- Payout statements and Creem reverse invoices: the statutory bookkeeping period of the user's tax residence. Creem keeps the sales invoices as seller. [ASSUMED: periods depend on unknown residence]

## Phase Order: Should Phase 3 merge into Phase 4?

**Yes. Fold it in.** The evidence:
1. Creem live review requires "Product is live" and "Product clearly visible", and a rejection is final. Submitting with no paid tool risks a permanent rejection of the store [VERIFIED].
2. Test mode is fully isolated and needs no review [VERIFIED]. All billing code can be built and tested before any tool clears.
3. The first paid tool is itself uncertain:
   - The downloader is banned on Creem.
   - API-dependent tools depend on Spotify extended access (organisation plus 250k MAU, per the deep research).
   - Spotify Developer Policy IV.3(b) *does* permit "the sale of, or sale of access to, a Non-Streaming SDA" [CITED: developer.spotify.com/policy, effective 15 May 2025], so a subscription is not banned per se. But III.13 bars "creating new or derived listenership metrics … building profiles of users", which threatens the stats and tracking tools.
   - The most plausible first tool is playlist export, dedupe, or uploaded-history analysis, subject to Phase 4 clearance.

**Recommended shape:** "Phase 4, first slice = first cleared tool + HUB-03 billing." Build billing in test mode (≈5 days) whenever convenient, then flip to live in one release with the tool. Changing ROADMAP.md is the user's call; this research does not edit it.

## Common Pitfalls

### Pitfall 1: Store rejected permanently at first review
**What goes wrong:** The store is submitted with "SpotifyHub" as the name, no live tool, or a finder that reads as dating or people-search. The result is "Rejected — a final decision for this store."
**How to avoid:** Rename first. Email Creem support with a description of the finder (music community, adults, opt-in contact; not dating) and of each tool. Get a written answer, and submit only when the tool and pricing page are live.
**Warning signs:** "Changes requested" mentioning trademark or acceptable use.

### Pitfall 2: The reviewer's $0 order breaks the entitlement logic
**What goes wrong:** Creem applies a 100% discount for its test purchase. Code that asserts `amount_paid > 0`, or that waits for a payout-related field, never grants access, and the reviewer sees a broken product.
**How to avoid:** Grant on subscription `status`, not on amount. Add a test with a 100% discount code in test mode.

### Pitfall 3: Manual resend bypasses deduplication
**What goes wrong:** A manual resend arrives "with a new `id`", so the inbox treats it as new and could apply an old state over a newer one.
**How to avoid:** Use the newer-wins write on `object.updated_at`. Make state writes idempotent upserts. Side effects (emails) key on `(subscription_id, status, period_end)`.

### Pitfall 4: Missed events after 24h
**What goes wrong:** An endpoint outage longer than about 6.5h of retries (hard stop at 24h) leaves state stale forever.
**How to avoid:** Run an hourly reconcile job that calls `GET /v1/subscriptions?subscription_id=` for rows not in a terminal state, and any row whose `current_period_end` has passed. Alert when an event has been unprocessed for more than 15 minutes.

### Pitfall 5: `subscription.expired` misread as a terminal event
**What goes wrong:** The docs say the event "doesn't change the subscription" and "status will be terminal only when status is changed to `canceled`". Revoking on `expired` cuts off customers whose payment retry later succeeds.
**How to avoid:** Revoke only on status.

### Pitfall 6: Raw body lost by the framework
**What goes wrong:** Next.js, Express or Hono middleware parses JSON, the HMAC is computed over re-serialized JSON, and every event fails.
**How to avoid:** Read `await req.text()` (or a raw buffer) before parsing, and add a unit test with a byte-exact fixture.

### Pitfall 7: WAF or bot protection blocks webhooks
**What goes wrong:** Cloudflare Bot Fight Mode cannot be skipped with custom rules (Creem docs), and Turnstile is in the candidate stack.
**How to avoid:** Add a route-level exemption for `/webhooks/creem`. Verify with `creem listen` and a dashboard test event on the production host.

### Pitfall 8: Statement-descriptor chargebacks
**What goes wrong:** "CREEM.IO\* <store>" is unfamiliar, and $25 per dispute erodes margin.
**How to avoid:** Pick a recognisable neutral store name, say in the receipt and FAQ "appears as CREEM.IO\* <name>", and keep a fast refund path (refunds cost the fee but no $25).

## Code Examples

### Webhook verification (zero dependencies)
```typescript
// Source: docs.creem.io/code/webhooks (header `creem-signature`, HMAC-SHA256, raw body, hex)
import { createHmac, timingSafeEqual } from "node:crypto";

export function verifyCreem(rawBody: string, header: string | null, secret: string): boolean {
  if (!header) return false;
  const expected = createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8"), b = Buffer.from(header, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
```

### Entitlement check
```typescript
// Status values verbatim from SubscriptionStatus enum (cancel-subscription.md:550-559)
const GRANT = new Set(["active", "trialing", "scheduled_cancel"]);
export function entitled(s: { status: string; current_period_end: Date } | null, now = new Date()) {
  if (!s) return false;
  if (s.status === "past_due") return now.getTime() < s.current_period_end.getTime() + 3 * 864e5; // grace: user decision
  return GRANT.has(s.status) && (s.status !== "scheduled_cancel" || now < s.current_period_end);
}
```

### Server-created checkout
```typescript
// Fields verbatim from CreateCheckoutRequest (create-checkout.md:78-156); response field `checkout_url`
const res = await fetch(`${CREEM_BASE}/v1/checkouts`, {
  method: "POST",
  headers: { "x-api-key": CREEM_API_KEY, "Content-Type": "application/json" },
  body: JSON.stringify({
    product_id: MONTHLY_PRODUCT_ID,          // from server config, never from client
    request_id: billingRef,                  // opaque, maps to session user
    success_url: `${ORIGIN}/account/billing?pending=1`,
    metadata: { user_ref: billingRef },      // no email/PII
  }),
});
if (!res.ok) throw new Error(`creem checkout ${res.status}`);
const { checkout_url } = await res.json();
```

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `creem_io` npm wrapper | `creem` core SDK 2.x (one request object per method) | 2.0.0 on 2026-11-20 | Ignore old tutorials. We use REST anyway |
| Webhook doc at `/skills/creem-api/WEBHOOKS` | `/code/webhooks` | before 2026-12-03 (old URL 404) | Update references in the deep research |
| FTC Click-to-Cancel rule | Vacated (2025); ANPRM (Mar 2026) | 2025–2026 | State laws (California ARL) are the binding US floor |
| EU: withdrawal only by declaration | Mandatory online withdrawal function | 19 June 2026 | Add a withdrawal flow |
| Lemon Squeezy as MoR fallback | Closed to new sellers 16 Nov 2026; stops processing 31 Mar 2027 | Nov 2026 | Remove it from the fallback list |

**Fallbacks if Creem is unsuitable (brief):** Paddle 5% + 50¢ [CITED: paddle.com/pricing]. Polar Starter 5% + 50¢ (Pro $20/month at 3.8% + 40¢) [VERIFIED: polar.sh/docs/merchant-of-record/fees.md]. Stripe Managed Payments 3.5% plus Stripe processing [CITED: third-party summaries; LOW]. Lemon Squeezy is not viable (shutting down) [CITED: Creem docs plus press; Lemon Squeezy's own announcement not read]. Each has its own acceptable-use review; the same name and downloader issues apply.

## Assumptions Log

| # | Claim | Section | Risk if Wrong |
|---|-------|---------|---------------|
| A1 | The store name replaces "STORE" in the descriptor | Creem MoR | Minor: descriptor wording in FAQ |
| A2 | The reading that Spotify-data tools are allowed on Creem except the downloader | Acceptable use | High: review rejection. Mitigated by written pre-clearance |
| A3 | Digital service vs content distinction for loss of withdrawal right | Compliance | Medium: refund policy wrong |
| A4 | Exact §312k button labels | Compliance | Low/Medium: warning letter (Abmahnung) risk in DE |
| A5 | Which party (Creem or us) owes §312k, § 356a and ARL duties | Compliance | Medium. Building the flows on our site covers both readings |
| A6 | Retention periods for payout records | Retention | Low: depends on tax residence |
| A7 | US sales tax of 0% in the margin table | Pricing | Low: some states tax SaaS, which lowers net slightly |
| A8 | 3-day `past_due` grace | Entitlement | Low: product policy |
| A9 | REST response field `customer_portal_link` for `/v1/customers/billing` (SDK shows `customerPortalLink`) | API | Low: check in test mode |
| A10 | Effort estimate | Effort | Medium |

## Open Questions

1. **Brand name.** Creem review and Spotify Policy VI.2 both block "SpotifyHub". This needs a decision before any review submission or domain purchase.
2. **Will Creem accept the finder on the same domain?** Ask support in writing. If no, host the finder on a separate domain from the paid tools.
3. **User's tax residence and legal form** (individual or business). This affects Creem eligibility, payout identity matching and bookkeeping.
4. **First paid tool.** Phase 4 decides it. Billing ships only with it.
5. **`past_due` grace and the refund/withdrawal policy** (pro rata or full).

## Environment Availability

| Dependency | Required By | Available | Version | Fallback |
|------------|------------|-----------|---------|----------|
| Node.js | Server code | ✓ | v26.13.1 | — |
| npm | Tooling | ✓ | 11.20.0 | — |
| Creem account (test mode) | All tasks | ✗ (not verified) | — | Creem's agent sandbox: `POST https://test-api.creem.io/v1/sandboxes` returns a test store and key without signup [CITED: docs.creem.io/llms.txt] |
| Creem CLI (`creem listen`) | Local webhook testing | ✗ | — | `npx @creem_io/cli` or a tunnel (ngrok, cloudflared) |
| Custom domain with legal pages | Live review | ✗ | — | **Blocking for live, not for test** |
| Application, auth, DB | Everything | ✗ (no app code) | — | Phase 1 must exist first |

## Effort Estimate (solo developer, assumes Phase 1 auth and DB exist)

| Work | Person-days |
|------|-------------|
| Creem pre-clearance email, test store, product, env/secrets split | 0.25 |
| Schema (3 tables) + entitlement function + tests | 0.5 |
| Checkout route + pending/success UX | 0.5 |
| Webhook endpoint (raw body, HMAC, inbox, newer-wins upsert, revoke on refund/dispute) + tests | 1.0 |
| Paid-area gate on tool APIs + hub shell | 0.5 |
| Cancel (§312k two-step), withdrawal flow (14-day, refund), portal link | 0.75 |
| Reconcile job + alerts + admin billing view (read-only, audit) | 0.75 |
| Pricing page, renewal disclosure at CTA, consent record, annual reminder email, legal-page billing sections | 0.5 |
| Test-mode matrix (cards, cancel/resume, past_due, refund, dispute, $0 order, resend) | 0.75 |
| **Total** | **≈5.5 (range 4.5–7)** plus 1–3 working days of calendar wait for Creem review |

This matches the launch-order advisor's 4–7 days.

## Validation Architecture

### Test Framework
| Property | Value |
|----------|-------|
| Framework | Vitest [ASSUMED: no stack chosen; any TS runner works] |
| Config file | none — see Wave 0 |
| Quick run command | `npx vitest run src/billing` |
| Full suite command | `npx vitest run` |

### Phase Requirements → Test Map
| Req ID | Behavior | Test Type | Automated Command | File Exists? |
|--------|----------|-----------|-------------------|-------------|
| HUB-03 | Valid HMAC accepted; tampered body, wrong secret, missing header and length mismatch rejected | unit | `npx vitest run src/billing/verify.test.ts` | ❌ Wave 0 |
| HUB-03 | Status→entitlement table, including unknown status deny and past_due grace | unit | `npx vitest run src/billing/entitlement.test.ts` | ❌ Wave 0 |
| HUB-03 | Duplicate event id is a no-op; older `updated_at` does not overwrite newer; manual-resend (new id, old state) is a no-op | integration (DB) | `npx vitest run src/billing/webhook.int.test.ts` | ❌ Wave 0 |
| HUB-03 | Paid API returns 402/403 without entitlement and 200 with it; forged success URL grants nothing | integration | `npx vitest run src/billing/gate.int.test.ts` | ❌ Wave 0 |
| HUB-03 | refund.created / dispute.created revoke | integration | same file as webhook | ❌ Wave 0 |
| HUB-03 | Reconcile job corrects drift from a stubbed `GET /v1/subscriptions` | integration | `npx vitest run src/billing/reconcile.test.ts` | ❌ Wave 0 |
| HUB-03 | End-to-end in Creem test mode: success card, declined card, cancel/resume in portal, 100% discount $0 order, dashboard "Send test event", manual resend | manual (checklist) | `npx @creem_io/cli listen --forward-to http://localhost:3000/webhooks/creem` | ❌ |
| QUAL-02 | §312k cancel flow and withdrawal flow reachable without login friction, keyboard accessible | e2e / manual | Playwright if adopted [ASSUMED] | ❌ |

### Sampling Rate
- **Per task commit:** `npx vitest run src/billing`
- **Per wave merge:** `npx vitest run`
- **Phase gate:** Full suite green plus the manual test-mode checklist signed off before `/gsd-verify-work`.

### Wave 0 Gaps
- [ ] Test runner install and config (none exists; no app yet)
- [ ] Byte-exact webhook fixtures for each event type (copied from docs.creem.io/code/webhooks samples), signed in the test with a fixed secret
- [ ] Test DB fixture for the inbox and subscriptions tables

## Security Domain

### Applicable ASVS Categories
| ASVS Category | Applies | Standard Control |
|---------------|---------|-----------------|
| V2 Authentication | yes (reuse) | Phase 1 session. Checkout and portal routes require a session |
| V3 Session Management | yes (reuse) | Phase 1 |
| V4 Access Control | yes | Server-side `entitled()` on every paid API; portal link from the DB customer id of the session user (no IDOR) |
| V5 Input Validation | yes | Verify HMAC first, then schema-validate the payload (zod or equivalent) and ignore unknown event types with 200 |
| V6 Cryptography | yes | `node:crypto` HMAC-SHA256 + `timingSafeEqual`. Never hand-roll |
| V7 Logging | yes | Log event id, type and outcome. Never log secrets, full payloads with email, or API keys |
| V14 Config | yes | Separate test and live keys and secrets; boot-time assertion that the key prefix matches the environment |

### Known Threat Patterns
| Pattern | STRIDE | Standard Mitigation |
|---------|--------|---------------------|
| Forged webhook | Spoofing | HMAC over raw body, constant-time compare |
| Replayed old webhook (no timestamp in signature) | Tampering | Event-id inbox plus newer-wins on `updated_at` |
| Forged success redirect | Elevation | Redirect never grants; webhook or reconcile only |
| Client-chosen product or customer id | Tampering | Server derives everything from the session and config |
| Webhook flood or DoS | DoS | Verify the signature before any DB write; cheap 401 |
| Test key in production | Tampering | Env assertion at boot |

## Gaps vs 04-DRAFT.md

| # | Severity | Gap | Fix |
|---|----------|-----|-----|
| G1 | **BLOCK** | The draft does not mention Creem's review prerequisites: live product, custom domain, legal pages, visible pricing, branded support email, "No trademark conflicts". Rejection is final | Add a pre-review gate task: rename, pre-clear in writing with Creem support, checklist sign-off |
| G2 | **BLOCK** | The brand "SpotifyHub" conflicts with Creem's trademark check and Spotify Policy VI.2 ("should not begin with 'Spot'") | User decision on the neutral brand before review, domain or descriptor |
| G3 | **BLOCK** | Phase 4's HUB-02 downloader cannot be sold on Creem ("Spotify downloaders" prohibited). The draft relies on generic "clearance" | Mark it permanently out of the subscription. Update the Phase 4 draft |
| G4 | **FLAG** | Phase order: billing can't go live without a tool | Fold into Phase 4's first-tool slice. Build in test mode first |
| G5 | **FLAG** | "Store event IDs before processing" alone is insufficient: manual resends carry new ids, and there are no retries after 24h | Newer-wins upsert, plus reconcile job with an explicit schedule |
| G6 | **FLAG** | Missing EU withdrawal function (in force since 19 June 2026) and German §312k cancel button. The draft offers only "portal access and cancellation instructions" | Add both flows on our site |
| G7 | **FLAG** | Missing California ARL items: consent record retention (3y or termination+1y), annual reminder, renewal disclosure at CTA | Add to the pricing/checkout task and the email task |
| G8 | **FLAG** | Margin research used the pre-tax fee base | Use the margin table above for the price decision |
| G9 | **FLAG** | $0 review purchase (100% discount) not covered | Add to the test matrix |
| G10 | **FLAG** | `subscription.expired` and the `incomplete` status are not handled; unknown statuses must deny | Status table above |
| G11 | **FLAG** | Finder may be read as "Dating sites" or "people-search" on the reviewed domain | Written pre-clearance; neutral copy; separate domain if needed |
| G12 | **FLAG** | No processor/recipient list or retention periods | Use the Compliance section |
| G13 | **FLAG** | Support-response duty (3 business days, or Creem refunds for you) not in operations | Add a support SLA to the operations task |

## Sources

### Primary (HIGH)
- docs.creem.io/llms.txt and llms-full.txt (index plus full docs, fetched 2026-12-03)
- docs.creem.io/code/webhooks: header, HMAC, retries, event list
- docs.creem.io/merchant-of-record/account-reviews/account-reviews: checklist, prohibited list, support duties
- docs.creem.io/merchant-of-record/finance/payouts; finance/refunds-and-chargebacks; supported-countries
- docs.creem.io/api-reference/endpoint/create-checkout, cancel-subscription (OpenAPI enums)
- docs.creem.io/getting-started/test-mode; features/customer-portal; code/sdks/typescript
- creem.io/pricing; creem.io/terms (Merchant Terms V2.0, 05.08.2026); creem.io/buyer-terms (16.11.2026)
- developer.spotify.com/policy (effective 15 May 2025): IV.2, IV.3, III.13, VI.2
- npm registry (`npm view`) and the gsd package-legitimacy gate
- soundiiz.com/pricing.md; polar.sh/docs/merchant-of-record/fees.md

### Secondary (MEDIUM)
- paddle.com/pricing; tunemymusic.com/help; apps.apple.com stats.fm listing
- govinfo.gov FR 2026-04952 (FTC ANPRM); Covington, Kelley Drye, Greenberg Traurig summaries
- IHK pages, Verbraucherzentrale, Bitkom guide (§ 356a / § 312k BGB); Freshfields, KL Gates, Pinsent Masons, Taylor Wessing (Art. 11a)
- btlaw.com (California AB 2863); commission.europa.eu (DFA proposal)

### Tertiary (LOW)
- Lemon Squeezy shutdown and Stripe Managed Payments rates (Creem docs plus third-party blogs; Lemon Squeezy's own announcement not read)
- Skiley pricing (search summary)

## Metadata

**Confidence breakdown:**
- Creem integration mechanics: HIGH. Read verbatim from official docs and OpenAPI this session.
- Creem acceptability of this business: MEDIUM. The prohibited list is explicit; how it applies to the finder and name needs Creem's written answer.
- Legal/compliance: MEDIUM-LOW. Secondary summaries only; needs professional review before launch.
- Pricing comparables: MEDIUM.

**Research date:** 2026-12-03
**Valid until:** 2027-01-03 for Creem (fast-moving docs and SDK) and 2027-03-03 for legal items. Recheck FTC and DFA status before launch.
