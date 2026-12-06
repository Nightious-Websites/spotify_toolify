export type Job = { name: string; run(env: Env, now: Date): Promise<void> };

// Keyed by the cron strings in wrangler.jsonc. Adding a job is a list entry here.
export const JOBS: Record<string, Job[]> = {
  '*/5 * * * *': [],
  '17 3 * * *': [],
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
