import { enqueue } from './outbox';

/** The whole Discord body (D-16): an id and a reason code, and no @mentions can fire. Nothing a user typed ever reaches it. */
export const discordPayload = (reportId: string, reasonCode: string) => ({
  content: `New report ${reportId}, reason ${reasonCode}`,
  allowed_mentions: { parse: [] as string[] },
});

/**
 * Tells moderators about a report by Discord (when configured) and by one outbox mail row (the cron sends it). Each channel fails on its own;
 * failures log reason codes only, never a message or URL. Meant for waitUntil, so it never throws.
 */
export async function alertModerators(env: { DISCORD_WEBHOOK_URL: string }, db: D1Database, reportId: string, reasonCode: string, now: Date): Promise<void> {
  try {
    await db.batch([enqueue(db, { kind: 'moderator_alert', toRole: 'moderators', recipientId: null, refId: reportId, dedupeKey: `report:${reportId}` }, now)]);
  } catch (e) {
    console.error('alert:outbox-failed', e instanceof Error ? e.name : 'unknown');
  }
  if (!env.DISCORD_WEBHOOK_URL) {
    console.warn('alert:discord-unconfigured');
    return;
  }
  try {
    const res = await fetch(env.DISCORD_WEBHOOK_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(discordPayload(reportId, reasonCode)),
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) console.error('alert:discord-status', res.status);
  } catch (e) {
    console.error('alert:discord-failed', e instanceof Error ? e.name : 'unknown');
  }
}
