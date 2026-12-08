// Signed opaque paging cursor (D-10): base64url(JSON position) + '.' + base64url(HMAC-SHA256). Any failure decodes to null,
// which the caller treats as page 1 (and charges like any other first filtered page); nothing here throws or says why.
// The signed payload also carries the filter set and the issue time, so a saved cursor is good only for the filters it was
// issued under and only for CURSOR_TTL_MINUTES: it cannot be replayed under other filters to dodge the filter quota (WR-03).
import { CURSOR_TTL_MINUTES } from '../config/finder';

export type CursorPos = { tier: 0 | 1 | 2; score: number; publishedAt: string; id: string };

const enc = new TextEncoder();
export const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const hmacKey = (key: string, usage: 'sign' | 'verify') => crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, [usage]);

/** The normalised filter set a cursor is bound to: the same string for the same filters, whatever the query order. */
export const filterTag = (o: { tier?: 'city' | 'country'; mutualOnly?: boolean }) => `${o.tier ?? ''}|${o.mutualOnly ? 1 : 0}`;

export async function encodeCursor(pos: CursorPos, key: string, filters: string, now: Date): Promise<string> {
  const payload = b64(enc.encode(JSON.stringify([pos.tier, pos.score, pos.publishedAt, pos.id, filters, now.getTime()])));
  return `${payload}.${b64(new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(key, 'sign'), enc.encode(payload))))}`;
}

export async function decodeCursor(s: string, key: string, filters: string, now: Date): Promise<CursorPos | null> {
  try {
    const [payload, sig, extra] = s.split('.');
    if (!payload || !sig || extra !== undefined) return null;
    // subtle.verify compares the MAC in constant time.
    if (!(await crypto.subtle.verify('HMAC', await hmacKey(key, 'verify'), unb64(sig), enc.encode(payload)))) return null;
    const [tier, score, publishedAt, id, tag, issuedAt] = JSON.parse(new TextDecoder().decode(unb64(payload)));
    if (![0, 1, 2].includes(tier) || !Number.isFinite(score) || typeof publishedAt !== 'string' || typeof id !== 'string') return null;
    if (tag !== filters || !Number.isFinite(issuedAt)) return null;
    const age = now.getTime() - issuedAt;
    if (age < 0 || age > CURSOR_TTL_MINUTES * 60_000) return null;
    return { tier, score, publishedAt, id };
  } catch {
    return null;
  }
}
