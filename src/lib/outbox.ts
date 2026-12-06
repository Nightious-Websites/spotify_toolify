import type { MailEnv } from './mail';

export type OutboxEnv = MailEnv & { DB: D1Database; MODERATOR_EMAILS: string };
export type OutboxItem = { kind: 'request' | 'report_review' | 'data_request' | 'moderator_alert'; toRole: 'user' | 'operator' | 'moderators'; recipientId: string | null; refId: string | null; dedupeKey: string };

// RED stubs: signatures only, no behaviour yet.
export const requestKey = (recipientId: string, now: Date) => `request:${recipientId}:${now.toISOString().slice(0, 13)}`;
export function enqueue(db: D1Database, _item: OutboxItem, _now: Date): D1PreparedStatement {
  return db.prepare('SELECT 1');
}
export async function drainOutbox(_env: OutboxEnv, _now: Date, _limit = 50): Promise<{ sent: number; failed: number }> {
  return { sent: 0, failed: 0 };
}
