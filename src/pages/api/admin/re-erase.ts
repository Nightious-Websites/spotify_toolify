import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { isModerator } from '../../../lib/admin';
import { reErase } from '../../../lib/dal/account';
import { jsonResponse } from '../../../lib/http';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type ReEraseDeps = { viewer: Viewer | null; db: D1Database; moderators: string; key: string; now(): Date };

const quiet = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

/**
 * POST (no body): erases again every account a restore brought back (docs/restore-runbook.md). Everyone who is not a moderator gets an
 * empty 404, the same as a path that does not exist (T-02.1-21); Astro's checkOrigin covers the browser post.
 */
export async function handleReErase(deps: ReEraseDeps): Promise<Response> {
  const { viewer } = deps;
  if (!viewer || !isModerator(viewer.email, deps.moderators)) return new Response(null, { status: 404, headers: quiet });
  try {
    return jsonResponse({ ok: true, erased: await reErase(deps.db, deps.key, deps.now()) });
  } catch (e) {
    console.error('re_erase_error', e instanceof Error ? e.name : 'unknown');
    return jsonResponse({ ok: false, code: 'server_error' }, 500);
  }
}

export const POST: APIRoute = ({ locals }) => handleReErase({ viewer: locals.viewer, db: env.DB, moderators: env.MODERATOR_EMAILS, key: env.TOMBSTONE_HMAC_KEY, now: () => new Date() });
