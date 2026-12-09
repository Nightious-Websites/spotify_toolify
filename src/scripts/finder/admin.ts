// /admin/*: Hide, Ban and Unban ask first. Without this script each button simply submits its form (the pages work script-off).
// The dialogs are the shared native <dialog> (dialogs.ts): focus starts on the safe action, Esc and "Keep ..." change nothing, and
// guardScroll keeps the page still behind them. A cancelled unban returns focus to its button (native); a confirmed one removes the button, so
// dialogs.ts moves focus to the status region.
import { bindDialogs, type CloseHandler } from './dialogs';
import { focusResult } from './forms';

// The click would submit the form before the moderator answered, so it only opens the dialog.
for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-opens]')) button.addEventListener('click', (e) => e.preventDefault());

// Confirming submits the tile's form with the clicked button as the submitter, so its name and value (the action) go with it.
const confirmed: CloseHandler = (value, invoker) => {
  if (value === 'confirm' && invoker instanceof HTMLButtonElement) invoker.form?.requestSubmit(invoker);
};

bindDialogs(document, { 'dlg-hide': confirmed, 'dlg-ban': confirmed, 'dlg-unban': confirmed });

// Filtering and paging reload the page, so the h1 takes focus (UI-SPEC interaction contract). Back and reload keep the browser's own restoration.
const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
const q = new URLSearchParams(location.search);
if (nav?.type === 'navigate' && ['cursor', 'reason', 'post', 'action'].some((k) => q.has(k))) document.getElementById('admin-h1')?.focus();
// An action redirects back with ?status=: the result (unbanned, restored, hidden, failed) is what the moderator needs to hear.
else focusResult();
