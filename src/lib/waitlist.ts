import { legal } from '../config/site';
import { verifyTurnstile } from './turnstile';

export type FormDeps = {
  db: D1Database;
  limiter: { limit(o: { key: string }): Promise<{ success: boolean }> };
  secret: string;
  hostnames: string;
};

type Code = 'email_invalid' | 'consent_required' | 'turnstile_failed' | 'rate_limited' | 'server_error';

// One place for headers: JSON, never cached, never sniffed, never a cookie (the Worker's answers get no _headers).
const json = (body: { ok: true } | { ok: false; code: Code }, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
  });

const MAX_BODY = 4096;

// Rate-limit bucket: IPv4 as-is; IPv6 collapses to its /64 so one subscriber cannot mint a bucket per address.
export function ipBucket(ip: string | null): string {
  if (!ip) return 'local';
  if (!ip.includes(':') || ip.includes('.')) return ip; // IPv4, or v4-mapped (never sent by Cloudflare for v4 clients)
  const [head = '', tail] = ip.toLowerCase().split('::');
  const h = head ? head.split(':') : [];
  const t = tail ? tail.split(':') : [];
  const groups = tail === undefined ? h : [...h, ...Array<string>(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t];
  return `${groups.slice(0, 4).map((g) => g.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}

const fail = (code: Code, status: number) => json({ ok: false, code }, status);

export function normalizeEmail(input: unknown): string | null {
  if (typeof input !== 'string') return null;
  const e = input.trim().toLowerCase();
  return e.length >= 1 && e.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : null;
}

// Shared pipeline (steps a to f plus response shaping); the removal handler reuses it with its own `run`.
export async function handleForm(
  request: Request,
  deps: FormDeps,
  opts: { prefix: string; requireConsent: boolean; run: (db: D1Database, email: string) => Promise<unknown> },
): Promise<Response> {
  try {
    // Exact media type, parameters (charset) allowed; a substring match let `text/plain; x=application/json` through.
    if (request.headers.get('content-type')?.split(';')[0]?.trim().toLowerCase() !== 'application/json') return fail('email_invalid', 400);
    const ip = request.headers.get('cf-connecting-ip');
    const { success } = await deps.limiter.limit({ key: `${opts.prefix}:${ipBucket(ip)}` });
    if (!success) return fail('rate_limited', 429);
    // Valid payloads are under 3 KB; refuse anything bigger before buffering or parsing it.
    if (Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return fail('email_invalid', 413);
    let body: Record<string, unknown>;
    try {
      const text = await request.text(); // shortcut: chunked bodies are still buffered, then length-checked; stream-cap if abuse shows up
      if (text.length > MAX_BODY) return fail('email_invalid', 413);
      const parsed: unknown = JSON.parse(text);
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return fail('email_invalid', 400);
      body = parsed as Record<string, unknown>;
    } catch {
      return fail('email_invalid', 400);
    }
    const email = normalizeEmail(body.email);
    if (!email) return fail('email_invalid', 400);
    if (opts.requireConsent && body.consent !== true) return fail('consent_required', 400);
    const human = await verifyTurnstile({
      token: body['cf-turnstile-response'],
      secret: deps.secret,
      ip,
      expectedHostnames: deps.hostnames,
    });
    if (!human) return fail('turnstile_failed', 403);
    await opts.run(deps.db, email);
    return json({ ok: true });
  } catch (e) {
    console.error('form_error', e instanceof Error ? e.name : 'unknown'); // never the address or body
    return fail('server_error', 500);
  }
}

// consent_at and consent_version are written here; any values in the request body are ignored (D-02).
export const joinWaitlist = (request: Request, deps: FormDeps) =>
  handleForm(request, deps, {
    prefix: 'waitlist',
    requireConsent: true,
    run: (db, email) =>
      db
        .prepare('INSERT INTO waitlist (email, consent_at, consent_version) VALUES (?1, ?2, ?3) ON CONFLICT(email) DO NOTHING')
        .bind(email, new Date().toISOString(), legal.consentVersion)
        .run(),
  });

// Hard delete (D-05). The result is never read: hit and miss answer identically so the list cannot be probed.
export async function removeEmail(request: Request, deps: FormDeps): Promise<Response> {
  return handleForm(request, deps, {
    prefix: 'remove',
    requireConsent: false,
    run: (db, email) => db.prepare('DELETE FROM waitlist WHERE email = ?1').bind(email).run(),
  });
}
