import { defineMiddleware } from 'astro:middleware';
import { env, waitUntil } from 'cloudflare:workers';
import { enabledLocales, getCopy } from './config/locales';
import { applyHeaders } from './lib/headers';
import { resolveLocale } from './lib/locale';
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
  const locale = /^\/admin(\/|$)/.test(pathname) ? 'en' : resolveLocale({ user: context.locals.viewer?.locale, acceptLanguage: context.request.headers.get('accept-language'), enabled: enabledLocales(env) }); // R-43: admin stays English
  context.locals.locale = locale;
  context.locals.copy = getCopy(locale);
  return applyHeaders(await next(), pathname);
});
