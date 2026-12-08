import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type MatchUpdatesDeps = { viewer: Viewer | null; db: D1Database; now(): Date };

/** Stub: filled in by the GREEN step. */
export async function handleMatchUpdates(_request: Request, _deps: MatchUpdatesDeps): Promise<Response> {
  return new Response(null, { status: 501 });
}

export const POST: APIRoute = ({ request, locals }) => handleMatchUpdates(request, { viewer: locals.viewer, db: env.DB, now: () => new Date() });
