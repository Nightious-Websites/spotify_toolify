import { brand, copy } from '../config/site';
import { OTP_EXPIRES_SECONDS } from '../config/finder';

export type MailKind = 'otp' | 'request' | 'report_review' | 'data_request' | 'moderator_alert';
export type MailMessage = { to: string; subject: string; text: string; html?: string; kind: MailKind };
export type MailEnv = {
  MAIL_PRIMARY: string;
  MAIL_FALLBACK: string;
  MAIL_FROM: string;
  QBOX_SEND_TOKEN?: string;
  EMAIL?: unknown;
};

// Test hook: every message the stub transport "sent". Plan 02 adds the qbox and cf transports.
export const stubSent: MailMessage[] = [];

export async function sendMail(msg: MailMessage, env: MailEnv): Promise<{ ok: boolean; transport: string }> {
  const transport = env.MAIL_PRIMARY;
  if (transport === 'stub') {
    // Local only: check-predeploy refuses a deploy config whose primary sender is the stub.
    console.log(`MAIL_STUB ${JSON.stringify({ kind: msg.kind, to: msg.to, subject: msg.subject, text: msg.text })}`);
    stubSent.push(msg);
    return { ok: true, transport };
  }
  console.error('mail:transport-unconfigured');
  return { ok: false, transport };
}

// The last line is the origin-bound OTP line (UI-SPEC): "@host #code".
export function otpMessage(email: string, code: string): MailMessage {
  const minutes = Math.round(OTP_EXPIRES_SECONDS / 60);
  const text = [...copy.mail.otp.body(code, minutes), brand.nonAffiliation, '', `@${brand.domain} #${code}`].join('\n');
  return { to: email, subject: copy.mail.otp.subject, text, kind: 'otp' };
}
