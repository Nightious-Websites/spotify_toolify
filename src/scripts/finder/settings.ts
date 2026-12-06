// /finder/settings: the busy label on sign-out (the form still posts natively) and account deletion through the shared confirm dialog.
// Text is set through textContent only. The data-request form is a plain post and needs nothing here.
import { bindDialogs } from './dialogs';
import { errorKey, postJson, readCopy, setBusy } from './forms';

const copy = readCopy();

document.querySelector<HTMLFormElement>('form[data-signout]')?.addEventListener('submit', (e) => {
  const button = (e.currentTarget as HTMLFormElement).querySelector<HTMLButtonElement>('button[type="submit"]')!;
  // A repeat submit while busy is ignored; the first one carries on to the redirect.
  if (!setBusy(button, copy.signingOut!)) e.preventDefault();
});

// "confirm" is the red button; Esc and "Keep my account" return nothing and change nothing.
bindDialogs(document, {
  'dlg-delete-account': async (value) => {
    if (value !== 'confirm') return;
    const reply = await postJson('/api/finder/account', { confirm: true });
    if (reply.body?.ok) {
      location.assign('/finder/sign-in?status=deleted');
      return;
    }
    const alertEl = document.querySelector<HTMLElement>('[data-alert]');
    if (alertEl && reply.status !== 401) {
      alertEl.textContent = copy[errorKey(reply)] ?? copy.server!;
      alertEl.focus();
    }
  },
});
