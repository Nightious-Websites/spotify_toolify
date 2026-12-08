// Unsubscribe token (B-10): b64url(userId) + '.' + b64url(HMAC-SHA256(UNSUB_HMAC_KEY, 'unsub:v1:' + userId)).
// No expiry: rotating UNSUB_HMAC_KEY revokes every link. The key is dedicated and the prefix versioned, so a cursor or
// tombstone MAC can never verify here. Alphabet is base64url only, so the token is safe in a URL and a mail header.
import { b64, hmacKey, unb64 } from './cursor';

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

// RED stub (02.1-18): replaced by the real handler in the GREEN commit.
export async function handleUnsubscribe(_request: Request, _deps: { db: D1Database; key: string; limiter: RateLimit; now(): Date }): Promise<Response> {
  return new Response(null, { status: 501 });
}
