import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { createPost, getOwnPost } from '../../../lib/dal/posts';
import { jsonResponse, readBody } from '../../../lib/http';
import { parsePostInput } from '../../../lib/post-input';
import { verifyTurnstile } from '../../../lib/turnstile';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type PostDeps = {
  viewer: Viewer | null;
  db: D1Database;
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
    if (request.method !== 'POST') return refuse('method_not_allowed', 405);

    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    if (parsed.mode !== 'json') return refuse('bad_request', 400); // exact JSON only: a cross-site form post cannot send it
    const now = deps.now();
    const input = await parsePostInput(parsed.body, db, now);
    if (!input.ok) return refuse('invalid', 400, { errors: input.errors });

    const human = await verifyTurnstile({
      token: parsed.body['cf-turnstile-response'],
      secret: deps.secret,
      ip: request.headers.get('cf-connecting-ip'),
      expectedHostnames: deps.hostnames,
    });
    if (!human) return refuse('turnstile_failed', 403);

    const made = await createPost(db, viewer.id, input.value, now);
    if (!made.ok) return refuse(made.code, 409);
    return jsonResponse({ ok: true, post: await getOwnPost(db, viewer.id, now) }, 201);
  } catch (e) {
    console.error('post_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

const handler: APIRoute = ({ request, locals }) =>
  handlePost(request, { viewer: locals.viewer, db: env.DB, secret: env.TURNSTILE_SECRET_KEY, hostnames: env.TURNSTILE_HOSTNAMES, now: () => new Date() });

export const POST = handler;
