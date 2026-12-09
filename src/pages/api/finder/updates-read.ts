import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { routes } from '../../../config/site';
import { badgeCount, markAllRead } from '../../../lib/dal/notifications';
import { jsonResponse, readBody } from '../../../lib/http';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type UpdatesReadDeps = { viewer: Viewer | null; db: D1Database; now(): Date };

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);
const back = (status?: string) =>
  new Response(null, { status: 303, headers: { location: `${routes.requests}?state=updates${status ? `&status=${status}` : ''}`, 'cache-control': 'no-store' } });

/**
 * POST: marks every unread update of the signed-in viewer read. JSON gets `{ ok, badge }`; the plain form gets a 303 back to the Updates view with `status=updatesRead` (the page announces it; a failure is `status=updatesFailed`).
 * No rate binding: one bounded UPDATE on the viewer's own rows (accepted risk, T-02.1-45). There is no GET export, so reading never changes state.
 */
export async function handleUpdatesRead(request: Request, deps: UpdatesReadDeps): Promise<Response> {
  try {
    if (!deps.viewer) return refuse('signed_out', 401);
    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    try {
      await markAllRead(deps.db, deps.viewer.id, deps.now());
    } catch (e) {
      console.error('updates_read_error', e instanceof Error ? e.name : 'unknown');
      return parsed.mode === 'form' ? back('updatesFailed') : refuse('server_error', 500);
    }
    if (parsed.mode === 'form') return back('updatesRead');
    return jsonResponse({ ok: true, badge: await badgeCount(deps.db, deps.viewer.id, deps.now()) });
  } catch (e) {
    console.error('updates_read_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleUpdatesRead(request, { viewer: locals.viewer, db: env.DB, now: () => new Date() });
