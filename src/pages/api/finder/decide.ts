import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { routes } from '../../../config/site';
import { decideRequest } from '../../../lib/dal/connections';
import { jsonResponse, readBody } from '../../../lib/http';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type DecideDeps = { viewer: Viewer | null; db: D1Database; now(): Date };

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);

/** POST { connectionId, action }: JSON answers { ok, state } or 409 action_failed; a plain form post redirects 303 to the inbox. */
export async function handleDecide(request: Request, deps: DecideDeps): Promise<Response> {
  try {
    const { viewer, db } = deps;
    if (!viewer) return refuse('signed_out', 401);
    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    const { connectionId, action } = parsed.body;
    if (typeof connectionId !== 'string' || !connectionId || (action !== 'accept' && action !== 'decline')) return refuse('invalid', 400);

    const r = await decideRequest(db, viewer.id, connectionId, action, deps.now());
    if (parsed.mode === 'form') {
      return new Response(null, { status: 303, headers: { location: `${routes.requests}?status=${r.ok ? r.state : 'failed'}`, 'cache-control': 'no-store' } });
    }
    return r.ok ? jsonResponse({ ok: true, state: r.state }) : refuse(r.code, 409);
  } catch (e) {
    console.error('decide_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleDecide(request, { viewer: locals.viewer, db: env.DB, now: () => new Date() });
