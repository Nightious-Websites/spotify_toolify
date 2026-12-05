# Copy decks, DRAFT (owner approves at the direction stop)

Status: **DRAFT.** Nothing here ships until the owner approves it. Then `src/config/site.ts` is updated and the copy-freeze baseline is re-recorded.

**Frozen, never redrafted:** `updates.consent`, `updates.consentNote`, `updates.emailLabel`, `updates.emailHelper`, `updates.emailPlaceholder`, `updates.submit*`, `updates.success*`, all of `errors`, `remove`, `footer`, `legal`, `privacy`, `terms`, `notFound`, the example label "Example only. Not a real person.", and the example rows.

**Honesty rule for big numbers:** only true product facts go in big type: 60-day post expiry, 18+, zero logins, 3 steps, 4 example clues. No user counts, match rates or invented stats.

Current copy (baseline) is in `src/config/site.ts`.

---

## A. Dark editorial: long-read voice, numbered, annotated

| Slot | Current | Draft |
|---|---|---|
| hero.eyebrow | Audio Twin finder | *(dropped; the issue line does its job: "No. 01, The Audio Twin issue")* |
| hero.h1 | Look for your Audio Twin | **Somewhere out there, someone listened like you.** |
| hero.sub | Post the clues from your 2026 Wrapped… | Wrapped gave you an Audio Twin and no way to reach them. Post the clues, read the evidence, and meet only if you both say yes. |
| hero.cta | Find your Audio Twin | Find your Audio Twin *(kept)* |
| hero.cta2 | See how it works | Read how it works |
| hero.note | Free. 18+ only. No Spotify login needed. | *(kept)* |
| how.heading | How it works | **Three steps, no guesswork** |
| step 1 | Post your clues / Add the city, age… | **I. Post your clues.** The city, age and star sign Wrapped showed about your twin, plus a few about you. |
| step 2 | Compare the evidence / Every match shows… | **II. Read the evidence.** Each match lists what agrees, what differs and what's missing. We never claim to know who anyone is. |
| step 3 | Connect if you both agree / Send a request… | **III. Say yes, or don't.** Send a request with an optional note. Contact details stay hidden until they accept. |
| example.heading | What a match looks like | **Exhibit A: a match, annotated** |
| example.caption | We show a clue's value only when it agrees with yours. | *(kept; set as a margin note)* |
| trust.heading | Built to be private | **The fine print, in large print** |
| trust.items | 4 items | *(facts kept; set as annotations. Big numeral "60" beside "Posts expire after 60 days.")* |
| updates.heading | More tools are coming | **More tools, in the next issue** *(the hero CTA goes to `/finder`, live at the joint launch, so the signup stays about future tools; sketch 002 critiques)* |
| updates.sub | The finder is the first Toolify tool… | The finder is the first Toolify tool. Tools for your own listening data come next. Leave your email to hear when one launches. |

## B. Ambient canvas: calm, airy, second person

| Slot | Current | Draft |
|---|---|---|
| hero.eyebrow | Audio Twin finder | *(dropped)* |
| hero.h1 | Look for your Audio Twin | **Your Audio Twin is out there.** |
| hero.sub | … | Post what Wrapped told you, see whose clues line up, and connect only when you both agree. |
| hero.cta / cta2 / note | | *(kept)* / See how it works / *(kept)* |
| how.heading | How it works | **Three quiet steps** |
| step 1 | | **Post your clues.** The city, age and star sign Wrapped showed about your twin, plus a few about you. |
| step 2 | | **See what lines up.** Each match shows which clues agree, differ or are missing. We never claim to confirm anyone's identity. |
| step 3 | | **Connect when you're both ready.** Send a request with an optional note. Contact details are shared only after they accept. |
| example.heading | What a match looks like | **A match, up close** |
| example.caption | | *(kept)* |
| trust.heading | Built to be private | **Private by default** |
| trust.items | | *(kept)* |
| updates.heading | More tools are coming | **More tools are on the way** |
| updates.sub | | The finder comes first. Tools for your own listening data follow. Leave your email to hear when one launches. |

## C. Bento board: short tile labels, punchy, big facts

| Slot | Current | Draft |
|---|---|---|
| hero.eyebrow | Audio Twin finder | *(dropped)* |
| hero.h1 | Look for your Audio Twin | **Find the person who listens like you.** |
| hero.sub | … | Post your Wrapped clues. Compare the evidence. Connect only if you both say yes. |
| hero.cta / cta2 / note | | *(kept)* / How it works / *(kept)* |
| how.heading | How it works | **How it works** *(kept)* |
| step tiles | | **Post** · city, age, star sign and more / **Compare** · agrees, differs, missing / **Connect** · only after they accept *(full step bodies kept as tile text)* |
| fact tiles | (none) | **60 days** "Posts expire on their own" / **18+** "Adults only" / **0 logins** "You type the clues yourself" *(each restates an existing trust item)* |
| example.heading | What a match looks like | **A live match, explained** *(DRAFT; "live" here means an interactive demo, never real data)* |
| trust.heading | Built to be private | **Private by design** |
| updates.heading | More tools are coming | **What's next** |
| updates.sub | | The finder is tool #1. Tools for your own listening data come next. Leave your email to hear first. |

## Open Plan 07 items for the owner (still apply)
- **Sticker:** the "Audio Twin finder" eyebrow above the h1 is dropped in all three drafts. Keep it or drop it?
- **Ticks** in the trust list: keep or remove?
- **Turnstile gap** under the form: accept as is, or tighten?
- **Consent note** "Optional." wording is frozen legal copy. It changes only on the owner's explicit say, with a `consentVersion` bump.
