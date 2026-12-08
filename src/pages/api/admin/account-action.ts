import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isModerator } from '../../../lib/admin';
import { restoreWithoutReport, unban } from '../../../lib/dal/admin';
import { jsonResponse, readBody } from '../../../lib/http';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type AccountActionDeps = { viewer: Viewer | null; db: D1Database; moderators: string; now(): Date };

const quiet = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };
const back = (userId: string, status: 'done' | 'failed') =>
  new Response(null, { status: 303, headers: { ...quiet, location: `/admin/accounts/${encodeURIComponent(userId)}?status=${status}` } });

/**
 * POST { userId, action: 'unban' | 'restore' }: a plain form (303 back to the account page) or JSON ({ ok }). Everyone who is not a moderator
 * gets an empty 404 before the body is read, the same as a path that does not exist (T-02.1-15); Astro's checkOrigin covers the form post.
 */
export async function handleAccountAction(request: Request, deps: AccountActionDeps): Promise<Response> {
  const { viewer } = deps;
  if (!viewer || !isModerator(viewer.email, deps.moderators)) return new Response(null, { status: 404, headers: quiet });
  try {
    const parsed = await readBody(request);
    if (!parsed.ok) return jsonResponse({ ok: false, code: 'bad_request' }, parsed.status);
    const form = parsed.mode === 'form';
    const { userId, action } = parsed.body;
    const refuse = (code: string, status: number) => (form ? back(typeof userId === 'string' ? userId : '', 'failed') : jsonResponse({ ok: false, code }, status));
    if (typeof userId !== 'string' || !userId || (action !== 'unban' && action !== 'restore')) return refuse('invalid', 400);
    const run = action === 'unban' ? unban : restoreWithoutReport;
    const res = await run(deps.db, viewer.email.normalize('NFKC').trim().toLowerCase(), userId, deps.now());
    if (!res.ok) return refuse(res.code, res.code === 'not_found' ? 404 : 409);
    return form ? back(userId, 'done') : jsonResponse({ ok: true });
  } catch (e) {
    console.error('admin_action_error', e instanceof Error ? e.name : 'unknown');
    return jsonResponse({ ok: false, code: 'server_error' }, 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleAccountAction(request, { viewer: locals.viewer, db: env.DB, moderators: env.MODERATOR_EMAILS, now: () => new Date() });
