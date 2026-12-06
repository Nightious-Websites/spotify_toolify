// Signed opaque paging cursor (D-10): base64url(JSON position) + '.' + base64url(HMAC-SHA256). Any failure decodes to null,
// which the caller treats as page 1; nothing here throws or says why.
export type CursorPos = { tier: 0 | 1 | 2; score: number; publishedAt: string; id: string };

const enc = new TextEncoder();
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const hmacKey = (key: string, usage: 'sign' | 'verify') => crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);

export async function encodeCursor(pos: CursorPos, key: string): Promise<string> {
  const payload = b64(enc.encode(JSON.stringify([pos.tier, pos.score, pos.publishedAt, pos.id])));
  return `${payload}.${b64(new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(key, 'sign'), enc.encode(payload))))}`;
}

export async function decodeCursor(s: string, key: string): Promise<CursorPos | null> {
  try {
    const [payload, sig, extra] = s.split('.');
    if (!payload || !sig || extra !== undefined) return null;
    // subtle.verify compares the MAC in constant time.
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(key, 'verify'), unb64(sig), enc.encode(payload)))) return null;
    const [tier, score, publishedAt, id] = JSON.parse(new TextDecoder().decode(unb64(payload)));
    if (![0, 1, 2].includes(tier) || !Number.isFinite(score) || typeof publishedAt !== 'string' || typeof id !== 'string') return null;
    return { tier, score, publishedAt, id };
  } catch {
    return null;
  }
}
