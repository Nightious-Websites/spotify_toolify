import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isModerator } from '../../../lib/admin';
import { actOnReport, isAction } from '../../../lib/dal/admin';
import { jsonResponse, readBody } from '../../../lib/http';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type ReportActionDeps = { viewer: Viewer | null; db: D1Database; moderators: string; now(): Date };

const quiet = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
// A handled report lands on the Resolved list, where its tile shows who handled it; a failure goes back to the open list.
const done = (status: 'done' | 'failed') =>
  new Response(null, { status: 303, headers: { ...quiet, location: `/admin/reports?${status === 'done' ? 'state=resolved&' : ''}status=${status}` } });

/**
 * POST { reportId, action }: a plain form (303 back to the list) or JSON ({ ok }). Everyone who is not a moderator gets an empty 404, the
 * same as a path that does not exist (T-02-57); Astro's checkOrigin covers the form post (T-02-58).
 */
export async function handleReportAction(request: Request, deps: ReportActionDeps): Promise<Response> {
  const { viewer } = deps;
  if (!viewer || !isModerator(viewer.email, deps.moderators)) return new Response(null, { status: 404, headers: quiet });
  try {
    const parsed = await readBody(request);
    if (!parsed.ok) return jsonResponse({ ok: false, code: 'bad_request' }, parsed.status);
    const form = parsed.mode === 'form';
    const refuse = (code: string, status: number) => (form ? done('failed') : jsonResponse({ ok: false, code }, status));
    const { reportId, action } = parsed.body;
    if (typeof reportId !== 'string' || !reportId || !isAction(action)) return refuse('invalid', 400);
    const res = await actOnReport(deps.db, viewer.email.normalize('NFKC').trim().toLowerCase(), reportId, action, deps.now());
    if (!res.ok) return refuse(res.code, res.code === 'not_found' ? 404 : res.code === 'invalid' ? 400 : 409);
    return form ? done('done') : jsonResponse({ ok: true });
  } catch (e) {
    console.error('admin_action_error', e instanceof Error ? e.name : 'unknown');
    return jsonResponse({ ok: false, code: 'server_error' }, 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleReportAction(request, { viewer: locals.viewer, db: env.DB, moderators: env.MODERATOR_EMAILS, now: () => new Date() });
