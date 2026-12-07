// /admin/reports: Hide and Ban ask first. Without this script both buttons simply submit their form (the page works script-off).
// The dialogs are the shared native <dialog> (dialogs.ts): focus starts on the safe action, Esc and "Keep ..." change nothing.
import { bindDialogs, type CloseHandler } from './dialogs';

// The click would submit the form before the moderator answered, so it only opens the dialog.
for (const button of document.querySelectorAll<HTMLButtonElement>('button[data-opens]')) button.addEventListener('click', (e) => e.preventDefault());

// Confirming submits the tile's form with the clicked button as the submitter, so its name and value (the action) go with it.
const confirmed: CloseHandler = (value, invoker) => {
  if (value === 'confirm' && invoker instanceof HTMLButtonElement) invoker.form?.requestSubmit(invoker);
};

bindDialogs(document, { 'dlg-hide': confirmed, 'dlg-ban': confirmed });
