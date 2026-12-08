// /finder/unsubscribe: the done page's h1 takes focus (a full navigation), and the confirm form shows its busy label and ignores a second press.
// The form still posts natively, so it works with script off.
import { readCopy, setBusy } from './forms';

document.querySelector<HTMLElement>('h1[data-focus]')?.focus();

document.querySelector<HTMLFormElement>('form[data-unsub]')?.addEventListener('submit', (e) => {
  const button = (e.currentTarget as HTMLFormElement).querySelector<HTMLButtonElement>('button[type="submit"]')!;
  if (!setBusy(button, readCopy().saving!)) e.preventDefault();
});
