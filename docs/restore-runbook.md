# Restore runbook

For the owner. Plain steps for putting the live database back to an earlier point without bringing back people who were erased since. Every command marked (login) needs `wrangler login` and the real database; none of them is run by the build or by the drill.

Placeholders: `<DB>` is the database name in `wrangler.jsonc` (`toolify-db`), `<TIME>` is the restore point, `<BOOKMARK>` is a bookmark id Cloudflare prints.

## When to restore

Restore only for a bad migration or bad data that cannot be fixed forward. Time Travel keeps 30 days of history and needs Workers Paid. A restore rewinds the whole database, so it also rewinds three things you must repair afterwards: people erased after the restore point come back, the erasure records (`tombstone`) written after it vanish, and sign-ins revive.

Target recovery time: 4 hours (owner default, to confirm). Plan one maintenance window of that length.

## Rehearse first

1. Run `bash scripts/restore-drill.sh` on your own machine. It exports a seeded local database, imports it into a fresh one and checks integrity, row counts and migrations. It prints `RESTORE DRILL OK` and the elapsed time. It is local only.
2. Once, create a staging database (login: Dashboard, Workers and Pages, D1) and run steps 1 to 9 below against it. Record how long it took.

## Before the restore

1. Put the site in maintenance. Add a WAF rule (login) that blocks everything except `/admin/*`, `/api/admin/*` and the sign-in routes, and only for your own address. Leave it on until step 9.
2. Export the live erasure records (login). A remote export blocks requests while it runs, which is why step 1 comes first:

   ```
   npx wrangler d1 export <DB> --remote --table tombstone --no-schema --output tombstone.sql
   ```

3. Make the file safe to run on a database that already has rows: replace each `INSERT INTO` with `INSERT OR REPLACE INTO` (for example `sed -i 's/^INSERT INTO/INSERT OR REPLACE INTO/' tombstone.sql`). The live row is the newer record, so it wins. Keep `tombstone.sql` somewhere private; it holds keyed hashes, never addresses.

## Restore

4. Show the available points (login):

   ```
   npx wrangler d1 time-travel info <DB>
   ```

5. Restore to the chosen moment (login):

   ```
   npx wrangler d1 time-travel restore <DB> --timestamp=<TIME>
   ```

   It prints an undo bookmark. Write the `<BOOKMARK>` down. If the restore was wrong, `npx wrangler d1 time-travel restore <DB> --bookmark=<BOOKMARK>` puts the database back as it was just before.

## After the restore, before traffic returns

6. Re-import the erasure records (login):

   ```
   npx wrangler d1 execute <DB> --remote --file tombstone.sql
   ```

7. Erase again, signed in as a moderator, with the site still in maintenance: `POST /api/admin/re-erase` (there is no button: send an empty POST from the browser console on your own `/admin` page, so the origin check passes). The answer is `{ "ok": true, "erased": <n> }`. It deletes every account whose erasure record is newer than the account, and keeps anyone who registered again afterwards. Run it again until `erased` is 0.
8. End every revived sign-in (login):

   ```
   npx wrangler d1 execute <DB> --remote --command "DELETE FROM session"
   ```

   Everyone, you included, signs in again with a new code.
9. Check the site with your own address, then lift the maintenance rule.

## Never

- Never import a full dump (`d1 export` without `--table`) into a database that already has tables. A dump imports only into a fresh, empty database, which is what the local drill does.
- Never skip steps 2 to 3: without the exported erasure records, an erased person can reappear and nothing remembers them.
- Never lift the maintenance rule before step 8.

## Owner decisions

- Workers Paid, a staging database, and the 4 hour recovery time above.
- Erasure after a restore: the default here is the pre-restore export (step 2), which works whenever the live database is still readable. A continuous erasure ledger outside the database (a second D1, an R2 object or a mailbox) is only needed if the database could become unreadable. It is off by default, an owner and counsel decision, and would hold keyed hashes and dates for 30 days.
