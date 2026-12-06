import { handle } from '@astrojs/cloudflare/handler';
import { runCron } from './lib/cron';

export default {
  fetch: (request: Request, env: Env, ctx: ExecutionContext) => handle(request, env, ctx),
  scheduled: (controller: ScheduledController, env: Env, ctx: ExecutionContext) => {
    ctx.waitUntil(runCron(env, controller.cron));
  },
} satisfies ExportedHandler<Env>;
