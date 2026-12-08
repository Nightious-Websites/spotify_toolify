import { brand, copy, routes } from '../config/site';
import { OTP_EXPIRES_SECONDS } from '../config/finder';
import { getCopy } from '../config/locales';
import { unsubToken } from './unsub';

export type MailKind = 'otp' | 'request' | 'report_review' | 'data_request' | 'moderator_alert' | 'digest';
export type MailMessage = { to: string; subject: string; text: string; html?: string; kind: MailKind; headers?: Record<string, string> };
export type MailEnv = {
  MAIL_PRIMARY: string;
  MAIL_FALLBACK: string;
  MAIL_FROM: string;
  QBOX_SEND_TOKEN?: string;
  EMAIL?: unknown;
};

// Test hook: every message the stub transport "sent".
export const stubSent: MailMessage[] = [];

// retryable: the other provider may succeed (quota, outage, timeout). final: it would not, or must not be tried
// (validation, suppressed or opted-out recipient, nothing configured).
type Outcome = { ok: true } | { ok: false; retryable: boolean; reason: string };
const sent: Outcome = { ok: true };
const final = (reason: string): Outcome => ({ ok: false, retryable: false, reason });
const retry = (reason: string): Outcome => ({ ok: false, retryable: true, reason });

async function qbox(msg: MailMessage, env: MailEnv): Promise<Outcome> {
  if (!env.QBOX_SEND_TOKEN) return final('mail:transport-unconfigured');
  try {
    const res = await fetch('https://delivery.qboxmail.com/v1/send', {
      method: 'POST',
      headers: { authorization: `Bearer ${env.QBOX_SEND_TOKEN}`, 'content-type': 'application/json' },
      body: JSON.stringify({
        messages: [{ from: env.MAIL_FROM, to: [msg.to], subject: msg.subject, text_body: msg.text, html_body: msg.html, tags: [msg.kind], ...(msg.headers && { headers: msg.headers }) }],
      }),
      signal: AbortSignal.timeout(10_000),
    });
    if (res.status === 202) return sent;
    const reason = `mail:qbox:${res.status}`;
    return res.status === 429 || res.status >= 500 ? retry(reason) : final(reason);
  } catch (e) {
    return retry(e instanceof Error && e.name === 'TimeoutError' ? 'mail:timeout' : 'mail:network');
  }
}

// Only these codes mean "this provider is out of room or down". Everything else, suppression included, stays final.
const CF_RETRYABLE = new Set(['E_DAILY_LIMIT_EXCEEDED', 'E_RATE_LIMIT_EXCEEDED', 'E_INTERNAL_SERVER_ERROR', 'E_DELIVERY_FAILED']);

async function cf(msg: MailMessage, env: MailEnv): Promise<Outcome> {
  const binding = env.EMAIL as { send(m: object): Promise<unknown> } | undefined;
  if (!binding) return final('mail:transport-unconfigured');
  try {
    await binding.send({ from: env.MAIL_FROM, to: msg.to, subject: msg.subject, text: msg.text, html: msg.html, ...(msg.headers && { headers: msg.headers }) });
    return sent;
  } catch (e) {
    const code = (e as { code?: unknown } | null)?.code;
    if (typeof code !== 'string') return retry('mail:cf:error'); // shortcut: a throw without a code is treated as an outage, not validation
    return CF_RETRYABLE.has(code) ? retry(`mail:cf:${code}`) : final(`mail:cf:${code}`);
  }
}

function stub(msg: MailMessage): Outcome {
  // Local only: check-predeploy refuses a deploy config whose primary sender is the stub.
  console.log(`MAIL_STUB ${JSON.stringify({ kind: msg.kind, to: msg.to, subject: msg.subject, text: msg.text, headers: msg.headers })}`);
  stubSent.push(msg);
  return sent;
}

const TRANSPORTS: Record<string, (msg: MailMessage, env: MailEnv) => Outcome | Promise<Outcome>> = { qbox, cf, stub };

async function attempt(name: string, msg: MailMessage, env: MailEnv): Promise<Outcome> {
  const out = await (TRANSPORTS[name]?.(msg, env) ?? final('mail:transport-unconfigured'));
  if (!out.ok) console.error(out.reason); // reason code only: never the address, subject or body
  return out;
}

// Switching providers is configuration: MAIL_PRIMARY, then MAIL_FALLBACK only after a retryable failure.
export async function sendMail(msg: MailMessage, env: MailEnv): Promise<{ ok: boolean; transport: string }> {
  let transport = env.MAIL_PRIMARY;
  let out = await attempt(transport, msg, env);
  if (!out.ok && out.retryable && env.MAIL_FALLBACK !== transport) {
    transport = env.MAIL_FALLBACK;
    out = await attempt(transport, msg, env);
  }
  return { ok: out.ok, transport };
}

// The last line is the origin-bound OTP line (UI-SPEC): "@host #code".
// The caller passes a locale already checked against enabledLocales(env). nonAffiliation and the last line stay outside the deck.
export function otpMessage(email: string, code: string, locale = 'en'): MailMessage {
  const minutes = Math.round(OTP_EXPIRES_SECONDS / 60);
  const otp = getCopy(locale).mail.otp;
  const text = [...otp.body(code, minutes), brand.nonAffiliation, '', `@${brand.domain} #${code}`].join('\n');
  return { to: email, subject: otp.subject, text, kind: 'otp' };
}

// Builders take ids and codes only, never a handle, note, clue or report detail (SAFE-02, FIND-06).
const notice = (to: string, kind: MailKind, subject: string, body: readonly string[]): MailMessage => ({
  to,
  subject,
  text: [...body, '', brand.nonAffiliation].join('\n'),
  kind,
});

export const requestMessage = (to: string, locale = 'en') => {
  const m = getCopy(locale).mail.request;
  return notice(to, 'request', m.subject, m.body);
};
export const reportReviewMessage = (to: string, locale = 'en') => {
  const m = getCopy(locale).mail.reportReview;
  return notice(to, 'report_review', m.subject, m.body);
};
export const dataRequestMessage = (to: string, requestId: string) =>
  notice(to, 'data_request', copy.mail.dataRequest.subject(requestId), copy.mail.dataRequest.body(requestId));
export const moderatorAlertMessage = (to: string, reportId: string, reasonCode: string) =>
  notice(to, 'moderator_alert', copy.mail.moderatorAlert.subject(reportId), copy.mail.moderatorAlert.body(reportId, reasonCode));

/**
 * Count, a locale and a token only, never a handle, clue, location, note or address (R-42, T-02.1-63). Both links are absolute.
 * The one-click headers (RFC 8058) carry the same turn-off URL. shortcut: no sender or postal line; counsel decides, then it reuses {CONTROLLER}.
 */
export async function digestMessage(to: string, userId: string, count: number, locale: string, key: string): Promise<MailMessage> {
  const m = getCopy(locale).mail.digest;
  const unsubUrl = `${brand.url}${routes.unsubscribe}?t=${await unsubToken(key, userId)}`;
  return {
    to,
    subject: m.subject,
    text: [...m.body(count, `${brand.url}${routes.requests}?state=updates`, unsubUrl), '', brand.nonAffiliation].join('\n'),
    kind: 'digest',
    headers: { 'List-Unsubscribe': `<${unsubUrl}>`, 'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click' },
  };
}
