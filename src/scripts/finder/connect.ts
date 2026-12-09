// Card and inbox actions (UI-SPEC sections 6 to 8): the request, report and block dialogs from CardDialogs.astro, and the busy label on the
// inbox's plain accept and decline forms. Text goes in through textContent only (no HTML is ever parsed); the page keeps one status region.
import { bindDialogs } from './dialogs';
import { clearErrors, errorKey, focusResult, postJson, readCopy, setAlert, setBusy, announce, type Reply } from './forms';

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
      setAlert(alertEl, errorKey(reply));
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
if (document.querySelector('[data-inbox]')) focusResult();

// Reactions: the form works without script (303 back to the card); this upgrades it to fetch. While it saves the group is aria-busy and its chips are
// aria-disabled. Success rewrites every chip from the reply (counts, own pressed chip, value, names) and announces nothing: aria-pressed is the announcement
// while focus stays on the chip. Failure leaves the chips as they were and writes the fixed message for the code into the status region and the line under the chips.
const count = new Intl.NumberFormat(document.documentElement.lang || undefined);
const REACT_ERRORS: Record<string, string> = { react_no_post: 'reactNoPost', react_limit: 'reactLimit' };

for (const form of document.querySelectorAll<HTMLFormElement>('form[data-react]')) {
  const group = form.closest<HTMLElement>('[data-reactions]')!;
  const chips = [...form.querySelectorAll<HTMLButtonElement>('button.reaction')];
  const note = group.querySelector<HTMLElement>('[data-react-error]');
  form.addEventListener('submit', async (e) => {
    const submitter = (e as SubmitEvent).submitter as HTMLButtonElement | null;
    e.preventDefault();
    if (!submitter || group.getAttribute('aria-busy') === 'true') return;
    const focused = document.activeElement === submitter;
    announce(''); // a stale failure goes, and the same failure twice is announced twice
    if (note) note.textContent = '';
    group.setAttribute('aria-busy', 'true');
    for (const c of chips) c.setAttribute('aria-disabled', 'true'); // not `disabled`: that would blur the focused chip while it saves

    const reply = await postJson('/api/finder/react', { postId: form.querySelector<HTMLInputElement>('[name="postId"]')!.value, kind: submitter.value });
    const reactions = reply.body?.reactions as { counts: Record<string, number>; mine: string | null } | undefined;
    if (reply.status === 200 && reply.body?.ok === true && reactions) {
      for (const c of chips) {
        const kind = c.dataset.kind!;
        const n = reactions.counts[kind] ?? 0;
        const mine = reactions.mine === kind;
        let badge = c.querySelector<HTMLElement>('.count');
        if (n > 0 && !badge) {
          badge = document.createElement('span');
          badge.className = 'count';
          badge.setAttribute('aria-hidden', 'true');
          c.appendChild(badge);
        }
        if (badge) n > 0 ? (badge.textContent = n > 99 ? '99+' : count.format(n)) : badge.remove();
        const label = n > 0 ? group.dataset.labelTemplate!.replace('{l}', c.dataset.name!).replace('{n}', count.format(n)) : c.dataset.name!;
        c.setAttribute('aria-label', label);
        c.title = label;
        c.setAttribute('aria-pressed', String(mine));
        c.classList.toggle('is-pressed', mine);
        c.value = mine ? '' : kind;
      }
    } else if (reply.status !== 401) {
      const message = copy[REACT_ERRORS[String(reply.body?.code ?? '')] ?? 'reactFailed']!;
      announce(message); // the status region says it once; the line beside the chips is for sighted users and is hidden from the tree
      if (note) note.textContent = message;
    }

    for (const c of chips) c.removeAttribute('aria-disabled');
    group.removeAttribute('aria-busy');
    if (focused && document.activeElement !== submitter) submitter.focus();
  });
}
