import type { APIRoute } from 'astro';
import { env, waitUntil } from 'cloudflare:workers';
import { REPORTS_PER_DAY } from '../../../config/finder';
import { alertModerators } from '../../../lib/alerts';
import { createReport, DETAILS_MAX, isUserReason, type Target } from '../../../lib/dal/safety';
import { jsonResponse, readBody } from '../../../lib/http';
import { burst, hit, windowStart } from '../../../lib/limits';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type ReportDeps = {
  viewer: Viewer | null;
  db: D1Database;
  reportWrite: RateLimit;
  hmacKey: string;
  now(): Date;
  /** Runs after the report is stored; production hands it to waitUntil, so a slow webhook never delays the answer. */
  alert(reportId: string, reasonCode: string, now: Date): void;
};

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);

/** The target a body names: exactly one of postId or connectionId, as a non-empty string. */
export function targetOf(body: Record<string, unknown>): Target | null {
  const { postId, connectionId } = body;
  if (typeof postId === 'string' && postId && connectionId === undefined) return { postId };
  if (typeof connectionId === 'string' && connectionId && postId === undefined) return { connectionId };
  return null;
}

/** POST { postId | connectionId, reason, details? }: JSON only, so a cross-site form post cannot send it. */
export async function handleReport(request: Request, deps: ReportDeps): Promise<Response> {
  try {
    const { viewer, db } = deps;
    if (!viewer) return refuse('signed_out', 401);
    if (!(await burst(deps.reportWrite, viewer.id))) return refuse('rate_limited', 429);
    const parsed = await readBody(request, 8192); // 500 emoji escaped in JSON can pass the default 4 KB
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    if (parsed.mode !== 'json') return refuse('bad_request', 400);
    const { reason, details } = parsed.body;
    const target = targetOf(parsed.body);
    if (!target || !isUserReason(reason)) return refuse('invalid', 400);
    if (details != null && (typeof details !== 'string' || [...details.trim()].length > DETAILS_MAX)) return refuse('invalid', 400);

    const now = deps.now();
    if (!(await hit(db, `report:${viewer.id}`, windowStart(now, 'day'), REPORTS_PER_DAY))) return refuse('rate_limited', 429);
    const made = await createReport(db, viewer.id, { ...target, reason, details: details as string | null | undefined }, deps.hmacKey, now);
    if (!made.ok) return made.code === 'not_found' ? refuse('not_found', 404) : refuse('invalid', 400);
    deps.alert(made.id, reason, now);
    return jsonResponse({ ok: true }, 201);
  } catch (e) {
    console.error('report_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) =>
  handleReport(request, {
    viewer: locals.viewer,
    db: env.DB,
    reportWrite: env.REPORT_WRITE,
    hmacKey: env.TOMBSTONE_HMAC_KEY,
    now: () => new Date(),
    alert: (id, reason, now) => waitUntil(alertModerators(env, env.DB, id, reason, now)),
  });
