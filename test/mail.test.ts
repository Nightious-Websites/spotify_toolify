import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  dataRequestMessage,
  moderatorAlertMessage,
  otpMessage,
  reportReviewMessage,
  requestMessage,
  digestMessage,
  sendMail,
  stubSent,
  type MailEnv,
  type MailMessage,
} from '../src/lib/mail';
import { brand } from '../src/config/site';

const TO = 'person@example.com';
const msg: MailMessage = { to: TO, subject: 'Subject', text: 'Body', kind: 'otp' };
const QBOX = 'https://delivery.qboxmail.com/v1/send';

let qboxCalls: Request[];
let cfSend: ReturnType<typeof vi.fn>;
let logged: string[];
const err = (code: string) => Object.assign(new Error('provider said no'), { code });

// Each case sets how the qbox endpoint answers; the cf binding is a fake object. No real provider is ever called.
const qboxAnswers = (answer: () => Response | Promise<Response>) =>
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    qboxCalls.push(new Request(input, init));
    return answer();
  });
const env = (over: Partial<MailEnv> = {}): MailEnv => ({
  MAIL_PRIMARY: 'qbox',
  MAIL_FALLBACK: 'cf',
  MAIL_FROM: 'Toolify <no-reply@toolify.services>',
  QBOX_SEND_TOKEN: 'fake-send-token',
  EMAIL: { send: cfSend },
  ...over,
});

beforeEach(() => {
  qboxCalls = [];
  cfSend = vi.fn(async () => ({ messageId: 'm1' }));
  logged = [];
  vi.spyOn(console, 'error').mockImplementation((...a) => void logged.push(a.join(' ')));
  vi.spyOn(console, 'log').mockImplementation((...a) => void logged.push(a.join(' ')));
});
afterEach(() => vi.restoreAllMocks());

describe('qbox transport', () => {
  it('202 sends once and does not touch the fallback', async () => {
    qboxAnswers(() => new Response(null, { status: 202 }));
    expect(await sendMail(msg, env())).toEqual({ ok: true, transport: 'qbox' });
    expect(qboxCalls).toHaveLength(1);
    expect(cfSend).not.toHaveBeenCalled();
  });

  it('posts the documented request: Bearer token, messages array, text_body', async () => {
    qboxAnswers(() => new Response(null, { status: 202 }));
    await sendMail({ ...msg, html: '<p>Body</p>' }, env());
    const req = qboxCalls[0]!;
    expect(req.url).toBe(QBOX);
    expect(req.method).toBe('POST');
    expect(req.headers.get('authorization')).toBe('Bearer fake-send-token');
    expect(req.headers.get('content-type')).toBe('application/json');
    expect(await req.json()).toEqual({
      messages: [{ from: 'Toolify <no-reply@toolify.services>', to: [TO], subject: 'Subject', text_body: 'Body', html_body: '<p>Body</p>', tags: ['otp'] }],
    });
  });

  it.each([
    ['429', () => new Response(null, { status: 429, headers: { 'retry-after': '5' } })],
    ['503', () => new Response(null, { status: 503 })],
    ['a timeout', () => Promise.reject(new DOMException('timed out', 'TimeoutError'))],
    ['a network error', () => Promise.reject(new TypeError('fetch failed'))],
  ])('%s falls over to cf exactly once', async (_name, answer) => {
    qboxAnswers(answer);
    expect(await sendMail(msg, env())).toEqual({ ok: true, transport: 'cf' });
    expect(qboxCalls).toHaveLength(1);
    expect(cfSend).toHaveBeenCalledTimes(1);
    expect(cfSend).toHaveBeenCalledWith({ from: 'Toolify <no-reply@toolify.services>', to: TO, subject: 'Subject', text: 'Body', html: undefined });
  });

  it('400 is final: no failover', async () => {
    qboxAnswers(() => new Response(null, { status: 400 }));
    expect(await sendMail(msg, env())).toEqual({ ok: false, transport: 'qbox' });
    expect(cfSend).not.toHaveBeenCalled();
    expect(logged).toEqual(['mail:qbox:400']);
  });

  it('a missing token is final with mail:transport-unconfigured', async () => {
    qboxAnswers(() => new Response(null, { status: 202 }));
    expect(await sendMail(msg, env({ QBOX_SEND_TOKEN: undefined }))).toEqual({ ok: false, transport: 'qbox' });
    expect(qboxCalls).toHaveLength(0);
    expect(cfSend).not.toHaveBeenCalled();
    expect(logged).toEqual(['mail:transport-unconfigured']);
  });
});

