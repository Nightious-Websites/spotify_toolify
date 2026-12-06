import { defineMiddleware } from 'astro:middleware';
import { applyHeaders } from './lib/headers';

export const onRequest = defineMiddleware(async (context, next) => {
  if (context.isPrerendered) return next();
  context.locals.viewer = null; // 02-01 fills this from the session on finder and admin paths
  return applyHeaders(await next(), new URL(context.request.url).pathname);
});
