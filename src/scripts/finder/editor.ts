// Post editor (form[data-finder-form="post"], UI-SPEC section 5): create (POST with Turnstile), edit (PUT with Turnstile) and delete (DELETE through the
// shared confirm dialog). The body is the flat shape of 02-04 and server errors reuse its field names, so each lands in its own slot.
// Client checks mirror parsePostInput as a convenience only; the server is authoritative (T-02-47). Text is set through textContent only.
import { bindDialogs } from './dialogs';
import { announce, clearErrors, DRAFT_KEY, dropDraft, errorKey, errorSummary, mountTurnstile, postJson, readCopy, setAlert, setBusy, showErrors, type Reply } from './forms';

const ENDPOINT = '/api/finder/post';
const SIDES = ['own', 'twin'] as const;
const SIDE_FIELDS = ['cc', 'city', 'age', 'sign', 'listens', 'listens_other', 'joined_month', 'joined_year', 'artists', 'genre', 'song'];
// The optional clues counted by "{n} added" (the joined pair counts once). Same rule as ClueFields.astro.
const CLUES = ['age', 'sign', 'listens', 'joined_month', 'artists', 'genre', 'song'];
// Draft (R-09): the location and clue fields, plus the playlist (not a contact field and not sensitive, R-32). An explicit allowlist, so contacts, the email and the Turnstile token can never reach storage (T-02-45).
const DRAFT_FIELDS = [...SIDES.flatMap((p) => [...SIDE_FIELDS, 'geoname_id'].map((f) => `${p}_${f}`)), 'playlist'];

const form = document.querySelector<HTMLFormElement>('form[data-finder-form="post"]');
if (form) init(form);

