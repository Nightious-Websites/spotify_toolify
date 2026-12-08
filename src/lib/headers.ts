import { routes } from '../config/site';

// Mirror of public/_headers (frozen). static assets get _headers; SSR and Worker responses do not, so they get these.
// scripts/smoke.sh compares every value below against _headers, so drift fails the gate.
export const SECURITY_HEADERS: Record<string, string> = {
  'Content-Security-Policy':
    "default-src 'self'; script-src 'self' https://challenges.cloudflare.com; frame-src https://challenges.cloudflare.com; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'; object-src 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=()',
  'X-Frame-Options': 'DENY',
};

const PRIVATE_PREFIXES = ['/finder', '/admin', '/api/finder', '/api/admin'];

export function applyHeaders(response: Response, pathname: string): Response {
  const set = (h: Headers) => {
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) h.set(k, v);
    if (PRIVATE_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`))) h.set('Cache-Control', 'private, no-store');
    // The unsubscribe token is in the URL: never send it on as a referrer (T-02.1-67). SECURITY_HEADERS itself stays a mirror of _headers.
    if (pathname === routes.unsubscribe) h.set('Referrer-Policy', 'no-referrer');
    if (h.get('Content-Type')?.toLowerCase() === 'text/html') h.set('Content-Type', 'text/html; charset=utf-8');
  };
  try {
    set(response.headers);
    return response;
  } catch {
    // Immutable headers (a fetched or redirect response): rebuild with a mutable copy.
    const copy = new Response(response.body, response);
    set(copy.headers);
    return copy;
  }
}
