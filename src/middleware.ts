import { defineMiddleware } from 'astro:middleware';
import { env, waitUntil } from 'cloudflare:workers';
import { applyHeaders } from './lib/headers';
import { loadViewer } from './lib/viewer';

const SESSION_PREFIXES = ['/finder', '/admin', '/api/finder', '/api/admin'];

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();
  const { pathname } = new URL(context.request.url);
  context.locals.viewer = null;
  if (SESSION_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    const { auth } = await import('./lib/auth'); // lazy: the waitlist and legal pages never load Better Auth
    const session = await auth.api.getSession({ headers: context.request.headers });
    context.locals.viewer = await loadViewer(env.DB, session, new Date().toISOString().slice(0, 10), waitUntil);
  }
  return applyHeaders(await next(), pathname);
});
