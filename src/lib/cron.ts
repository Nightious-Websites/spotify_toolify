import { deleteInactive, hardDeleteExpired, purgeAudit, purgeEphemera, purgeReports, purgeTombstones } from './dal/lifecycle';
import { evaluateDigests } from './dal/digest';
import { drainOutbox } from './outbox';

export type Job = { name: string; run(env: Env, now: Date): Promise<void> };

// A job that returns a row count logs `cron:<name>:<count>` (counts only, never an identifier).
const counted = (name: string, fn: (env: Env, now: Date) => Promise<number>): Job => ({
  name,
  run: async (env, now) => console.log(`cron:${name}:${await fn(env, now)}`),
});

// Keyed by the cron strings in wrangler.jsonc. Adding a job is a list entry here.
export const JOBS: Record<string, Job[]> = {
  '*/5 * * * *': [counted('drainOutbox', async (env, now) => (await drainOutbox(env, now)).sent)],
  '17 3 * * *': [
    counted('hardDeleteExpired', hardDeleteExpired),
    counted('purgeTombstones', purgeTombstones),
    counted('purgeReports', purgeReports),
    counted('purgeAudit', purgeAudit),
    counted('deleteInactive', deleteInactive),
    counted('purgeEphemera', purgeEphemera),
    counted('drainOutbox', async (env, now) => (await drainOutbox(env, now)).sent), // request mail first, so a slow evaluation never delays it
    counted('evaluateDigests', evaluateDigests),
  ],
};

export async function runCron(env: Env, cron: string, now = new Date()): Promise<void> {
  const jobs = JOBS[cron];
  if (!jobs) {
    console.error('cron:unknown', cron);
    return;
  }
  for (const job of jobs) {
    try {
      await job.run(env, now);
    } catch (e) {
      console.error('cron:job-failed', job.name, e instanceof Error ? e.name : 'unknown'); // never the message: it may hold an address
    }
  }
}
