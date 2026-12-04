import { afterEach, describe, expect, it, vi } from 'vitest';
import { SITEVERIFY_URL, verifyTurnstile } from '../src/lib/turnstile';

const ok = (over: object = {}) => Response.json({ success: true, hostname: 'example.com', ...over });
const spy = (impl: () => Promise<Response>) => vi.spyOn(globalThis, 'fetch').mockImplementation(impl);
const verify = (over: Partial<Parameters<typeof verifyTurnstile>[0]> = {}) =>
  verifyTurnstile({ token: 'tok', secret: 's3cret', expectedHostnames: 'example.com', ...over });

afterEach(() => vi.restoreAllMocks());

// Every failure after the token check logs exactly one reason code and nothing else.
const logged = () => vi.spyOn(console, 'error').mockImplementation(() => {});

describe('verifyTurnstile fails closed', () => {
  it.each([
    ['empty', ''],
    ['missing', undefined],
    ['a number', 42],
    ['null', null],
    ['2049 chars', 'x'.repeat(2049)],
  ])('returns false for a token that is %s without calling siteverify', async (_n, token) => {
    const f = spy(async () => ok());
    expect(await verify({ token })).toBe(false);
    expect(f).not.toHaveBeenCalled();
  });

  it('returns true for success with an allowed hostname and posts secret, response and remoteip', async () => {
    const f = spy(async () => ok());
    expect(await verify({ ip: '203.0.113.9' })).toBe(true);
    const [url, init] = f.mock.calls[0]!;
    expect(url).toBe(SITEVERIFY_URL);
    const sent = (init as RequestInit).body as URLSearchParams;
    expect(Object.fromEntries(sent)).toEqual({ secret: 's3cret', response: 'tok', remoteip: '203.0.113.9' });
  });

  it('accepts a 2048-char token (boundary)', async () => {
    spy(async () => ok());
    expect(await verify({ token: 'x'.repeat(2048) })).toBe(true);
  });

  it('returns false when siteverify says success false', async () => {
    spy(async () => ok({ success: false }));
    expect(await verify()).toBe(false);
  });

  it('returns false on a non-2xx siteverify answer', async () => {
    spy(async () => new Response('{"success":true,"hostname":"example.com"}', { status: 500 }));
    expect(await verify()).toBe(false);
  });

  it('returns false when fetch rejects', async () => {
    spy(async () => {
      throw new Error('network');
    });
    expect(await verify()).toBe(false);
  });

  it('returns false for a hostname outside the allowlist', async () => {
    spy(async () => ok({ hostname: 'evil.test' }));
    expect(await verify()).toBe(false);
  });

  it('returns false when the answer has no hostname', async () => {
    spy(async () => Response.json({ success: true }));
    expect(await verify()).toBe(false);
  });

  it('returns false for an empty allowlist', async () => {
    spy(async () => ok());
    expect(await verify({ expectedHostnames: '' })).toBe(false);
  });
});

describe('verifyTurnstile logs one reason code per failure', () => {
  it.each([
    ['unset', undefined],
    ['empty', ''],
    ['blank', '   '],
  ])('fails closed on a %s secret without calling siteverify', async (_n, secret) => {
    const f = spy(async () => ok());
    const log = logged();
    expect(await verify({ secret: secret as string })).toBe(false);
    expect(f).not.toHaveBeenCalled();
    expect(log.mock.calls).toEqual([['turnstile:missing-secret']]);
  });

  it.each([
    ['turnstile:http', () => new Response('{}', { status: 500 })],
    ['turnstile:rejected', () => ok({ success: false })],
    ['turnstile:hostname', () => ok({ hostname: 'evil.test' })],
  ])('logs %s', async (code, answer) => {
    spy(async () => answer());
    const log = logged();
    expect(await verify()).toBe(false);
    expect(log.mock.calls).toEqual([[code]]);
  });

  it.each([
    ['turnstile:timeout', new DOMException('timed out', 'TimeoutError')],
    ['turnstile:network', new Error('network')],
  ])('logs %s when fetch rejects', async (code, err) => {
    spy(async () => {
      throw err;
    });
    const log = logged();
    expect(await verify()).toBe(false);
    expect(log.mock.calls).toEqual([[code]]);
  });

  it('logs nothing on success or on a missing token', async () => {
    spy(async () => ok());
    const log = logged();
    expect(await verify()).toBe(true);
    expect(await verify({ token: '' })).toBe(false);
    expect(log).not.toHaveBeenCalled();
  });
});
