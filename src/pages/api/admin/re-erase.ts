import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import type { Viewer } from '../../../lib/viewer';

export const prerender = false;

export type ReEraseDeps = { viewer: Viewer | null; db: D1Database; moderators: string; key: string; now(): Date };

export async function handleReErase(_deps: ReEraseDeps): Promise<Response> {
  return new Response(null, { status: 404 }); // RED stub
}

export const POST: APIRoute = ({ locals }) => handleReErase({ viewer: locals.viewer, db: env.DB, moderators: env.MODERATOR_EMAILS, key: env.TOMBSTONE_HMAC_KEY, now: () => new Date() });
