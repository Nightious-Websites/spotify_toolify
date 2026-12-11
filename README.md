# Toolify

> [!IMPORTANT]
> **This project is archived and no longer in development.**
> Toolify was meant to be a set of tools for Spotify listeners. Its first feature was a "find my Audio Twin" finder that helps people track down the stranger their 2026 Wrapped matched them with. It was shelved before launch because several established services already do this. The code stays up for anyone who wants to look at it or pick it up.

Toolify is not affiliated with or endorsed by Spotify AB.

## The idea

At the end of 2026, Spotify Wrapped showed each listener an anonymous "Audio Twin": someone with very similar listening taste. Wrapped doesn't tell you who that person is, only a few clues.

Toolify's finder was a free community board for meeting them:

- **Post your clues.** Share what Wrapped told you about yourself and about your twin: rough location, genre, top artists and similar hints.
- **Compare candidates.** The finder ranks other people's posts against yours and shows which clues agree, which are missing and which conflict. It treats matches as evidence, never as proof.
- **Connect safely.** Contact details are shared only after both people accept a request, and only the details each person chose to share. Reporting, blocking, moderation, expiring posts and anti-scraping limits were built in from the start.

Later stages were planned but never started: a partner network with other finder sites, then a small set of paid tools for your own listening data under one subscription. Everything is in `.planning/ROADMAP.md`.

## Where it stopped

| Part | State |
|------|-------|
| Landing page and launch-list signup | Built and tested |
| Finder: posts, matching, requests, contact sharing, moderation | Built and tested |
| Finder extras: reactions, playlist links, notifications, daily match email, settings, data export, admin pages, Spanish and Portuguese drafts | Built and tested; the owner's final design review was still open |
| Deployment | Never deployed (see below) |

## Technologies

- **[Astro](https://astro.build)**: the website framework, in TypeScript
- **[Cloudflare Workers](https://workers.cloudflare.com)**: hosting and server code
- **Cloudflare D1** (SQLite): the database
- **Cloudflare Turnstile**: bot checks on forms
- **[Better Auth](https://www.better-auth.com)**: email sign-in codes, with no passwords
- **Vitest** and **Playwright** with axe-core: unit tests, browser tests and accessibility checks
- **GSD** (in `.planning/`) for planning, plus **Impeccable** and **Refero** for design review and references

## Running it locally

You need Node 22 or newer. Everything runs on your machine, and nothing logs in to Cloudflare.

```bash
npm ci                          # install
npm run preview -- --port 8790  # build and open the site at http://localhost:8790
npm test                        # unit tests
```

Sign-in codes aren't emailed locally. They're printed in the server output as a `MAIL_STUB` line.

## Picking it up

All the project history is in `.planning/`:

- `PRODUCT.md` and `.planning/PROJECT.md`: what the product is and why
- `.planning/ROADMAP.md`: every phase, done and planned
- `.planning/STATE.md`: where work stopped and what comes next
- `.planning/phases/02.1-finder-slice-1b/.continue-here.md`: the exact handoff from the last session

Work was done with [GSD](https://www.npmjs.com/package/@opengsd/gsd-core) in Claude Code. To continue, open the project and run `/gsd-resume-work`. Work stopped at the owner's design review of the last finder slice. After that review, the remaining steps are a final verification pass, then the deployment steps below.

### Before it could go live

These steps need real accounts and decisions:

- Choose a domain and a legal entity, and run a trademark check on the name.
- Create the Cloudflare D1 database and the Turnstile widget, and set the real secrets.
- Pick an email provider for sign-in codes and the daily match email, and verify the sending domain.
- Have a lawyer review the privacy notice and terms. The controller and governing-law values are still placeholders.
- Get a human review of the Spanish and Portuguese text.
- Replace or license the home page artwork. The images in `public/art/` are crops of third-party campaign art, used only as pre-launch placeholders.

## Credits

City data © [GeoNames](https://www.geonames.org), CC BY 4.0.