describe('cf transport', () => {
  const cfPrimary = (over: Partial<MailEnv> = {}) => env({ MAIL_PRIMARY: 'cf', MAIL_FALLBACK: 'qbox', ...over });

  it('success sends once through the binding', async () => {
    qboxAnswers(() => new Response(null, { status: 202 }));
    expect(await sendMail(msg, cfPrimary())).toEqual({ ok: true, transport: 'cf' });
    expect(cfSend).toHaveBeenCalledTimes(1);
    expect(qboxCalls).toHaveLength(0);
  });

  it.each(['E_DAILY_LIMIT_EXCEEDED', 'E_RATE_LIMIT_EXCEEDED', 'E_INTERNAL_SERVER_ERROR', 'E_DELIVERY_FAILED'])('%s falls over to qbox', async (code) => {
    cfSend.mockRejectedValue(err(code));
    qboxAnswers(() => new Response(null, { status: 202 }));
    expect(await sendMail(msg, cfPrimary())).toEqual({ ok: true, transport: 'qbox' });
    expect(qboxCalls).toHaveLength(1);
    expect(logged).toEqual([`mail:cf:${code}`]);
  });

  it.each(['E_RECIPIENT_SUPPRESSED', 'E_SENDER_NOT_VERIFIED', 'E_RECIPIENT_PLAN_RESTRICTED', 'E_SOMETHING_NEW'])('%s is final: the other provider is not tried', async (code) => {
    cfSend.mockRejectedValue(err(code));
    qboxAnswers(() => new Response(null, { status: 202 }));
    expect(await sendMail(msg, cfPrimary())).toEqual({ ok: false, transport: 'cf' });
    expect(qboxCalls).toHaveLength(0);
  });

  it('a missing binding is final with mail:transport-unconfigured', async () => {
    expect(await sendMail(msg, cfPrimary({ EMAIL: undefined }))).toEqual({ ok: false, transport: 'cf' });
    expect(logged).toEqual(['mail:transport-unconfigured']);
  });
});

