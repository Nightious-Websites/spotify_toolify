// /finder/unsubscribe: the done page's h1 takes focus (a full navigation), and the confirm form shows its busy label and ignores a second press.
// The form still posts natively, so it works with script off.
import { focusResult, readCopy, setBusy } from './forms';

// The done page's h1, else a server-filled failure after a reload.
const h1 = document.querySelector<HTMLElement>('h1[data-focus]');
if (h1) h1.focus();
else focusResult();

document.querySelector<HTMLFormElement>('form[data-unsub]')?.addEventListener('submit', (e) => {
  const button = (e.currentTarget as HTMLFormElement).querySelector<HTMLButtonElement>('button[type="submit"]')!;
  if (!setBusy(button, readCopy().saving!)) e.preventDefault();
});
