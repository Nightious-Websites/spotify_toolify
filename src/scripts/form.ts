// Enhances every form[data-form]: validation, Turnstile, busy state, fetch, error mapping, focus, success.
// The submitted address stays in a local variable: it is never written to the DOM, the URL or a log.

type Turnstile = {
  render(el: HTMLElement, options: Record<string, unknown>): string;
  reset(id?: string): void;
  remove(id?: string): void;
};
type Copy = Record<string, string>;
type Reply = { ok?: boolean; code?: string } | null;

// Same rule as the server: trimmed, 1 to 254 chars, one @, a dot after it.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const turnstile = () => (window as unknown as { turnstile?: Turnstile }).turnstile;

function enhance(form: HTMLFormElement) {
  const copy = JSON.parse(form.querySelector('[data-form-copy]')?.textContent ?? '{}') as Copy;
  const body = form.querySelector<HTMLElement>('[data-form-body]')!;
  const success = form.querySelector<HTMLElement>('[data-success]')!;
  const alertEl = form.querySelector<HTMLElement>('[data-alert]')!;
  const slot = form.querySelector<HTMLElement>('[data-turnstile]')!;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const emailEl = form.querySelector<HTMLInputElement>('input[name="email"]')!;
  const consentEl = form.querySelector<HTMLInputElement>('input[name="consent"]');
  const idleLabel = button.textContent ?? '';

  let token: string | null = null;
  let widgetId: string | undefined;
  let busy = false;
  let submitted = false;

  // Calls turnstile.reset(widgetId): a token is single-use, so every response needs a fresh one.
  const resetWidget = () => {
    token = null;
    if (widgetId !== undefined) turnstile()?.reset(widgetId);
  };

  // Messages are set as text, never HTML.
  const showAlert = (message: string, focus: boolean) => {
    alertEl.textContent = message;
    if (focus) alertEl.focus();
  };

  const setFieldError = (input: HTMLInputElement, message: string) => {
    const el = form.querySelector<HTMLElement>(`[data-error-for="${input.name}"]`)!;
    const ids = (input.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id && id !== el.id);
    if (message) ids.push(el.id);
    el.textContent = message;
    if (message) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
    input.setAttribute('aria-describedby', ids.join(' '));
  };

  // Returns the first invalid field, or null. Field errors only; the alert is separate.
  const validate = () => {
    const email = emailEl.value.trim();
    setFieldError(emailEl, !email ? copy.emailEmpty : EMAIL_RE.test(email) ? '' : copy.emailInvalid);
    if (consentEl) setFieldError(consentEl, consentEl.checked ? '' : copy.consentRequired);
    return form.querySelector<HTMLElement>('[aria-invalid="true"]');
  };

  const setBusy = (on: boolean) => {
    busy = on;
    button.textContent = on ? (button.dataset.labelLoading ?? idleLabel) : idleLabel;
    button.toggleAttribute('aria-busy', on);
    button.setAttribute('aria-disabled', String(on));
    emailEl.readOnly = on;
  };

  const renderWidget = () => {
    const api = turnstile();
    if (!api || widgetId !== undefined) return;
    widgetId = api.render(slot, {
      sitekey: slot.dataset.sitekey,
      theme: 'dark',
      // Flexible is 100% wide but never under 300px; in a narrower slot (320px phones) it would overflow the panel.
      size: slot.clientWidth >= 300 ? 'flexible' : 'compact',
      appearance: 'interaction-only',
      callback: (value: string) => {
        token = value;
      },
      'error-callback': () => {
        token = null;
        showAlert(copy.turnstileFailed, false);
      },
      'expired-callback': () => {
        showAlert(copy.turnstileExpired, false);
        resetWidget();
      },
      'timeout-callback': () => {
        showAlert(copy.turnstileExpired, false);
        resetWidget();
      },
    });
  };
  // api.js is a deferred classic script; if it has not run yet, the window load event covers it.
  if (turnstile()) renderWidget();
  else window.addEventListener('load', renderWidget, { once: true });

  form.addEventListener('input', () => {
    if (submitted) validate();
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (busy) return;
    submitted = true;
    showAlert('', false);
    const invalid = validate();
    if (invalid) return invalid.focus();
    if (!token) return showAlert(copy.turnstileFailed, true);

    const payload: Record<string, unknown> = { email: emailEl.value.trim(), 'cf-turnstile-response': token };
    if (consentEl) payload.consent = consentEl.checked;

    setBusy(true);
    let done = false;
    try {
      const res = await fetch(form.dataset.endpoint!, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(10000),
      });
      const reply = (await res.json().catch(() => null)) as Reply;
      if (res.status === 429) showAlert(copy.rateLimited, true);
      else if (reply?.ok === true) done = true;
      else if (reply?.code === 'turnstile_failed') showAlert(copy.turnstileFailed, true);
      else if (reply?.code === 'email_invalid') {
        setFieldError(emailEl, copy.emailInvalid);
        emailEl.focus();
      } else if (reply?.code === 'consent_required' && consentEl) {
        setFieldError(consentEl, copy.consentRequired);
        consentEl.focus();
      } else showAlert(copy.server, true);
    } catch {
      showAlert(copy.network, true);
    }
    // Tokens are single-use: reset after every response.
    setBusy(false);
    if (done) {
      if (widgetId !== undefined) turnstile()?.remove(widgetId);
      body.hidden = true;
      success.hidden = false;
      success.querySelector<HTMLElement>('[tabindex="-1"]')?.focus();
    } else resetWidget();
  });
}

document.querySelectorAll<HTMLFormElement>('form[data-form]').forEach(enhance);
