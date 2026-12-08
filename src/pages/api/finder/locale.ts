import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { PREF_CHANGES_PER_DAY } from '../../../config/finder';
import { routes } from '../../../config/site';
import { enabledLocales } from '../../../config/locales';
import { jsonResponse, readBody } from '../../../lib/http';
import { hit, windowStart } from '../../../lib/limits';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type LocaleDeps = { viewer: Viewer | null; db: D1Database; now(): Date; locales: { LOCALES_DRAFT?: string } };

const back = (status: string) => new Response(null, { status: 303, headers: { location: `${routes.settings}?status=${status}`, 'cache-control': 'no-store' } });

/** POST: stores the signed-in viewer's language (account_state.locale). Only a tag in enabledLocales is stored (T-02.1-70); the daily cap is shared with match updates. The form gets a 303 back to settings (status key only). */
export async function handleLocale(request: Request, deps: LocaleDeps): Promise<Response> {
  try {
    if (!deps.viewer) return jsonResponse({ ok: false, code: 'signed_out' }, 401);
    const parsed = await readBody(request);
    if (!parsed.ok) return jsonResponse({ ok: false, code: 'bad_request' }, parsed.status);
    const tag = parsed.body.locale;
    if (typeof tag !== 'string' || !enabledLocales(deps.locales).includes(tag)) return back('server');
    const now = deps.now();
    if (!(await hit(deps.db, `prefs:${deps.viewer.id}`, windowStart(now, 'day'), PREF_CHANGES_PER_DAY))) return back('rateLimited');
    await deps.db
      .prepare('INSERT INTO account_state (user_id, last_seen_day, locale) VALUES (?1, ?2, ?3) ON CONFLICT(user_id) DO UPDATE SET locale = excluded.locale')
      .bind(deps.viewer.id, now.toISOString().slice(0, 10), tag)
      .run();
    return back('localeDone');
  } catch (e) {
    console.error('locale_error', e instanceof Error ? e.name : 'unknown');
    return back('server');
  }
}

export const POST: APIRoute = ({ request, locals }) => handleLocale(request, { viewer: locals.viewer, db: env.DB, now: () => new Date(), locales: env });
