# Phase 2 (finder) discussion notes

Recorded when the finder was Phase 1; it became Phase 2 on 2026-12-03 when the landing page was split out.

**Status:** Discussion paused at the user's request; these are user decisions, not a completed CONTEXT.md. Matching, clues and the public preview have been discussed; other finder decisions remain open.

## Decisions

- Adult participation: require users to confirm they are 18 or older; do not assume this verifies age.
- After account deletion, retain the minimum information needed for abuse investigation and block enforcement for 30 days, with longer retention for active investigations. Define and disclose handling for backups, partner copies and applicable legal obligations separately.
- Matching clues, including city, are visible only to signed-in users who have created a post. The public real-post preview must conceal those clues.
- Reports go to a moderator, who decides whether to hide the reported post or account. Do not automatically hide solely because a report was submitted.
- Research and recommend a lean managed technical stack; a provider selection has not yet been approved.
- Discuss privacy and safety first.
- Blocking makes both users invisible to each other and prevents further contact.
- Blocking an accepted connection removes both users’ access to previously shared contact details inside Toolify (renamed from SpotifyHub 2026-12-03); it cannot revoke information already copied elsewhere.
- Reporting asks the user to select a reason; a written explanation is optional.
- Confirm report receipt and notify the reporter when review is complete; avoid disclosing another user’s private account details.

### Matching and clues

- Require both city and country for the user and for the twin Spotify displayed.
- Offer optional clues drawn from Wrapped for both the user and their twin; verify exact fields and labels against actual Audio Twin screens before implementation.
- Rank reciprocal locations highly but show partial matches. Show a concise summary on each result card, with agreeing, conflicting and missing evidence in the details. A match is a lead, not identity verification.
- For opt-in strong-match emails, require both reciprocal city-and-country matches and at least one agreeing comparable optional clue. Make the required number of agreeing clues easy to change. Conflicting clues do not prevent an alert and should be shown in the finder.

### Public preview

- Show three real-post preview cards with matching clues and contact details concealed. Show safe, non-identifying community activity, such as reactions; determine exactly which activity is safe during design.
- Prompt visitors to sign in and create a post when they attempt a restricted action, such as browsing further or filtering.
- Keep optional playlists behind the sign-in-and-post gate because playlist metadata can identify their creator.

## Remaining discussion and research

- Verify actual Audio Twin screens and wording, including the meaning of age, and whether Spotify's pairing is reciprocal. Do not assume reciprocity.
- Determine safe preview activity and resolve remaining connection, notification and operational decisions. Stack selection, launch jurisdictions, moderation coverage, and backup and partner deletion schedules remain open.
- These notes and the existing draft plan are not approval to implement or deploy.
