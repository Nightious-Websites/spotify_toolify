import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { createPost, deletePost, getOwnPost, updatePost } from '../../../lib/dal/posts';
import { jsonResponse, readBody } from '../../../lib/http';
import { burst, hit, windowStart } from '../../../lib/limits';
import { parsePostInput } from '../../../lib/post-input';
import { verifyTurnstile } from '../../../lib/turnstile';
import { POST_CREATES_PER_DAY, POST_EDITS_PER_DAY } from '../../../config/finder';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type PostDeps = {
  viewer: Viewer | null;
  db: D1Database;
  postWrite: RateLimit; // burst layer; the daily create and edit caps are D1 counters
  secret: string;
  hostnames: string;
  now(): Date;
};

const refuse = (code: string, status: number, more: object = {}) => jsonResponse({ ok: false, code, ...more }, status);

/** POST creates, PUT edits, DELETE removes the viewer's own post. The post is always the session's, never an id from the body. */
export async function handlePost(request: Request, deps: PostDeps): Promise<Response> {
  try {
    const { viewer, db } = deps;
    if (!viewer) return refuse('signed_out', 401);
    if (!['POST', 'PUT', 'DELETE'].includes(request.method)) return refuse('method_not_allowed', 405);
    if (!(await burst(deps.postWrite, viewer.id))) return refuse('rate_limited', 429);
    const now = deps.now();
    if (request.method === 'DELETE') return (await deletePost(db, viewer.id, now)) ? jsonResponse({ ok: true }) : refuse('not_found', 404);

    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    if (parsed.mode !== 'json') return refuse('bad_request', 400); // exact JSON only: a cross-site form post cannot send it
    const input = await parsePostInput(parsed.body, db, now);
    if (!input.ok) return refuse('invalid', 400, { errors: input.errors });
    // A write that changes twin clues is an oracle against D-09 when it is free to repeat (WR-04): an edit needs a solved check and a daily
    // cap, like a create. The burst limit above is the same for both.
    const human = await verifyTurnstile({
      token: parsed.body['cf-turnstile-response'],
      secret: deps.secret,
      ip: request.headers.get('cf-connecting-ip'),
      expectedHostnames: deps.hostnames,
    });
    if (!human) return refuse('turnstile_failed', 403);
    const edit = request.method === 'PUT';
    if (!(await hit(db, `${edit ? 'postedit' : 'post'}:${viewer.id}`, windowStart(now, 'day'), edit ? POST_EDITS_PER_DAY : POST_CREATES_PER_DAY))) return refuse('rate_limited', 429);
    if (edit) {
      if (!(await updatePost(db, viewer.id, input.value, now)).ok) return refuse('not_found', 404);
      return jsonResponse({ ok: true, post: await getOwnPost(db, viewer.id, now) });
    }

    const made = await createPost(db, viewer.id, input.value, now);
    if (!made.ok) return refuse(made.code, 409);
    return jsonResponse({ ok: true, post: await getOwnPost(db, viewer.id, now) }, 201);
  } catch (e) {
    console.error('post_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

const handler: APIRoute = ({ request, locals }) =>
  handlePost(request, { viewer: locals.viewer, db: env.DB, postWrite: env.POST_WRITE, secret: env.TURNSTILE_SECRET_KEY, hostnames: env.TURNSTILE_HOSTNAMES, now: () => new Date() });

export const POST = handler;
export const PUT = handler;
export const DELETE = handler;
