import { createScheduledController, createExecutionContext, waitOnExecutionContext } from 'cloudflare:test';
import { env } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { JOBS, runCron } from '../src/lib/cron';

const CRON = '*/5 * * * *';
const saved = JOBS[CRON];

afterEach(() => {
  JOBS[CRON] = saved ?? [];
  vi.restoreAllMocks();
});

describe('runCron', () => {
  it('logs cron:unknown for an unknown cron and resolves', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    await runCron(env, '1 2 3 4 5');
    expect(err).toHaveBeenCalledWith('cron:unknown', '1 2 3 4 5');
  });

  it('logs a throwing job and still runs the next one', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const second = vi.fn(async () => {});
    JOBS[CRON] = [
      { name: 'boom', run: async () => { throw new TypeError('secret@example.com'); } },
      { name: 'next', run: second },
    ];
    await runCron(env, CRON);
    expect(err).toHaveBeenCalledWith('cron:job-failed', 'boom', 'TypeError');
    expect(second).toHaveBeenCalledOnce();
  });

  it('is reached from a scheduled controller', async () => {
    const ran = vi.fn(async () => {});
    JOBS[CRON] = [{ name: 'probe', run: ran }];
    const c = createScheduledController({ scheduledTime: Date.now(), cron: CRON });
    const ctx = createExecutionContext();
    ctx.waitUntil(runCron(env, c.cron));
    await waitOnExecutionContext(ctx);
    expect(ran).toHaveBeenCalledOnce();
  });
});
