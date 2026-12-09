// Shared client helpers for every finder form (hook: form[data-finder-form]). Never imports src/scripts/form.ts (the waitlist hook).
// Messages are always set as text, never HTML. The only web storage touched here is dropDraft, which removes the post draft.

/** The editor's unfinished-post draft (R-09). Sign-out and account deletion drop it too, so it never outlives the person on a shared device (WR-08). */
export const DRAFT_KEY = 'toolify:finder:draft:v1';
export const dropDraft = () => {
  try {
    localStorage.removeItem(DRAFT_KEY);
  } catch {
    // storage blocked: there is no draft to drop
  }
};

export type Copy = Record<string, string>;
export type Reply = { status: number; body: Record<string, unknown> | null };

/** The strings the layout serialises into [data-finder-copy]; parsed once. */
let cached: Copy | null = null;
export const readCopy = (): Copy =>
  (cached ??= JSON.parse(document.querySelector('[data-finder-copy]')?.textContent ?? '{}') as Copy);

/** POST (or PUT, DELETE) JSON, same origin. A network failure is `{ status: 0, body: { code: 'network' } }`; a 401 sends the browser to sign in. */
export async function postJson(url: string, body: unknown, method: 'POST' | 'PUT' | 'DELETE' = 'POST'): Promise<Reply> {
  try {
    const res = await fetch(url, {
      method,
      headers: { 'content-type': 'application/json' },
      credentials: 'same-origin',
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    });
    if (res.status === 401) {
      location.assign(`/finder/sign-in?reason=ended&next=${encodeURIComponent(location.pathname)}`);
      return { status: 401, body: null };
    }
    return { status: res.status, body: (await res.json().catch(() => null)) as Reply['body'] };
  } catch {
    return { status: 0, body: { code: 'network' } };
  }
}

/** Server or Better Auth code to its copy key (one table). Anything unknown is `server`. */
const KEYS: Record<string, string> = {
  email_invalid: 'emailInvalid',
  age_required: 'ageRequired',
  turnstile_failed: 'turnstileFailed',
  rate_limited: 'rateLimited',
  send_busy: 'sendBusy',
  network: 'network',
  request_already: 'requestAlready',
  request_unavailable: 'requestUnavailable',
  request_limit: 'requestLimit',
  not_found: 'requestUnavailable',
  action_failed: 'actionFailed',
  INVALID_OTP: 'codeInvalid',
  OTP_EXPIRED: 'codeExpired',
  TOO_MANY_ATTEMPTS: 'codeTooMany',
};
export const errorKey = ({ status, body }: Reply): string =>
  KEYS[String(body?.code ?? '')] ?? (status === 429 ? 'rateLimited' : 'server');

/** Swaps the button label, sets aria-busy and ignores repeat submits. Returns the restore function, or null when already busy. */
export function setBusy(button: HTMLButtonElement, label: string): (() => void) | null {
  if (button.getAttribute('aria-busy') === 'true') return null;
  const idle = button.textContent ?? '';
  button.textContent = label;
  button.setAttribute('aria-busy', 'true');
  return () => {
    button.textContent = idle;
    button.removeAttribute('aria-busy');
  };
}

const slot = (form: HTMLElement, name: string) => form.querySelector<HTMLElement>(`[data-error-for="${name}"]`);
const field = (form: HTMLElement, name: string) => form.querySelector<HTMLElement>(`[name="${name}"]`);

/** Writes each message into its [data-error-for] slot and marks the control invalid and described by the slot. */
export function showErrors(form: HTMLElement, errors: Record<string, string>): void {
  for (const [name, message] of Object.entries(errors)) {
    const el = slot(form, name);
    const input = field(form, name);
    if (!el) continue;
    el.textContent = message;
    input?.setAttribute('aria-invalid', 'true');
    const ids = new Set((input?.getAttribute('aria-describedby') ?? '').split(' ').filter(Boolean));
    ids.add(el.id);
    input?.setAttribute('aria-describedby', [...ids].join(' '));
  }
}

/** Empties every slot and alert; controls go back to aria-invalid="false" with the slot out of aria-describedby. */
export function clearErrors(form: HTMLElement): void {
  for (const el of form.querySelectorAll<HTMLElement>('[data-error-for]')) {
    el.textContent = '';
    const input = field(form, el.dataset.errorFor!);
    if (!input) continue;
    input.setAttribute('aria-invalid', 'false');
    const ids = (input.getAttribute('aria-describedby') ?? '').split(' ').filter((id) => id && id !== el.id);
    if (ids.length) input.setAttribute('aria-describedby', ids.join(' '));
    else input.removeAttribute('aria-describedby');
  }
  for (const alert of form.querySelectorAll<HTMLElement>('[role="alert"]')) alert.textContent = '';
}

