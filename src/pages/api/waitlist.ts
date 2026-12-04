import type { APIRoute } from 'astro';
import { env } from 'cloudflare:workers';
import { joinWaitlist } from '../../lib/waitlist';

export const prerender = false;

export const POST: APIRoute = ({ request }) =>
  joinWaitlist(request, {
    db: env.DB,
    limiter: env.FORM_LIMITER,
    secret: env.TURNSTILE_SECRET_KEY,
    hostnames: env.TURNSTILE_HOSTNAMES,
  });
