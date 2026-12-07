import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { blockUser, targetOf } from '../../../lib/dal/safety';
import { jsonResponse, readBody } from '../../../lib/http';
import { burst } from '../../../lib/limits';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type BlockDeps = { viewer: Viewer | null; db: D1Database; reportWrite: RateLimit; now(): Date };

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);

/** POST { postId | connectionId }: block the other person. JSON only. 200 on success and on a repeat; there is no unblock. */
export async function handleBlock(request: Request, deps: BlockDeps): Promise<Response> {
  try {
    const { viewer, db } = deps;
    if (!viewer) return refuse('signed_out', 401);
    if (!(await burst(deps.reportWrite, viewer.id))) return refuse('rate_limited', 429);
    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    if (parsed.mode !== 'json') return refuse('bad_request', 400);
    const target = targetOf(parsed.body);
    if (!target) return refuse('invalid', 400);

    const done = await blockUser(db, viewer.id, target, deps.now());
    return done.ok ? jsonResponse({ ok: true }) : refuse(done.code, 404);
  } catch (e) {
    console.error('block_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleBlock(request, { viewer: locals.viewer, db: env.DB, reportWrite: env.REPORT_WRITE, now: () => new Date() });
