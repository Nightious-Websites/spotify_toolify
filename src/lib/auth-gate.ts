import { routes } from '../config/site';
import { jsonResponse, readBody } from './http';
import { verifyTurnstile } from './turnstile';
import { normalizeEmail } from './waitlist';

// Plan 02 extends this with limiters, db and clock.
export type AuthDeps = {
  authHandler(request: Request): Promise<Response>;
  secret: string;
  hostnames: string;
};

type Route = 'send' | 'verify' | 'signOut';
// Exact allowlist: nothing that checks a code without signing in (an OTP oracle), no password reset, no magic link.
const ROUTES: Record<string, Route> = {
  'POST /api/auth/email-otp/send-verification-otp': 'send',
  'POST /api/auth/sign-in/email-otp': 'verify',
  'POST /api/auth/sign-out': 'signOut',
};

const refuse = (code: string, status: number) => jsonResponse({ ok: false, code }, status);
const quiet = { 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' };

// Better Auth reads its own body, so forward a fresh one (the original was consumed) minus the stale length.
function forward(request: Request, body?: unknown): Request {
  const headers = new Headers(request.headers);
  headers.delete('content-length');
  if (body === undefined) headers.delete('content-type');
  return new Request(request.url, { method: 'POST', headers, body: body === undefined ? null : JSON.stringify(body) });
}

export async function handleAuth(request: Request, deps: AuthDeps): Promise<Response> {
  try {
    const route = ROUTES[`${request.method} ${new URL(request.url).pathname}`];
    if (!route) return new Response(null, { status: 404, headers: quiet });
    if (route === 'signOut') return await signOut(request, deps);

    const parsed = await readBody(request);
    if (!parsed.ok) return refuse('bad_request', parsed.status);
    const { body } = parsed;
    if (parsed.mode !== 'json') return refuse('bad_request', 400);
    // NFKC first so fullwidth and compatibility forms cannot make a second account for one address.
    const email = normalizeEmail(typeof body.email === 'string' ? body.email.normalize('NFKC') : body.email);
    if (!email) return refuse('email_invalid', 400);
    if (body.ageConfirmed !== true) return refuse('age_required', 400);

    if (route === 'send') {
      if (body.type !== 'sign-in') return refuse('bad_request', 400);
      const human = await verifyTurnstile({
        token: body['cf-turnstile-response'],
        secret: deps.secret,
        ip: request.headers.get('cf-connecting-ip'),
        expectedHostnames: deps.hostnames,
      });
      if (!human) return refuse('turnstile_failed', 403);
      return await deps.authHandler(forward(request, { email, type: 'sign-in' }));
    }
    if (typeof body.otp !== 'string') return refuse('bad_request', 400);
    return await deps.authHandler(forward(request, { email, otp: body.otp }));
  } catch (e) {
    console.error('auth_gate_error', e instanceof Error ? e.name : 'unknown'); // never the address, code or body
    return refuse('server_error', 500);
  }
}

// Sign-out takes no data: an empty JSON object or the settings form post. Origin is checked by Better Auth (JSON) and Astro (form).
async function signOut(request: Request, deps: AuthDeps): Promise<Response> {
  const type = request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase();
  const form = type === 'application/x-www-form-urlencoded';
  if (!form) {
    const text = type === 'application/json' ? (await request.text()).trim() : null;
    if (text === null || (text !== '' && text !== '{}')) return refuse('bad_request', 400);
  }
  const res = await deps.authHandler(forward(request));
  if (!form) return res;
  const headers = new Headers(quiet);
  headers.set('location', `${routes.signIn}?status=signedOut`);
  for (const cookie of res.headers.getSetCookie()) headers.append('set-cookie', cookie);
  return new Response(null, { status: 303, headers });
}
