# Phase 1: Toolify Landing and Waitlist — notes

**Status:** Split out of the finder phase on 2026-12-03 (user decision) so the landing page ships in days and isn't blocked by finder decisions. Not approved for execution. Run `/gsd-discuss-phase 1` → `/gsd-ui-phase 1` → `/gsd-plan-phase 1` first. Source: the former WP0 / slice 0 of `../02-free-audio-twin-finder/02-DRAFT.md`.

**Stack:** Astro on Cloudflare Workers (confirmed 2026-12-03, `PRODUCT.md`). Waitlist storage (D1 or KV) and the double opt-in email sender are open; `02-RESEARCH.md` warns about Cloudflare Email Service beta quotas, so Resend is the likely sender.

## Carried decisions (2026-12-03, user)

- **Brand:** Toolify, domain `toolify.services`. No "Spotify" or "Spot" in the name, domain, identifiers, sender address or cookies. "for Spotify" may be used descriptively. Footer: "Not affiliated with or endorsed by Spotify AB."
- **Audio Twin teaser (amended 2026-12-03, replaces "landing page only, no Audio Twin content"):** the site is an Audio Twin finder first. The page announces the coming finder ("finder coming soon") with a waitlist that notifies people at launch, plus a short "More tools coming, stay tuned" section with an optional, unticked "email me when new tools launch" opt-in (double opt-in, unsubscribe). The finder itself is still built in Phase 2. No Audio Twin clue data is collected. "Audio Twin" and "Spotify Wrapped" are descriptive text only, never a brand.

## Scope (HOME-01, BRAND-01, LEGAL-01 waitlist scope; 1–2 pd)

Register `toolify.services` (after the trademark check). Build a single static Toolify page that explains the coming Audio Twin finder, with a short "more tools coming" section. Email waitlist for the finder launch, plus a separate optional opt-in for new tools: unticked consent checkboxes, double opt-in confirmation, unsubscribe link. Privacy notice covering the waitlist (lawful basis Art 6(1)(a)). Turnstile on the form, verified server-side.

## Acceptance

- Legal pages are live before the first email address is collected.
- Only confirmed emails are stored; a submission without a valid Turnstile token is rejected.
- The footer shows the non-affiliation line. A grep of the domain, cookies, sender and identifiers finds no "spotify".

## Launch blockers (block deploy, not build)

Trademark knockout search for TOOLIFY (classes 9, 35, 42), confirmation that the `toolify.services` registration is the user's, and the legal entity form.