function init(form: HTMLFormElement) {
  const copy = readCopy();
  const edit = form.dataset.mode === 'edit';
  const button = form.querySelector<HTMLButtonElement>('[data-submit]')!;
  const alertEl = form.querySelector<HTMLElement>('[data-alert]')!;
  const created = document.querySelector<HTMLElement>('[data-created]');
  const turnstile = mountTurnstile(form.querySelector<HTMLElement>('[data-turnstile]')!);

  const get = (name: string) => (form.elements.namedItem(name) as HTMLInputElement | HTMLSelectElement | null)?.value.trim() ?? '';

  /** The flat body of 02-04. The geoname id must be a number: a digit string over four characters would be read as invalid. */
  function collect(): Record<string, unknown> {
    const body: Record<string, unknown> = {};
    for (const p of SIDES) {
      for (const f of SIDE_FIELDS) body[`${p}_${f}`] = get(`${p}_${f}`);
      const id = get(`${p}_geoname_id`);
      if (id) body[`${p}_geoname_id`] = Number(id);
    }
    body.share_email = (form.elements.namedItem('share_email') as HTMLInputElement).checked;
    for (const f of ['instagram', 'discord', 'other']) body[f] = get(f);
    body.playlist = get('playlist'); // no client check (B-05): the server parses it and an empty value removes the playlist
    return body;
  }

  /** Same rules as parsePostInput, keyed by the same field names; each value is the finished message. */
  function validate(b: Record<string, unknown>): Record<string, string> {
    const errs: Record<string, string> = {};
    const s = (k: string) => String(b[k] ?? '');
    for (const p of SIDES) {
      if (!s(`${p}_cc`)) errs[`${p}_cc`] = copy.countryRequired!;
      if (!b[`${p}_geoname_id`] && !s(`${p}_city`)) errs[`${p}_city`] = copy.cityRequired!;
      const age = s(`${p}_age`);
      const [lo, hi] = p === 'own' ? [18, 99] : [13, 99];
      if (age && !(/^\d{2}$/.test(age) && Number(age) >= lo && Number(age) <= hi)) errs[`${p}_age`] = p === 'own' ? copy.ageOwn! : copy.ageTwin!;
      if (!s(`${p}_joined_month`) !== !s(`${p}_joined_year`)) errs[`${p}_joined`] = copy.joinedPair!;
      if (s(`${p}_listens`) === 'other' && !s(`${p}_listens_other`)) errs[`${p}_listens_other`] = copy.listensOther!;
    }
    const insta = s('instagram').replace(/^@/, '');
    if (insta && !/^[A-Za-z0-9._]{1,30}$/.test(insta)) errs.instagram = copy.contactInvalid!;
    const discord = s('discord').toLowerCase();
    if (discord && !/^[a-z0-9._]{2,32}$/.test(discord)) errs.discord = copy.contactInvalid!;
    if (!b.share_email && !s('instagram') && !s('discord') && !s('other')) errs.contact = copy.contactNone!;
    return errs;
  }

  /** A server field code to its message. `invalid` can only be a malformed handle here: every select sends a listed value. */
  const serverMessage = (name: string, code: string) =>
    code === 'ageRange' ? (name.startsWith('own') ? copy.ageOwn! : copy.ageTwin!) : code === 'invalid' ? copy.contactInvalid! : (copy[code] ?? copy.postFailed!);

  const showAlert = (key: string) => {
    setAlert(alertEl, key);
    alertEl.focus();
  };

  // 409: "You already have a post this season. Edit it instead." with the link rebuilt from its three parts.
  const alreadyPosted = () => {
    alertEl.textContent = copy.alreadyPre!;
    const a = document.createElement('a');
    a.href = copy.alreadyHref!;
    a.textContent = copy.alreadyLink!;
    alertEl.appendChild(a);
    alertEl.appendChild(document.createTextNode(copy.alreadyPost!));
    alertEl.focus();
  };

  const fail = (reply: Reply) => {
    if (reply.status === 409) return alreadyPosted();
    if (reply.status === 400 && reply.body?.errors) {
      const messages = Object.fromEntries(Object.entries(reply.body.errors as Record<string, string>).map(([k, v]) => [k, serverMessage(k, v)]));
      // Only codes with a slot on this page go to the summary; if none has one (a stale or hand-edited form) the form alert says so.
      const slotted = Object.fromEntries(Object.entries(messages).filter(([k]) => form.querySelector(`[data-error-for="${k}"]`)));
      if (!Object.keys(slotted).length) return showAlert('postFailed');
      showErrors(form, slotted);
      return errorSummary(form, slotted);
    }
    const key = errorKey(reply);
    showAlert(['turnstileFailed', 'rateLimited', 'network'].includes(key) ? key : 'postFailed');
  };

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    clearErrors(form);
    const body = collect();
    const errors = validate(body);
    if (Object.keys(errors).length) {
      showErrors(form, errors);
      return errorSummary(form, errors);
    }
    const restore = setBusy(button, edit ? copy.saving! : copy.publishing!);
    if (!restore) return;
    const token = await turnstile.take();
    if (!token) {
      restore();
      return showAlert('turnstileFailed');
    }
    body['cf-turnstile-response'] = token;
    const reply = await postJson(ENDPOINT, body, edit ? 'PUT' : 'POST');
    turnstile.reset(); // a token is single use: mint the next one now
    restore();
    if (!reply.body?.ok) return fail(reply);
    if (edit) {
      // Clear first so a second save is announced again; focus stays on Save.
      announce('');
      setTimeout(() => announce(copy.saved!), 50);
      // The field shows what the server stored (the canonical link, or nothing once removed), not the text that was pasted.
      const input = form.elements.namedItem('playlist') as HTMLInputElement | null;
      const stored = (reply.body.post as { playlistId?: string | null } | undefined)?.playlistId;
      if (input && stored !== undefined) input.value = stored ? `${input.dataset.base}${stored}` : '';
      return;
    }
    dropDraft();
    form.hidden = true;
    const panel = created!;
    panel.hidden = false;
    panel.querySelector<HTMLElement>('h2')!.focus();
  });

  // "{n} added" stays current as clues change.
  const refreshCount = (p: string) => {
    const n = CLUES.filter((f) => get(`${p}_${f}`)).length + (!get(`${p}_joined_month`) && get(`${p}_joined_year`) ? 1 : 0);
    const caption = form.querySelector<HTMLElement>(`[data-clues-count="${p}"]`);
    if (caption) caption.textContent = n ? copy.cluesAdded!.replace('{n}', String(n)) : '';
    return n;
  };
  for (const details of form.querySelectorAll<HTMLElement>('details[data-clues]')) {
    const p = details.dataset.clues!;
    details.addEventListener('change', () => refreshCount(p));
    details.addEventListener('input', () => refreshCount(p));
  }

  // A field's own error clears as soon as it is edited; the summary and the other slots stay until the next submit.
  form.addEventListener('input', (event) => {
    const el = event.target as HTMLElement;
    const name = el.getAttribute('name');
    const slot = name ? form.querySelector<HTMLElement>(`[data-error-for="${name}"]`) : null;
    if (slot?.textContent) {
      slot.textContent = '';
      el.setAttribute('aria-invalid', 'false');
    }
  });

  // Delete: the dialog's confirm button returns "confirm"; Esc and "Keep my post" return nothing and change nothing.
  bindDialogs(document, {
    'dlg-delete-post': async (value) => {
      if (value !== 'confirm') return;
      const reply = await postJson(ENDPOINT, undefined, 'DELETE');
      // 404: the post was already gone (expired or deleted in another tab), which is the state the user asked for.
      if (reply.body?.ok || reply.status === 404) {
        dropDraft();
        location.assign(copy.deletedHref!);
      } else announce(copy.postFailed!);
    },
  });

  if (!edit) initDraft();

  /** Create form only: every change saves the allowlisted fields; a valid draft is restored on load, a malformed one dropped silently. */
  function initDraft() {
    const note = form.querySelector<HTMLElement>('[data-draft-restored]')!;
    const field = (name: string) => form.elements.namedItem(name) as HTMLInputElement | null;
    const helper = (p: string) => form.querySelector<HTMLElement>(`[data-side="${p}"] [data-city-helper]`)!;

    form.addEventListener('change', () => {
      const draft: Record<string, string> = {};
      for (const name of DRAFT_FIELDS) if (get(name)) draft[name] = get(name);
      try {
        if (Object.keys(draft).length) localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
        else localStorage.removeItem(DRAFT_KEY);
      } catch {
        // storage full or blocked: the form still works without a draft
      }
    });

    let saved: unknown = null;
    try {
      const raw = localStorage.getItem(DRAFT_KEY);
      saved = raw === null ? null : JSON.parse(raw);
    } catch {
      dropDraft();
    }
    if (saved === null) return;
    if (typeof saved !== 'object' || Array.isArray(saved)) return dropDraft();

    let filled = 0;
    for (const name of DRAFT_FIELDS) {
      const value = (saved as Record<string, unknown>)[name];
      const el = field(name);
      if (typeof value !== 'string' || !value || !el) continue;
      el.value = value;
      filled++;
    }
    if (!filled) return dropDraft();
    // Values are set without events, so what cities.ts and the clue caption do on a change is done here.
    for (const p of SIDES) {
      if (get(`${p}_cc`)) helper(p).textContent = copy.cityHelper!;
      if (refreshCount(p)) form.querySelector<HTMLDetailsElement>(`details[data-clues="${p}"]`)!.open = true;
    }
    note.hidden = false;
    note.querySelector('button')!.addEventListener('click', () => {
      dropDraft();
      for (const name of DRAFT_FIELDS) field(name)!.value = '';
      for (const p of SIDES) {
        refreshCount(p);
        helper(p).textContent = copy.cityNeedCountry!;
      }
      note.hidden = true;
      field('own_cc')!.focus();
    });
  }
}