/** Error summary for long forms (UI-SPEC): heading from copy (summaryOne, summaryMany) and one link per field. Focuses its heading. */
export function errorSummary(form: HTMLElement, errors: Record<string, string>): void {
  const host = form.querySelector<HTMLElement>('[data-error-summary]');
  if (!host) return;
  const names = Object.keys(errors).filter((name) => field(form, name));
  host.textContent = '';
  if (!names.length) return;
  const h = document.createElement('h2');
  h.tabIndex = -1;
  const copy = readCopy();
  h.textContent = names.length === 1 ? copy.summaryOne! : copy.summaryMany!.replace('{n}', String(names.length));
  const list = document.createElement('ul');
  for (const name of names) {
    const a = document.createElement('a');
    a.href = `#${field(form, name)!.id}`;
    a.textContent = errors[name]!;
    const li = document.createElement('li');
    li.appendChild(a);
    list.appendChild(li);
  }
  host.appendChild(h);
  host.appendChild(list);
  h.focus();
}

/** Sets an alert from a copy key (`server` when the key is unknown). A key that is frozen English inside an es or pt-BR page is marked lang="en". */
export function setAlert(el: HTMLElement, key: string): void {
  const copy = readCopy();
  const known = key in copy;
  el.textContent = known ? copy[key]! : copy.server!;
  const english = (copy.enKeys ?? '').split(',').includes(known ? key : 'server') && document.documentElement.lang !== 'en';
  if (english) el.lang = 'en';
  else el.removeAttribute('lang');
}

/**
 * After a full reload with ?status=, moves focus to the result: a filled alert, else the polite status region. A live region that is already filled
 * at load is not announced, so focus is what makes a screen reader say it.
 */
export function focusResult(): void {
  if (!new URLSearchParams(location.search).has('status')) return;
  const alert = [...document.querySelectorAll<HTMLElement>('[role="alert"]')].find((el) => el.textContent?.trim());
  const status = document.querySelector<HTMLElement>('[data-finder-status]');
  const el = alert ?? (status?.textContent?.trim() ? status : null);
  el?.setAttribute('tabindex', '-1');
  el?.focus();
}

/** The one polite status region of the page. */
export function announce(message: string): void {
  const el = document.querySelector<HTMLElement>('[data-finder-status]');
  if (el) el.textContent = message;
}

type TurnstileApi = { render(el: HTMLElement, options: Record<string, unknown>): string; reset(id?: string): void };

/**
 * Renders the interaction-only Turnstile widget into `slot` (explicit render, so it waits for api.js).
 * `take()` resolves with a token, or null after 12 s or on a widget error; `reset()` discards the single-use token and mints the next.
 */
export function mountTurnstile(slot: HTMLElement): { take(): Promise<string | null>; reset(): void } {
  const api = () => (window as unknown as { turnstile?: TurnstileApi }).turnstile;
  let token: string | null = null;
  let waiter: ((t: string | null) => void) | null = null;
  let id: string | undefined;
  const settle = (t: string | null) => {
    token = t;
    waiter?.(t);
    waiter = null;
  };
  const reset = () => {
    token = null;
    if (id !== undefined) api()?.reset(id);
  };
  const render = () => {
    const ts = api();
    if (!ts || id !== undefined) return;
    id = ts.render(slot, {
      sitekey: slot.dataset.sitekey,
      theme: 'dark',
      size: slot.clientWidth >= 300 ? 'flexible' : 'compact',
      appearance: 'interaction-only',
      callback: settle,
      'error-callback': () => settle(null),
      // shortcut: an expired or timed-out token is replaced silently; take() reports a missing token.
      'expired-callback': reset,
      'timeout-callback': reset,
    });
  };
  if (api()) render();
  else window.addEventListener('load', render, { once: true });
  return {
    reset,
    take: () =>
      token
        ? Promise.resolve(token)
        : new Promise<string | null>((resolve) => {
            waiter = resolve;
            setTimeout(() => waiter === resolve && ((waiter = null), resolve(null)), 12000);
          }),
  };
}
