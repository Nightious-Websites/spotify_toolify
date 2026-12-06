import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { handleAuth } from '../src/lib/auth-gate';
import { authDeps, authPost, ORIGIN, SEND, sendBody, siteverifyOk, VERIFY } from './helpers/seed';

// A fake Better Auth: records what reaches it. The wrapper must refuse before it is ever called.
const handler = vi.fn(async (r: Request) => Response.json({ success: true, body: await r.text() }));
const run = (request: Request) => handleAuth(request, authDeps({ authHandler: handler }));
const SIGN_OUT = '/api/auth/sign-out';

beforeEach(() => {
  handler.mockClear();
  siteverifyOk();
});
afterEach(() => vi.restoreAllMocks());

describe('P6: the wrapper refuses before Better Auth runs', () => {
  const form = (path: string, body: string) =>
    new Request(`${ORIGIN}${path}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body });

  it.each<[string, () => Request, number, string]>([
    ['missing ageConfirmed on send', () => authPost(SEND, sendBody('a@example.com', { ageConfirmed: undefined })), 400, 'age_required'],
    ['ageConfirmed "true" (a string) on send', () => authPost(SEND, sendBody('a@example.com', { ageConfirmed: 'true' })), 400, 'age_required'],
    ['missing ageConfirmed on verify', () => authPost(VERIFY, { email: 'a@example.com', otp: '123456' }), 400, 'age_required'],
    ['ageConfirmed "true" (a string) on verify', () => authPost(VERIFY, { email: 'a@example.com', otp: '123456', ageConfirmed: 'true' }), 400, 'age_required'],
    ['type email-verification', () => authPost(SEND, sendBody('a@example.com', { type: 'email-verification' })), 400, 'bad_request'],
    ['a form-encoded send', () => form(SEND, 'email=a%40example.com&type=sign-in&ageConfirmed=true'), 400, 'bad_request'],
    ['a JSON array body', () => authPost(SEND, '[1,2,3]'), 400, 'bad_request'],
    ['a body over 4,096 bytes', () => authPost(SEND, sendBody('a@example.com', { pad: 'x'.repeat(4100) })), 413, 'bad_request'],
    ['an invalid email', () => authPost(SEND, sendBody('not-an-email')), 400, 'email_invalid'],
    ['a verify without a string otp', () => authPost(VERIFY, { email: 'a@example.com', otp: 123456, ageConfirmed: true }), 400, 'bad_request'],
    ['a sign-out with a body', () => authPost(SIGN_OUT, { sneaky: true }), 400, 'bad_request'],
  ])('%s', async (_name, build, status, code) => {
    const res = await run(build());
    expect(res.status).toBe(status);
    expect(await res.json()).toEqual({ ok: false, code });
    expect(handler).not.toHaveBeenCalled();
  });

  it('a failed Turnstile check on send is 403 turnstile_failed', async () => {
    vi.restoreAllMocks();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(globalThis, 'fetch').mockImplementation(async () => Response.json({ success: false }));
    const res = await run(authPost(SEND, sendBody('a@example.com')));
    expect(res.status).toBe(403);
    expect(await res.json()).toEqual({ ok: false, code: 'turnstile_failed' });
    expect(handler).not.toHaveBeenCalled();
  });

  it.each([
    ['POST', '/api/auth/email-otp/check-verification-otp'],
    ['POST', '/api/auth/email-otp/verify-email'],
    ['POST', '/api/auth/email-otp/request-password-reset'],
    ['POST', '/api/auth/sign-in/magic-link'],
    ['GET', '/api/auth/get-session'],
    ['GET', '/api/auth/ok'],
    ['GET', SEND],
  ])('%s %s is a 404 with an empty body', async (method, path) => {
    const res = await run(new Request(`${ORIGIN}${path}`, { method, headers: { origin: ORIGIN, 'content-type': 'application/json' }, body: method === 'GET' ? null : '{}' }));
    expect(res.status).toBe(404);
    expect(await res.text()).toBe('');
    expect(res.headers.get('set-cookie')).toBeNull();
    expect(handler).not.toHaveBeenCalled();
  });

  it('refusals carry the JSON hardening headers and never a cookie', async () => {
    const refusals = [
      await run(authPost(SEND, '[]')),
      await run(authPost(SEND, sendBody('a@example.com', { ageConfirmed: false }))),
      await run(authPost('/api/auth/sign-in/magic-link', {})),
    ];
    for (const res of refusals) {
      expect(res.headers.get('cache-control')).toBe('no-store');
      expect(res.headers.get('x-content-type-options')).toBe('nosniff');
      expect(res.headers.get('set-cookie')).toBeNull();
    }
    expect(refusals[0]!.headers.get('content-type')).toBe('application/json');
  });
});

describe('what reaches Better Auth', () => {
  it('send forwards only email and type, with the email NFKC-normalised and lower-cased', async () => {
    // Fullwidth "ＡＢＣ@Example.COM" folds to "abc@example.com".
    const res = await run(authPost(SEND, sendBody('  ＡＢＣ@Example.COM ', { ageConfirmedAt: '1999-01-01', extra: 1 })));
    expect(res.status).toBe(200);
    expect(JSON.parse(((await res.json()) as { body: string }).body)).toEqual({ email: 'abc@example.com', type: 'sign-in' });
  });

  it('verify forwards only email and otp', async () => {
    const res = await run(authPost(VERIFY, { email: 'A@Example.com', otp: '123456', ageConfirmed: true, ageConfirmedAt: '1999-01-01', name: 'x' }));
    expect(JSON.parse(((await res.json()) as { body: string }).body)).toEqual({ email: 'a@example.com', otp: '123456' });
  });

  it('keeps the caller headers (origin, cookie) and drops the stale content-length', async () => {
    await run(authPost(VERIFY, { email: 'a@example.com', otp: '123456', ageConfirmed: true }, { cookie: 'k=v' }));
    const forwarded = handler.mock.calls[0]![0];
    expect(forwarded.headers.get('origin')).toBe(ORIGIN);
    expect(forwarded.headers.get('cookie')).toBe('k=v');
    expect(forwarded.headers.get('content-type')).toBe('application/json');
  });
});

describe('sign-out', () => {
  it('form mode answers 303 to the sign-in page and carries every set-cookie Better Auth returned', async () => {
    const headers = new Headers({ 'content-type': 'application/json' });
    headers.append('set-cookie', 'a=; Max-Age=0; Path=/');
    headers.append('set-cookie', 'b=; Max-Age=0; Path=/');
    const res = await handleAuth(
      new Request(`${ORIGIN}${SIGN_OUT}`, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: ORIGIN }, body: '' }),
      authDeps({ authHandler: async () => new Response('{"success":true}', { headers }) }),
    );
    expect(res.status).toBe(303);
    expect(res.headers.get('location')).toBe('/finder/sign-in?status=signedOut');
    expect(res.headers.getSetCookie()).toEqual(['a=; Max-Age=0; Path=/', 'b=; Max-Age=0; Path=/']);
    expect(res.headers.get('cache-control')).toBe('no-store');
  });

  it('JSON mode with an empty object passes Better Auth its answer unchanged', async () => {
    const res = await run(authPost(SIGN_OUT, '{}'));
    expect(res.status).toBe(200);
    expect(handler).toHaveBeenCalledOnce();
    expect(handler.mock.calls[0]![0].headers.get('content-type')).toBeNull();
  });

  it('an unexpected throw answers 500 server_error and logs only the error name', async () => {
    const err = vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleAuth(authPost(SEND, sendBody('secret-address@example.com')), authDeps({ authHandler: async () => { throw new TypeError('secret-address@example.com 123456'); } }));
    expect(res.status).toBe(500);
    expect(await res.json()).toEqual({ ok: false, code: 'server_error' });
    expect(err.mock.calls).toEqual([['auth_gate_error', 'TypeError']]);
  });
});
