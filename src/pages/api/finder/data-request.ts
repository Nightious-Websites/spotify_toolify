import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { routes } from '../../../config/site';
import { requestData } from '../../../lib/dal/account';
import { jsonResponse, readBody } from '../../../lib/http';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type DataRequestDeps = { viewer: Viewer | null; db: D1Database; now(): Date };

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);
// A refused request lands on the Your data panel, whose own alert carries it (the match panel's `rateLimited` is a different failure).
const back = (status: string) => new Response(null, { status: 303, headers: { location: `${routes.settings}?status=${status}${status === 'dataDone' ? '' : '#data-alert'}`, 'cache-control': 'no-store' } });

/** POST: records a data request for the signed-in viewer (the operator answers within a month). JSON gets `{ ok }`; the plain form on /finder/settings gets a 303 back. */
export async function handleDataRequest(request: Request, deps: DataRequestDeps): Promise<Response> {
  try {
    if (!deps.viewer) return refuse('signed_out', 401);
    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    const made = await requestData(deps.db, deps.viewer.id, deps.now());
    if (parsed.mode === 'form') return back(made.ok ? 'dataDone' : 'dataLimited');
    return made.ok ? jsonResponse({ ok: true }) : refuse(made.code, 429);
  } catch (e) {
    console.error('data_request_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleDataRequest(request, { viewer: locals.viewer, db: env.DB, now: () => new Date() });
