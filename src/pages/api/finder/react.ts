import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { REACTION_KINDS, REACTIONS_PER_DAY, type ReactionKind } from '../../../config/finder';
import { setReaction } from '../../../lib/dal/reactions';
import { jsonResponse, readBody } from '../../../lib/http';
import { burst, hit, windowStart } from '../../../lib/limits';
import { DEFAULT_NEXT, safeNext } from '../../../lib/next-path';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type ReactDeps = { viewer: Viewer | null; db: D1Database; reactionWrite: RateLimit; now(): Date };

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);
const STATUS = { react_no_post: 403, react_unavailable: 404, react_limit: 429, invalid: 400 } as const;
const FORM_STATUS = { react_no_post: 'reactNoPost', react_unavailable: 'reactFailed', react_limit: 'reactLimit', invalid: 'reactFailed' } as const;

// Script-off answer: back to the page and the card. The status is chosen by key here, never echoed from the request (R-51).
function back(next: string, postId: unknown, status?: string): Response {
  const u = new URL(next, 'https://x.invalid');
  if (status) u.searchParams.set('status', status);
  u.hash = typeof postId === 'string' && /^[\w-]{1,64}$/.test(postId) ? `card-${postId}` : '';
  return new Response(null, { status: 303, headers: { location: u.pathname + u.search + u.hash, 'cache-control': 'no-store' } });
}

/** POST { postId, kind }: set, switch or remove ('' removes) the viewer's one reaction on a post. JSON gets counts only; a plain form post gets a 303 back. */
export async function handleReact(request: Request, deps: ReactDeps): Promise<Response> {
  try {
    const { viewer, db } = deps;
    if (!viewer) return refuse('signed_out', 401);
    if (!(await burst(deps.reactionWrite, viewer.id))) {
      if (!request.headers.get('content-type')?.toLowerCase().startsWith('application/x-www-form-urlencoded')) return refuse('rate_limited', 429);
      // A plain form still goes back to its own card: read the two fields the redirect needs (the body is only parsed, nothing is written).
      const own = await readBody(request);
      return own.ok ? back(safeNext(typeof own.body.next === 'string' ? own.body.next : null), own.body.postId, 'reactLimit') : back(DEFAULT_NEXT, null, 'reactLimit');
    }
    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    const form = parsed.mode === 'form';
    const { postId, kind } = parsed.body;
    const next = form ? safeNext(typeof parsed.body.next === 'string' ? parsed.body.next : null) : DEFAULT_NEXT;
    const fail = (code: keyof typeof STATUS) => (form ? back(next, postId, FORM_STATUS[code]) : refuse(code, STATUS[code]));

    if (typeof postId !== 'string' || !postId || typeof kind !== 'string' || (kind !== '' && !(REACTION_KINDS as readonly string[]).includes(kind))) return fail('invalid');

    const now = deps.now();
    if (!(await hit(db, `react:${viewer.id}`, windowStart(now, 'day'), REACTIONS_PER_DAY))) return fail('react_limit');
    const done = await setReaction(db, viewer.id, postId, kind === '' ? null : (kind as ReactionKind), now);
    if (!done.ok) return fail(done.code);
    return form ? back(next, postId) : jsonResponse({ ok: true, reactions: done.reactions });
  } catch (e) {
    console.error('react_error', e instanceof Error ? e.name : 'unknown');
    return refuse('server_error', 500);
  }
}

export const POST: APIRoute = ({ request, locals }) => handleReact(request, { viewer: locals.viewer, db: env.DB, reactionWrite: env.REACTION_WRITE, now: () => new Date() });
