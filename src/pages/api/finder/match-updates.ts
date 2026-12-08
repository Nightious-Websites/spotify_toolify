import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { PREF_CHANGES_PER_DAY } from '../../../config/finder';
import { routes } from '../../../config/site';
import { setMatchUpdates } from '../../../lib/dal/digest';
import { jsonResponse, readBody } from '../../../lib/http';
import { hit, windowStart } from '../../../lib/limits';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type MatchUpdatesDeps = { viewer: Viewer | null; db: D1Database; now(): Date };

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);
const back = (status: string) => new Response(null, { status: 303, headers: { location: `${routes.settings}?status=${status}`, 'cache-control': 'no-store' } });

/** POST: turns match-update mail on or off for the signed-in viewer. `on` is a JSON boolean or the form value 1 or 0. The form gets a 303 back to settings (status key only, never echoed). */
export async function handleMatchUpdates(request: Request, deps: MatchUpdatesDeps): Promise<Response> {
  try {
    if (!deps.viewer) return refuse('signed_out', 401);
    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    const raw = parsed.body.on;
    const on = parsed.mode === 'form' ? (raw === '1' ? true : raw === '0' ? false : null) : typeof raw === 'boolean' ? raw : null;
    if (on === null) return refuse('bad_request', 400);
    const now = deps.now();
    // One daily cap shared with the language setting (02.1-19); checked after validation so a bad request costs nothing.
    if (!(await hit(deps.db, `prefs:${deps.viewer.id}`, windowStart(now, 'day'), PREF_CHANGES_PER_DAY))) {
      return parsed.mode === 'form' ? back('rateLimited') : refuse('rate_limited', 429);
    }
    await setMatchUpdates(deps.db, deps.viewer.id, on, now);
    return parsed.mode === 'form' ? back(on ? 'matchOnDone' : 'matchOffDone') : jsonResponse({ ok: true, on });
  } catch (e) {
    console.error('match_updates_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleMatchUpdates(request, { viewer: locals.viewer, db: env.DB, now: () => new Date() });
