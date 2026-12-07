// Card and inbox actions (UI-SPEC sections 6 to 8): the request, report and block dialogs from CardDialogs.astro, and the busy label on the
// inbox's plain accept and decline forms. Text goes in through textContent only (no HTML is ever parsed); the page keeps one status region.
import { bindDialogs } from './dialogs';
import { clearErrors, errorKey, postJson, readCopy, setBusy, announce, type Reply } from './forms';

const copy = readCopy();
const triggers = new Map<string, HTMLElement>(); // dialog id -> the control that opened it

// The one status region carries the result and takes focus: the invoker may be gone (blocked card) or hidden (sent).
const say = (message: string) => {
  announce(message);
  const el = document.querySelector<HTMLElement>('[data-finder-status]');
  el?.setAttribute('tabindex', '-1');
  el?.focus();
};

bindDialogs(document);
for (const t of document.querySelectorAll<HTMLElement>('[data-opens]')) {
  t.addEventListener('click', () => {
    triggers.set(t.dataset.opens!, t);
    const dialog = document.getElementById(t.dataset.opens!);
    if (dialog) clearErrors(dialog);
  });
}

// Each kind: what to post, and whether the reply counts as done. A 404 after a block is done: the first block already removed the pair
// (by connection id) or the post is no longer visible (by post id), so the card goes either way.
const kinds = {
  request: (form: HTMLFormElement, target: Target) => ({ url: '/api/finder/request', body: { ...target, note: field(form, 'note').trim() || undefined } }),
  report: (form: HTMLFormElement, target: Target) => ({
    url: '/api/finder/report',
    body: { ...target, reason: form.querySelector<HTMLInputElement>('input[name="reason"]:checked')?.value, details: field(form, 'details').trim() || undefined },
  }),
  block: (_form: HTMLFormElement, target: Target) => ({ url: '/api/finder/block', body: target }),
};
type Target = { postId: string } | { connectionId: string };
const field = (form: HTMLFormElement, name: string) => (form.elements.namedItem(name) as HTMLTextAreaElement).value;
const isDone = (kind: keyof typeof kinds, r: Reply) => (kind === 'request' || kind === 'report' ? r.status === 201 : r.status === 200 || r.status === 404);
const fillHandle = (template: string, handle: string) => template.split('{h}').join(handle);

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-finder-form]')) {
  const kind = form.dataset.finderForm as keyof typeof kinds;
  const dialog = form.closest('dialog');
  if (!(kind in kinds) || !dialog) continue;
  const alertEl = form.querySelector<HTMLElement>('[data-alert]')!;

  form.addEventListener('submit', async (e) => {
    const button = (e as SubmitEvent).submitter as HTMLButtonElement | null;
    if (button?.value === 'cancel') return; // the dismiss button closes the dialog natively
    e.preventDefault();
    const trigger = triggers.get(dialog.id);
    const send = form.querySelector<HTMLButtonElement>('button[value="send"]');
    if (!trigger || !send) return;
    clearErrors(form);

    if (kind === 'report' && !form.querySelector('input[name="reason"]:checked')) {
      alertEl.textContent = copy.reasonRequired!;
      alertEl.focus();
      return;
    }
    const target: Target = trigger.dataset.postId ? { postId: trigger.dataset.postId } : { connectionId: trigger.dataset.connectionId! };
    const restore = setBusy(send, send.dataset.busy!);
    if (!restore) return;
    const { url, body } = kinds[kind](form, target);
    const reply = await postJson(url, body);
    restore();
    if (reply.status === 401) return; // postJson is sending the browser to sign in

    if (!isDone(kind, reply)) {
      alertEl.textContent = copy[errorKey(reply)] ?? copy.server!;
      alertEl.focus();
      return;
    }
    const handle = trigger.dataset.handle ?? '';
    dialog.close();
    form.reset();
    if (kind === 'request') {
      const card = trigger.closest('article');
      trigger.hidden = true;
      card?.querySelector<HTMLElement>('[data-sent]')?.removeAttribute('hidden');
      say(fillHandle(dialog.dataset.done!, handle));
    } else if (kind === 'report') {
      const footer = trigger.closest('footer');
      if (footer && !footer.querySelector('.report-note')) {
        const note = document.createElement('p');
        note.className = 'caption report-note';
        note.textContent = dialog.dataset.done!;
        footer.appendChild(note);
      }
      say(dialog.dataset.done!);
    } else {
      (trigger.closest('li') ?? trigger.closest('article'))?.remove();
      say(fillHandle(dialog.dataset.done!, handle));
    }
  });
}

// Inbox: accept and decline are plain POST forms that redirect back (they work without script); script only shows the busy label.
for (const form of document.querySelectorAll<HTMLFormElement>('form[data-decide]')) {
  form.addEventListener('submit', (e) => {
    const button = (e as SubmitEvent).submitter as HTMLButtonElement | null;
    if (button && !setBusy(button, button.dataset.busy!)) e.preventDefault();
  });
}

// After a decide form redirects back with ?status=, the message in the status region is what the user needs to hear and see.
if (document.querySelector('[data-inbox]') && new URLSearchParams(location.search).has('status')) {
  const el = document.querySelector<HTMLElement>('[data-finder-status]');
  el?.setAttribute('tabindex', '-1');
  el?.focus();
}
