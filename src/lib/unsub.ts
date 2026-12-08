// Unsubscribe token (B-10): b64url(userId) + '.' + b64url(HMAC-SHA256(UNSUB_HMAC_KEY, 'unsub:v1:' + userId)).
// No expiry: rotating UNSUB_HMAC_KEY revokes every link. The key is dedicated and the prefix versioned, so a cursor or
// tombstone MAC can never verify here. Alphabet is base64url only, so the token is safe in a URL and a mail header.
import { routes } from '../config/site';
import { b64, hmacKey, unb64 } from './cursor';
import { setMatchUpdates } from './dal/digest';
import { burst } from './limits';

const enc = new TextEncoder();
const PREFIX = 'unsub:v1:';
const MAX_TOKEN = 512;

export async function unsubToken(key: string, userId: string): Promise<string> {
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(key, 'sign'), enc.encode(PREFIX + userId));
  return `${b64(enc.encode(userId))}.${b64(new Uint8Array(sig))}`;
}

/** The user id for a genuine token, else null for anything malformed, forged or foreign. */
export async function verifyUnsubToken(key: string, token: string): Promise<string | null> {
  try {
    const parts = token.split('.');
    if (token.length > MAX_TOKEN || parts.length !== 2) return null;
    const [idPart, sigPart] = parts as [string, string];
    const idBytes = unb64(idPart);
    const sig = unb64(sigPart);
    // Canonical form only: atob ignores spare trailing bits, so two spellings would otherwise verify as one token.
    if (!idPart || b64(idBytes) !== idPart || b64(sig) !== sigPart) return null;
    const userId = new TextDecoder('utf-8', { fatal: true }).decode(idBytes);
    // subtle.verify compares the MAC in constant time.
    return (await crypto.subtle.verify('HMAC', await hmacKey(key, 'verify'), sig, enc.encode(PREFIX + userId))) ? userId : null;
  } catch {
    return null;
  }
}

const MAX_BODY = 1024;
const empty = (status: number) => new Response(null, { status, headers: { 'cache-control': 'no-store' } });
const see = (query: string) => new Response(null, { status: 303, headers: { location: `${routes.unsubscribe}${query}`, 'cache-control': 'no-store' } });

/** The whole body as a form, or null when it is over 1 KB or is not a form. Buffered then measured, so a chunked body cannot skip the cap. */
async function readForm(request: Request): Promise<FormData | null> {
  const type = request.headers.get('content-type');
  if (!type || Number(request.headers.get('content-length') ?? 0) > MAX_BODY) return null;
  const buf = await request.arrayBuffer();
  if (buf.byteLength > MAX_BODY) return null;
  // formData() reads urlencoded and multipart alike (readBody refuses multipart); a body of any other type throws.
  return new Response(buf, { headers: { 'content-type': type } }).formData().catch(() => null);
}

export type UnsubDeps = { db: D1Database; key: string; limiter: RateLimit; now(): Date };

/**
 * POST /finder/unsubscribe, two shapes on one URL (B-10). An RFC 8058 one-click request (body `List-Unsubscribe=One-Click`, token in the query)
 * answers 200, 400, 429 or 500 with an empty body and never redirects. Anything else is the confirm form (token in a hidden field) and
 * redirects with a status key. The signed token is the only credential; already off counts as success. Never reads a cookie or session.
 */
export async function handleUnsubscribe(request: Request, deps: UnsubDeps): Promise<Response> {
  if (request.method !== 'POST') return empty(405);
  let oneClick = false;
  let token = '';
  try {
    const form = await readForm(request);
    if (!form) return empty(400);
    oneClick = form.get('List-Unsubscribe') === 'One-Click';
    const raw = oneClick ? new URL(request.url).searchParams.get('t') : form.get('token');
    token = typeof raw === 'string' ? raw : '';
    const userId = token ? await verifyUnsubToken(deps.key, token) : null;
    if (!userId) return oneClick ? empty(400) : see('?status=invalid');
    // Per token owner, never per address: a mail provider's shared IP must not be throttled.
    if (!(await burst(deps.limiter, `unsub:${userId}`))) return oneClick ? empty(429) : see(`?t=${encodeURIComponent(token)}&status=rateLimited`);
    await setMatchUpdates(deps.db, userId, false, deps.now());
    return oneClick ? empty(200) : see('?done=1');
  } catch (e) {
    console.error('unsubscribe_error', e instanceof Error ? e.name : 'unknown');
    return oneClick ? empty(500) : see(token ? `?t=${encodeURIComponent(token)}&status=server` : '?status=invalid');
  }
}
