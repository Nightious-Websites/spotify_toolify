// Sign-in, two steps in one panel (form[data-finder-form="sign-in"]). The email and the code live only in the form fields:
// no web storage, no URL. The final redirect is the server's (safeNext), so this file never decides where to land.
import { OTP_RESEND_SECONDS } from '../../config/finder';
import { announce, clearErrors, errorKey, postJson, readCopy, setBusy, showErrors, type Reply } from './forms';

type Turnstile = { render(el: HTMLElement, options: Record<string, unknown>): string; reset(id?: string): void };
const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

// Same rule as the server: one @, a dot after it.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SEND = '/api/auth/email-otp/send-verification-otp';
const VERIFY = '/api/auth/sign-in/email-otp';
// Failures that belong to a field; every other key goes to the step's alert.
const SLOT: Record<string, string> = { emailInvalid: 'email', ageRequired: 'age', codeInvalid: 'otp', codeExpired: 'otp', codeTooMany: 'otp' };

const form = document.querySelector<HTMLFormElement>('form[data-finder-form="sign-in"]');
if (form) init(form);

function init(form: HTMLFormElement) {
  const copy = readCopy();
  const q = <T extends HTMLElement>(sel: string) => form.querySelector<T>(sel)!;
  const emailStep = q('[data-step-email]');
  const codeStep = q('[data-step-code]');
  const emailEl = q<HTMLInputElement>('input[name="email"]');
  const ageEl = q<HTMLInputElement>('input[name="age"]');
  const codeEl = q<HTMLInputElement>('input[name="otp"]');
  const sendBtn = q<HTMLButtonElement>('[data-send]');
  const verifyBtn = q<HTMLButtonElement>('[data-verify]');
  const resendBtn = q<HTMLButtonElement>('[data-resend]');
  const resendWait = q('[data-resend-wait]');
  const intro = q('[data-code-intro]');
  const slotEl = q('[data-turnstile]');
  const h1 = document.querySelector<HTMLElement>('h1')!;
  const h1Text = h1.textContent;
  const pageTitle = document.title;

  let step: 'email' | 'code' = 'email';
  let token: string | null = null;
  let waiter: ((t: string | null) => void) | null = null;
  let widgetId: string | undefined;
  let lockTimer: ReturnType<typeof setTimeout> | undefined;

  const alertNow = (message: string, focus = true) => {
    const el = (step === 'email' ? emailStep : codeStep).querySelector<HTMLElement>('[role="alert"]')!;
    el.textContent = message;
    if (focus) el.focus();
  };

  // A Turnstile token is single use: mint the next one in the background after every send, so a resend finds it ready.
  const resetWidget = () => {
    token = null;
    if (widgetId !== undefined) turnstile()?.reset(widgetId);
  };
  const takeToken = () =>
    token
      ? Promise.resolve(token)
      : new Promise<string | null>((resolve) => {
          waiter = resolve;
          setTimeout(() => waiter === resolve && ((waiter = null), resolve(null)), 12000);
        });
  const renderWidget = () => {
    const api = turnstile();
    if (!api || widgetId !== undefined) return;
    widgetId = api.render(slotEl, {
      sitekey: slotEl.dataset.sitekey,
      theme: 'dark',
      size: slotEl.clientWidth >= 300 ? 'flexible' : 'compact',
      appearance: 'interaction-only',
      callback: (value: string) => {
        token = value;
        waiter?.(value);
        waiter = null;
      },
      'error-callback': () => {
        token = null;
        waiter?.(null);
        waiter = null;
      },
      // shortcut: an expired or timed-out token is replaced silently; the send path reports a missing token, so no extra notice here.
      'expired-callback': resetWidget,
      'timeout-callback': resetWidget,
    });
  };
  if (turnstile()) renderWidget();
  else window.addEventListener('load', renderWidget, { once: true });

  const fail = (reply: Reply) => {
    const key = errorKey(reply);
    const message = copy[key]!;
    const name = SLOT[key];
    if (!name) return alertNow(message);
    showErrors(form, { [name]: message });
    form.querySelector<HTMLElement>(`[name="${name}"]`)?.focus();
  };

  const lockResend = () => {
    resendBtn.setAttribute('aria-disabled', 'true');
    resendBtn.setAttribute('aria-describedby', resendWait.id);
    resendWait.hidden = false;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(() => {
      resendBtn.removeAttribute('aria-disabled');
      resendBtn.removeAttribute('aria-describedby');
      resendWait.hidden = true;
    }, OTP_RESEND_SECONDS * 1000);
  };

  const showStep = (next: 'email' | 'code') => {
    step = next;
    emailStep.hidden = next !== 'email';
    codeStep.hidden = next !== 'code';
    h1.textContent = next === 'code' ? copy.codeH1! : h1Text;
    document.title = next === 'code' ? copy.codeTitle! : pageTitle;
    announce('');
    clearErrors(form);
    h1.focus();
  };

  // First send (button) and resend (link) share this; the resend only differs in the busy control and the confirmation.
  const send = async (trigger: HTMLButtonElement, resend: boolean) => {
    clearErrors(form);
    const email = emailEl.value.trim();
    if (!resend) {
      const errors: Record<string, string> = {};
      if (!email) errors.email = copy.emailEmpty!;
      else if (!EMAIL_RE.test(email)) errors.email = copy.emailInvalid!;
      if (!ageEl.checked) errors.age = copy.ageRequired!;
      if (Object.keys(errors).length) {
        showErrors(form, errors);
        return (errors.email ? emailEl : ageEl).focus();
      }
    }
    const restore = setBusy(trigger, copy.sending!);
    if (!restore) return;
    const t = await takeToken();
    const reply: Reply = t
      ? await postJson(SEND, { email, type: 'sign-in', ageConfirmed: true, 'cf-turnstile-response': t })
      : { status: 0, body: { code: 'turnstile_failed' } };
    resetWidget();
    restore();
    if (reply.status !== 200) return fail(reply);
    intro.textContent = `${copy.introPre}${email}${copy.introPost}`;
    if (resend) announce(intro.textContent);
    else {
      showStep('code');
      codeEl.value = '';
    }
    lockResend();
  };

  const verify = async () => {
    clearErrors(form);
    const otp = codeEl.value.trim();
    if (!/^\d{6}$/.test(otp)) {
      showErrors(form, { otp: otp ? copy.codeInvalid! : copy.codeEmpty! });
      return codeEl.focus();
    }
    const restore = setBusy(verifyBtn, copy.verifying!);
    if (!restore) return;
    const reply = await postJson(VERIFY, { email: emailEl.value.trim(), otp, ageConfirmed: true });
    restore();
    if (reply.status !== 200) return fail(reply);
    // The server decides the landing page from the same `next` (safeNext), so a reload is the whole redirect.
    const next = new URLSearchParams(location.search).get('next');
    location.assign(`/finder/sign-in${next ? `?next=${encodeURIComponent(next)}` : ''}`);
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void (step === 'email' ? send(sendBtn, false) : verify());
  });
  resendBtn.addEventListener('click', () => {
    if (resendBtn.getAttribute('aria-disabled') !== 'true') void send(resendBtn, true);
  });
  q('[data-change]').addEventListener('click', () => {
    showStep('email');
    emailEl.focus();
  });
}
