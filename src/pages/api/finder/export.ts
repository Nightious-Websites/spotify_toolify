import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { EXPORTS_PER_DAY } from '../../../config/finder';
import { routes } from '../../../config/site';
import { buildExport } from '../../../lib/dal/export';
import { jsonResponse } from '../../../lib/http';
import { hit, windowStart } from '../../../lib/limits';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type ExportDeps = { viewer: Viewer | null; db: D1Database; now(): Date };

// A browser form post (Accept: text/html) gets a 303 back to settings by status key; a JSON caller gets the status code.
const refuse = (request: Request, key: 'exportLimit' | 'exportFailed', code: string, status: number) =>
  request.headers.get('accept')?.includes('application/json')
    ? jsonResponse({ ok: false, code }, status)
    : new Response(null, { status: 303, headers: { location: `${routes.settings}?status=${key}#data-alert`, 'cache-control': 'no-store' } });

/** POST: the signed-in viewer's own data as a JSON attachment, 3 a day. Never emailed; the body is not read (a field-less form post works). */
export async function handleExport(request: Request, deps: ExportDeps): Promise<Response> {
  if (!deps.viewer) return jsonResponse({ ok: false, code: 'signed_out' }, 401);
  try {
    const now = deps.now();
    if (!(await hit(deps.db, `export:${deps.viewer.id}`, windowStart(now, 'day'), EXPORTS_PER_DAY))) return refuse(request, 'exportLimit', 'rate_limited', 429);
    const doc = await buildExport(deps.db, deps.viewer.id, now);
    return new Response(JSON.stringify(doc, null, 2), {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'content-disposition': `attachment; filename="toolify-data-${now.toISOString().slice(0, 10)}.json"`,
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
      },
    });
  } catch (e) {
    console.error('export_error', e instanceof Error ? e.name : 'unknown');
    return refuse(request, 'exportFailed', 'server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleExport(request, { viewer: locals.viewer, db: env.DB, now: () => new Date() });
