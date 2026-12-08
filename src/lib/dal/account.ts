import { hit, windowStart } from '../limits';
import { enqueue } from '../outbox';
import { normalizeEmail } from '../waitlist';

/**
 * The address as a KEY: NFKC, lower-cased, and with any `+tag` removed from the local part, for every domain, so one mailbox is one key
 * (IN-03). For counter, ban and tombstone keys only. Never the address a code is delivered to, and never the stored account address.
 */
export function canonicalEmail(email: string): string {
  const a = normalizeEmail(email.normalize('NFKC')) ?? email.normalize('NFKC').trim().toLowerCase();
  const at = a.indexOf('@');
  const plus = a.indexOf('+');
  return plus > 0 && plus < at ? a.slice(0, plus) + a.slice(at) : a;
}

/** HMAC-SHA256 hex of `tomb:` + the canonical address (the scheme `reported_email_hmac` uses): the only thing a deleted account leaves. */
export async function tombstoneHash(key: string, email: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', k, enc.encode(`tomb:${canonicalEmail(email)}`)));
  return Array.from(mac, (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Erases an account in one atomic batch: the tombstone (keyed hash plus the banned flag) is written and the user row deleted, and the
 * ON DELETE CASCADE keys remove every session, account, post, contact, connection, block, card view and state row; reports, outbox and
 * data-request rows keep their SET NULL keys (reports are also scrubbed of free text, and the audit trail of the user id, see the batch). Pending sign-in codes (verification rows hold the address) go in the same batch.
 * A missing user is already deleted, so a repeat succeeds.
 */
export async function deleteAccount(db: D1Database, userId: string, key: string, now: Date): Promise<{ ok: true }> {
  const u = await db
    .prepare('SELECT u.email AS email, s.banned_at AS banned_at FROM "user" u LEFT JOIN account_state s ON s.user_id = u.id WHERE u.id = ?')
    .bind(userId)
    .first<{ email: string; banned_at: string | null }>();
  if (!u) return { ok: true };
  const hash = await tombstoneHash(key, u.email);
  const address = u.email.normalize('NFKC').trim().toLowerCase(); // how moderator addresses are stored (actOnReport)
  await db.batch([
    db
      .prepare(
        'INSERT INTO tombstone (email_hmac, banned, created_at) VALUES (?1, ?2, ?3) ON CONFLICT(email_hmac) DO UPDATE SET banned = max(banned, excluded.banned), created_at = excluded.created_at',
      )
      .bind(hash, u.banned_at ? 1 : 0, now.toISOString()),
    // Exact identifiers only (WR-09): `<type>-otp-<address>` for each type Better Auth writes. A substring match would also delete
    // the pending code of any address that merely contains this one (bob@x.com for b@x.com).
    db
      .prepare(`DELETE FROM verification WHERE lower(identifier) IN ('sign-in-otp-' || lower(?1), 'email-verification-otp-' || lower(?1), 'forget-password-otp-' || lower(?1))`)
      .bind(u.email),
    // Reports keep only a reason and the keyed hash: free text and links go before the user row's SET NULL keys fire. purgeReports removes the rest.
    db.prepare('UPDATE reports SET details = NULL, reporter_id = NULL, moderator_email = NULL WHERE reported_user_id = ?').bind(userId),
    db.prepare('UPDATE reports SET details = NULL WHERE reporter_id = ?').bind(userId),
    // The audit trail keeps no user id and no moderator address of a deleted account, only the keyed hash. purgeAudit removes the rows at AUDIT_DAYS.
    db.prepare('UPDATE moderation_audit SET target_user_id = ?1 WHERE target_user_id = ?2').bind(hash, userId),
    db.prepare('UPDATE moderation_audit SET moderator_email = ?1 WHERE moderator_email = ?2').bind(hash, address),
    db.prepare('UPDATE reports SET moderator_email = ?1 WHERE moderator_email = ?2').bind(hash, address),
    // Other people's notifications about this account go with it (B-11); the account's own rows cascade with the user row.
    db.prepare('DELETE FROM notification WHERE ref_id = ?').bind(userId),
    db.prepare('DELETE FROM "user" WHERE id = ?').bind(userId),
  ]);
  return { ok: true };
}

/**
 * Records a data request and queues one operator mail carrying only the request id (no address), atomically. One request per user per day;
 * the second answers `rate_limited` and writes nothing. The operator fulfils it within one month.
 */
export async function requestData(db: D1Database, userId: string, now: Date): Promise<{ ok: true; id: string } | { ok: false; code: 'rate_limited' }> {
  if (!(await hit(db, `datareq:${userId}`, windowStart(now, 'day'), 1))) return { ok: false, code: 'rate_limited' };
  const id = crypto.randomUUID();
  await db.batch([
    db.prepare('INSERT INTO data_request (id, user_id, requested_at) VALUES (?1, ?2, ?3)').bind(id, userId, now.toISOString()),
    enqueue(db, { kind: 'data_request', toRole: 'operator', recipientId: null, refId: id, dedupeKey: `data:${id}` }, now),
  ]);
  return { ok: true, id };
}

/**
 * After a restore: deletes again, through deleteAccount, every account whose tombstone is newer than the account itself (it existed before
 * it was erased, so it came back from a backup). An account registered after its tombstone is a new person and is kept. Run before traffic returns.
 */
export async function reErase(db: D1Database, key: string, now: Date): Promise<number> {
  const stones = new Map((await db.prepare('SELECT email_hmac, created_at FROM tombstone').all<{ email_hmac: string; created_at: string }>()).results.map((t) => [t.email_hmac, Date.parse(t.created_at)]));
  if (!stones.size) return 0;
  let erased = 0;
  let after = '';
  for (;;) {
    // shortcut: scans every user in pages of 500, so cost grows with the user count, upgrade when a run nears the D1 query budget.
    const page = (await db.prepare('SELECT id, email, createdAt FROM "user" WHERE id > ?1 ORDER BY id LIMIT 500').bind(after).all<{ id: string; email: string; createdAt: string }>()).results;
    for (const u of page) {
      const at = stones.get(await tombstoneHash(key, u.email));
      if (at !== undefined && Date.parse(u.createdAt) < at) {
        await deleteAccount(db, u.id, key, now);
        erased++;
      }
    }
    if (page.length < 500) return erased;
    after = page[page.length - 1]!.id;
  }
}
