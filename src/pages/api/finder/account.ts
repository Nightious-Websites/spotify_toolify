import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { deleteAccount } from '../../../lib/dal/account';
import { jsonResponse, readBody } from '../../../lib/http';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type AccountDeps = { viewer: Viewer | null; db: D1Database; tombstoneKey: string; now(): Date };

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);

// Both cookie names Better Auth may have set (https deploys get the __Secure- prefix), expired together.
const EXPIRED = ['__Secure-toolify.session_token=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax; Secure', 'toolify.session_token=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax'];

/** POST { confirm: true }: erases the signed-in account and ends the session. JSON only, so a cross-site form post cannot send it (T-02-52). */
export async function handleAccount(request: Request, deps: AccountDeps): Promise<Response> {
  try {
    if (!deps.viewer) return refuse('signed_out', 401);
    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    if (parsed.mode !== 'json' || parsed.body.confirm !== true) return refuse('bad_request', 400);
    await deleteAccount(deps.db, deps.viewer.id, deps.tombstoneKey, deps.now());
    const res = jsonResponse({ ok: true });
    for (const c of EXPIRED) res.headers.append('set-cookie', c);
    return res;
  } catch (e) {
    console.error('account_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleAccount(request, { viewer: locals.viewer, db: env.DB, tombstoneKey: env.TOMBSTONE_HMAC_KEY, now: () => new Date() });
