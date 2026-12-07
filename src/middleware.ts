import { defineMiddleware } from 'astro:middleware';
import { env, waitUntil } from 'cloudflare:workers';
import { applyHeaders } from './lib/headers';
import { needsSession } from './lib/session-paths';
import { loadViewer } from './lib/viewer';

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();
  const { pathname } = new URL(context.request.url);
  context.locals.viewer = null;
  if (needsSession(pathname)) {
    const { auth } = await import('./lib/auth'); // lazy: the waitlist and legal pages never load Better Auth
    const session = await auth.api.getSession({ headers: context.request.headers });
    context.locals.viewer = await loadViewer(env.DB, session, new Date().toISOString().slice(0, 10), waitUntil);
  }
  return applyHeaders(await next(), pathname);
});
