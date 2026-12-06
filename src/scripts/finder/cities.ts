// City typeahead (UI-SPEC section 5, R-05): a native <datalist> per CityField. Free text is the default and always accepted,
// so nothing here blocks a submit. Options and messages are set through value and textContent only (T-02-46).
import { readCopy } from './forms';

const PAUSE_MS = 250;
const MIN_CHARS = 2;
type City = { id: number; name: string; region: string | null };

function init(host: HTMLElement): void {
  const copy = readCopy();
  const side = host.dataset.side!;
  const form = host.closest('form')!;
  // Typed as an input: the Workers types shadow HTMLSelectElement, and only .value and events are used.
  const country = form.elements.namedItem(`${side}_cc`) as HTMLInputElement;
  const input = host.querySelector<HTMLInputElement>(`input[name="${side}_city"]`)!;
  const idField = host.querySelector<HTMLInputElement>(`input[name="${side}_geoname_id"]`)!;
  const list = host.querySelector<HTMLDataListElement>('datalist')!;
  const helper = host.querySelector<HTMLElement>('[data-city-helper]')!;
  const status = host.querySelector<HTMLElement>('[data-city-status]')!;

  let pause: ReturnType<typeof setTimeout> | undefined;
  let inflight: AbortController | undefined;
  let failed = false;

  // The hidden id is set only on an exact option match; anything else is free text.
  const sync = () => {
    const hit = [...list.options].find((o) => o.value === input.value);
    idField.value = hit?.dataset.id ?? '';
  };

  const lookup = async (query: string) => {
    const mine = (inflight = new AbortController());
    try {
      const res = await fetch(`/api/finder/cities?cc=${encodeURIComponent(country.value)}&q=${encodeURIComponent(query)}`, {
        credentials: 'same-origin',
        signal: mine.signal,
      });
      if (!res.ok) throw new Error(String(res.status));
      const { cities } = (await res.json()) as { cities: City[] };
      if (mine.signal.aborted) return;
      // Replace only now, with the answer to the latest query; until then the previous options stay.
      list.textContent = '';
      for (const c of cities) {
        const option = document.createElement('option');
        option.value = c.region ? `${c.name}, ${c.region}` : c.name;
        option.dataset.id = String(c.id);
        list.appendChild(option);
      }
      failed = false;
      sync();
    } catch {
      if (!mine.signal.aborted) failed = true;
    }
  };

  // Every keystroke drops the request still in flight, so a late answer to an older query can never replace the options.
  const schedule = () => {
    clearTimeout(pause);
    inflight?.abort();
    const query = input.value.trim();
    if (country.value && query.length >= MIN_CHARS) pause = setTimeout(() => lookup(query), PAUSE_MS);
  };

  input.addEventListener('input', () => {
    sync();
    schedule();
  });
  input.addEventListener('change', sync);

  // A new country invalidates the picked city and its options.
  country.addEventListener('change', () => {
    idField.value = '';
    list.textContent = '';
    failed = false;
    status.textContent = '';
    helper.textContent = country.value ? copy.cityHelper! : copy.cityNeedCountry!;
    schedule();
  });

  // The status line is read out on blur only, never per keystroke.
  input.addEventListener('blur', () => {
    const typed = input.value.trim();
    status.textContent = !typed || !country.value ? '' : idField.value ? copy.cityMatched! : failed ? copy.citySuggestFail! : copy.cityFree!;
  });
}

for (const host of document.querySelectorAll<HTMLElement>('[data-city-field]')) init(host);
