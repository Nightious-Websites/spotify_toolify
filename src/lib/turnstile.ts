export const SITEVERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

// Fail closed: every doubt (no token, network error, bad answer, unexpected hostname) returns false.
export async function verifyTurnstile(o: {
  token: unknown;
  secret: string;
  ip?: string | null;
  expectedHostnames?: string;
}): Promise<boolean> {
  if (typeof o.token !== 'string' || o.token.length === 0 || o.token.length > 2048) return false;
  // One reason code per failure, never the token, the address or the secret: launch-day misconfiguration must be diagnosable.
  const deny = (reason: string) => (console.error(reason), false);
  if (typeof o.secret !== 'string' || o.secret.trim() === '') return deny('turnstile:missing-secret');
  try {
    const body = new URLSearchParams({ secret: o.secret, response: o.token });
    if (o.ip) body.set('remoteip', o.ip);
    const r = await fetch(SITEVERIFY_URL, { method: 'POST', body, signal: AbortSignal.timeout(10_000) });
    if (!r.ok) return deny('turnstile:http');
    const res = (await r.json()) as { success?: boolean; hostname?: string };
    if (res.success !== true) return deny('turnstile:rejected');
    const hosts = (o.expectedHostnames ?? '').split(',').map((h) => h.trim()).filter(Boolean);
    return !!res.hostname && hosts.includes(res.hostname) ? true : deny('turnstile:hostname'); // empty allowlist => always false
  } catch (e) {
    return deny(e instanceof Error && e.name === 'TimeoutError' ? 'turnstile:timeout' : 'turnstile:network');
  }
}
