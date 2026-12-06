import { OTP_SENDS_PER_EMAIL_HOUR, OTP_SENDS_PER_IP_HOUR, OTP_VERIFY_FAILS_PER_EMAIL_HOUR } from '../config/finder';
import { routes } from '../config/site';
import { jsonResponse, readBody } from './http';
import { burst, count, counterKey, hit, windowStart } from './limits';
import { verifyTurnstile } from './turnstile';
import { ipBucket, normalizeEmail } from './waitlist';

export type AuthDeps = {
  authHandler(request: Request): Promise<Response>;
  secret: string;
  hostnames: string;
  db: D1Database;
  hmacKey: string;
  otpIp: RateLimit; // burst layer only (10 or 60 s); hour caps are D1 counters
  otpEmail: RateLimit;
  globalHourlyMax: number;
  now(): Date;
};

type Route = 'send' | 'verify' | 'signOut';
// Exact allowlist: nothing that checks a code without signing in (an OTP oracle), no password reset, no magic link.
const ROUTES: Record<string, Route> = {
  'POST /api/auth/email-otp/send-verification-otp': 'send',
  'POST /api/auth/sign-in/email-otp': 'verify',
  'POST /api/auth/sign-out': 'signOut',
};

const FAILED_CODES = new Set<unknown>(['INVALID_OTP', 'TOO_MANY_ATTEMPTS']);
const errorCode = async (res: Response) => ((await res.clone().json().catch(() => null)) as { code?: unknown } | null)?.code;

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

    // Cheapest first, nothing sent on refusal. Keys are digests of the address and the IP bucket, never the raw values.
    const hour = windowStart(deps.now(), 'hour');
    const ipDigest = await counterKey(deps.hmacKey, 'otpip', ipBucket(request.headers.get('cf-connecting-ip')));
    if (!(await burst(deps.otpIp, ipDigest))) return refuse('rate_limited', 429);

    if (route === 'send') {
      if (body.type !== 'sign-in') return refuse('bad_request', 400);
      const sendKey = await counterKey(deps.hmacKey, 'otpsend', email);
      if (!(await burst(deps.otpEmail, sendKey))) return refuse('rate_limited', 429); // 60 s resend cooldown
      if (!(await hit(deps.db, sendKey, hour, OTP_SENDS_PER_EMAIL_HOUR))) return refuse('rate_limited', 429);
      if (!(await hit(deps.db, ipDigest, hour, OTP_SENDS_PER_IP_HOUR))) return refuse('rate_limited', 429);
      // OPS-01 capacity brake: protects the provider quota.
      // shortcut: counted before Turnstile, as planned, so failed checks also spend it;
      // move it after verifyTurnstile if bots start draining the ceiling.
      if (!(await hit(deps.db, 'otp:global', hour, deps.globalHourlyMax))) return refuse('send_busy', 503);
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
    // Per-email lock on top of Better Auth's per-code attempts (RESEARCH Pitfall 4).
    // shortcut: check then count is not atomic, so parallel guesses can overshoot the lock by the burst size; the per-code cap still holds.
    const failKey = await counterKey(deps.hmacKey, 'otpfail', email);
    if ((await count(deps.db, failKey, hour)) >= OTP_VERIFY_FAILS_PER_EMAIL_HOUR) return refuse('rate_limited', 429);
    const res = await deps.authHandler(forward(request, { email, otp: body.otp }));
    if (!res.ok && FAILED_CODES.has(await errorCode(res))) await hit(deps.db, failKey, hour, OTP_VERIFY_FAILS_PER_EMAIL_HOUR);
    return res;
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