describe('one-click headers on every transport', () => {
  const headers = { 'List-Unsubscribe': '<https://toolify.services/finder/unsubscribe?t=abc>', 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' };
  const withHeaders: MailMessage = { ...msg, kind: 'digest', headers };

  it('qbox puts the headers on the message object', async () => {
    qboxAnswers(() => new Response(null, { status: 202 }));
    await sendMail(withHeaders, env());
    expect((await qboxCalls[0]!.json<{ messages: Record<string, unknown>[] }>()).messages[0]!.headers).toEqual(headers);
  });

  it('cf passes the headers to send()', async () => {
    await sendMail(withHeaders, env({ MAIL_PRIMARY: 'cf', MAIL_FALLBACK: 'cf' }));
    expect(cfSend.mock.calls[0]![0].headers).toEqual(headers);
  });

  it('stub logs the headers in its MAIL_STUB line and keeps them on the message', async () => {
    const before = stubSent.length;
    await sendMail(withHeaders, env({ MAIL_PRIMARY: 'stub', MAIL_FALLBACK: 'stub' }));
    expect(stubSent[before]!.headers).toEqual(headers);
    const line = logged.find((l) => l.startsWith('MAIL_STUB '))!;
    expect(JSON.parse(line.slice('MAIL_STUB '.length)).headers).toEqual(headers);
  });

  it('a message without headers sends no headers field to qbox or cf', async () => {
    qboxAnswers(() => new Response(null, { status: 202 }));
    await sendMail(msg, env());
    expect(Object.keys((await qboxCalls[0]!.json<{ messages: Record<string, unknown>[] }>()).messages[0]!)).not.toContain('headers');
    await sendMail(msg, env({ MAIL_PRIMARY: 'cf', MAIL_FALLBACK: 'cf' }));
    expect(Object.keys(cfSend.mock.calls[0]![0])).not.toContain('headers');
  });

  it('the failover provider gets the headers too', async () => {
    qboxAnswers(() => new Response(null, { status: 503 }));
    await sendMail(withHeaders, env());
    expect(cfSend.mock.calls[0]![0].headers).toEqual(headers);
  });

  it('digestMessage sets both headers from the turn-off link it puts in the body', async () => {
    const m = await digestMessage(TO, 'u1', 2, 'en', 'k');
    const url = /https:\/\/\S+\/finder\/unsubscribe\?t=\S+/.exec(m.text)![0];
    expect(m.headers).toEqual({ 'List-Unsubscribe': `<${url}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' });
  });
});

describe('failover limits', () => {
  it('primary equal to fallback never double-sends', async () => {
    qboxAnswers(() => new Response(null, { status: 503 }));
    expect(await sendMail(msg, env({ MAIL_FALLBACK: 'qbox' }))).toEqual({ ok: false, transport: 'qbox' });
    expect(qboxCalls).toHaveLength(1);
  });

  it('both providers failing reports the fallback and stops there', async () => {
    qboxAnswers(() => new Response(null, { status: 503 }));
    cfSend.mockRejectedValue(err('E_DAILY_LIMIT_EXCEEDED'));
    expect(await sendMail(msg, env())).toEqual({ ok: false, transport: 'cf' });
    expect(logged).toEqual(['mail:qbox:503', 'mail:cf:E_DAILY_LIMIT_EXCEEDED']);
  });

  it('an unknown provider name is unconfigured, never a guess', async () => {
    expect(await sendMail(msg, env({ MAIL_PRIMARY: 'smtp', MAIL_FALLBACK: 'smtp' }))).toEqual({ ok: false, transport: 'smtp' });
    expect(logged).toEqual(['mail:transport-unconfigured']);
  });

  it('failure logs carry a reason code and never the address, subject or body', async () => {
    qboxAnswers(() => new Response(null, { status: 500 }));
    cfSend.mockRejectedValue(err('E_RECIPIENT_SUPPRESSED'));
    await sendMail(msg, env());
    for (const line of logged) expect(line).toMatch(/^mail:[a-z-]+(:[A-Za-z0-9_-]+)?$/);
  });
});

describe('stub transport', () => {
  it('records the message and prints one MAIL_STUB line', async () => {
    const before = stubSent.length;
    expect(await sendMail(msg, env({ MAIL_PRIMARY: 'stub', MAIL_FALLBACK: 'stub' }))).toEqual({ ok: true, transport: 'stub' });
    expect(stubSent.slice(before)).toEqual([msg]);
    expect(logged.filter((l) => l.startsWith('MAIL_STUB '))).toHaveLength(1);
  });
});

describe('message builders', () => {
  const builders: [string, MailMessage][] = [
    ['otp', otpMessage(TO, '123456')],
    ['request', requestMessage(TO)],
    ['reportReview', reportReviewMessage(TO)],
    ['dataRequest', dataRequestMessage(TO, 'DR-1')],
    ['moderatorAlert', moderatorAlertMessage(TO, 'R-9', 'harassment')],
  ];

  it('otp text ends with the origin-bound line and the six digits', () => {
    expect(otpMessage(TO, '123456').text.split('\n').at(-1)).toBe('@toolify.services #123456');
  });

  it.each(builders.filter(([name]) => name !== 'otp'))('%s ends with the non-affiliation line', (_name, m) => {
    expect(m.text.split('\n').at(-1)).toBe(brand.nonAffiliation);
  });

  it.each(builders)('%s carries the recipient only in `to`', (_name, m) => {
    expect(m.to).toBe(TO);
    expect(m.subject).not.toContain(TO);
    expect(m.text).not.toContain(TO);
  });

  it('data request and moderator alert carry the ids and reason code, nothing else from the caller', () => {
    expect(dataRequestMessage(TO, 'DR-1').subject).toContain('DR-1');
    const alert = moderatorAlertMessage(TO, 'R-9', 'harassment');
    expect(alert.subject).toContain('R-9');
    expect(alert.text).toContain('harassment');
  });
});

describe('locale-aware builders (B-02)', () => {
  it('otpMessage in en-XA is pseudo-localized but keeps the origin-bound last line', () => {
    const m = otpMessage(TO, '123456', 'en-XA');
    expect(m.subject).toMatch(/^⟦.*⟧$/);
    expect(m.text).toContain('⟦');
    expect(m.text.trim().split('\n').at(-1)).toBe(`@${brand.domain} #123456`);
    expect(m.text).toContain(brand.nonAffiliation);
  });

  it('an unknown locale gives English', () => {
    expect(otpMessage(TO, '123456', 'de')).toEqual(otpMessage(TO, '123456'));
    expect(requestMessage(TO, 'de')).toEqual(requestMessage(TO));
  });

  it('request and report-review notices follow the locale and keep the non-affiliation line', () => {
    for (const m of [requestMessage(TO, 'en-XA'), reportReviewMessage(TO, 'en-XA')]) {
      expect(m.subject).toMatch(/^⟦.*⟧$/);
      expect(m.text).toContain(brand.nonAffiliation);
    }
  });

  it('operator and moderator builders take no locale and stay English', () => {
    expect(dataRequestMessage.length).toBe(2);
    expect(moderatorAlertMessage.length).toBe(3);
    expect(dataRequestMessage(TO, 'r1').subject).not.toContain('⟦');
    expect(moderatorAlertMessage(TO, 'r1', 'spam').text).not.toContain('⟦');
  });
});

describe('digest in every locale (B-02, R-42)', () => {
  const FIRST: Record<string, [number, string][]> = {
    en: [[0, '0 new strong matches'], [1, '1 new strong match on'], [2, '2 new strong matches'], [1_000_000, '1000000 new strong matches']],
    es: [[0, '0 nuevas coincidencias fuertes'], [1, '1 nueva coincidencia fuerte'], [2, '2 nuevas coincidencias fuertes'], [1_000_000, '1000000 de nuevas coincidencias fuertes']],
    'pt-BR': [[0, '0 nova combinação forte'], [1, '1 nova combinação forte'], [2, '2 novas combinações fortes'], [1_000_000, '1000000 de novas combinações fortes']],
  };

  it.each(Object.entries(FIRST).flatMap(([locale, rows]) => rows.map(([n, text]) => [locale, n, text] as const)))('%s with %i uses the right plural form', async (locale, n, text) => {
    const m = await digestMessage(TO, 'u1', n, locale, 'k');
    expect(m.text.split('\n')[0]).toContain(text);
  });

  it.each(['en', 'es', 'pt-BR'])('%s: four lines, absolute links, no personal detail, English non-affiliation last', async (locale) => {
    // The builder takes a count, a locale and a token: nothing below can reach it, and the assertion pins that.
    const seeded = ['ZQHANDLE', 'Lisbon', 'Barcelona', 'ZQCLUE', 'blue', 'leo', 'zq_insta', 'ZQNOTE'];
    const m = await digestMessage(TO, 'u1', 3, locale, 'k');
    const lines = m.text.split('\n');
    expect(lines).toHaveLength(6); // count, link, frequency, turn-off link, blank, non-affiliation
    const links = lines.flatMap((l) => l.match(/\S+:\/\/\S+/g) ?? []);
    expect(links).toHaveLength(2);
    for (const l of links) expect(l).toMatch(/^https:\/\/toolify\.services\//);
    const body = `${m.subject}\n${m.text}`;
    for (const x of seeded) expect(body).not.toContain(x);
    expect(body).not.toMatch(/[^\s@]+@[^\s@]+/);
    expect(body).not.toContain(TO);
    expect(lines.at(-1)).toBe(brand.nonAffiliation);
  });

  it('an unregistered locale falls back to English', async () => {
    expect((await digestMessage(TO, 'u1', 2, 'de', 'k')).text).toContain('2 new strong matches');
  });
});
