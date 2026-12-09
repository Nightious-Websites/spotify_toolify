// /finder/settings: the busy label on the sign-out, match updates, language and export forms (each still posts natively) and account deletion
// through the shared confirm dialog. Labels come from data-* attributes; text is set through textContent only. The data-request form is a plain post and needs nothing here.
import { bindDialogs } from './dialogs';
import { dropDraft, errorKey, focusResult, postJson, readCopy, setAlert, setBusy } from './forms';

const copy = readCopy();

// Saving the language reloads with ?status=localeDone: the h1 is where focus starts. Any other result is focused by focusResult().
if (new URLSearchParams(location.search).get('status') === 'localeDone') {
  const h1 = document.querySelector<HTMLElement>('h1');
  h1?.setAttribute('tabindex', '-1');
  h1?.focus();
} else focusResult();

document.querySelector<HTMLFormElement>('form[data-signout]')?.addEventListener('submit', (e) => {
  const button = (e.currentTarget as HTMLFormElement).querySelector<HTMLButtonElement>('button[type="submit"]')!;
  // A repeat submit while busy is ignored; the first one carries on to the redirect.
  if (!setBusy(button, copy.signingOut!)) e.preventDefault();
});

// Match updates, language and export: busy label with aria-busy, repeat submits ignored. The first two navigate, so the busy state only needs undoing when the
// page comes back from the back/forward cache. An export is a download and the page stays, so it says the download started and frees the button after a moment.
for (const form of document.querySelectorAll<HTMLFormElement>('form[data-busy]')) {
  form.addEventListener('submit', (e) => {
    const restore = setBusy(form.querySelector<HTMLButtonElement>('button[type="submit"]')!, form.dataset.busy!);
    if (!restore) return e.preventDefault();
    addEventListener('pageshow', (p) => p.persisted && restore(), { once: true });
    if (form.dataset.started) {
      // A refused export (the daily limit) answers 303 and unloads the page: say "started" only if the page is still here after a moment.
      const started = setTimeout(() => (document.querySelector('[data-finder-status]')!.textContent = form.dataset.started!), 1500);
      addEventListener('pagehide', () => clearTimeout(started), { once: true });
      setTimeout(restore, 3000);
    }
  });
}

// "confirm" is the red button; Esc and "Keep my account" return nothing and change nothing.
bindDialogs(document, {
  'dlg-delete-account': async (value) => {
    if (value !== 'confirm') return;
    const reply = await postJson('/api/finder/account', { confirm: true });
    if (reply.body?.ok) {
      dropDraft(); // the deleted account's unfinished post must not stay readable on this device (WR-08)
      location.assign('/finder/sign-in?status=deleted');
      return;
    }
    const alertEl = document.querySelector<HTMLElement>('[data-alert="delete"]');
    if (alertEl && reply.status !== 401) {
      setAlert(alertEl, errorKey(reply));
      alertEl.focus();
    }
  },
});
