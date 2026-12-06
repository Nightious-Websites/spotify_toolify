import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { REQUESTS_PER_DAY } from '../../../config/finder';
import { createRequest } from '../../../lib/dal/connections';
import { jsonResponse, readBody } from '../../../lib/http';
import { burst, hit, windowStart } from '../../../lib/limits';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type RequestDeps = { viewer: Viewer | null; db: D1Database; requestWrite: RateLimit; now(): Date };

const NOTE_MAX = 280;
const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);
const STATUS = { request_unavailable: 404, request_already: 409, no_contact: 409 } as const;

/** POST { postId, note? }: ask the owner of a live post to connect. JSON only, so a cross-site form post cannot send it. */
export async function handleRequest(request: Request, deps: RequestDeps): Promise<Response> {
  try {
    const { viewer, db } = deps;
    if (!viewer) return refuse('signed_out', 401);
    if (!(await burst(deps.requestWrite, viewer.id))) return refuse('rate_limited', 429);
    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    if (parsed.mode !== 'json') return refuse('bad_request', 400);
    const { postId, note } = parsed.body;
    if (typeof postId !== 'string' || !postId) return refuse('invalid', 400);
    if (note != null && (typeof note !== 'string' || [...note.trim()].length > NOTE_MAX)) return refuse('invalid', 400);

    const now = deps.now();
    if (!(await hit(db, `request:${viewer.id}`, windowStart(now, 'day'), REQUESTS_PER_DAY))) return refuse('request_limit', 429);
    const made = await createRequest(db, viewer.id, postId, note ?? null, now);
    return made.ok ? jsonResponse({ ok: true }, 201) : refuse(made.code, STATUS[made.code]);
  } catch (e) {
    console.error('request_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleRequest(request, { viewer: locals.viewer, db: env.DB, requestWrite: env.REQUEST_WRITE, now: () => new Date() });
