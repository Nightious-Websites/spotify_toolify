import type { APIRoute } from 'astro';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type AccountActionDeps = { viewer: Viewer | null; db: D1Database; moderators: string; now(): Date };

// Placeholder so the RED run fails on assertions; the real handler replaces it in the next commit.
export async function handleAccountAction(_request: Request, _deps: AccountActionDeps): Promise<Response> {
  return new Response(null, { status: 501 });
}

export const POST: APIRoute = () => new Response(null, { status: 501 });
