// Shared dialog helpers for every finder dialog (UI-SPEC "Dialog anatomy"). The dialogs are native <dialog>: the browser gives focus
// containment, Esc, the back gesture and focus return to the invoker, so this file adds no focus trap, no key handler and no ARIA role.
// Text goes into the DOM through textContent only.

export type Fill = Record<string, string>;
/** Called once per close. `value` is the clicked button's value, or '' when the dialog was dismissed (Esc, back gesture, dismiss). */
export type CloseHandler = (value: string, invoker: HTMLElement | null) => void;

/** Sets the text of each [data-fill=key] node from `fill`, then opens the dialog as a modal. */
export function openDialog(dialog: HTMLDialogElement, fill: Fill = {}): void {
  for (const [key, value] of Object.entries(fill)) {
    for (const node of dialog.querySelectorAll<HTMLElement>(`[data-fill="${key}"]`)) node.textContent = value;
  }
  dialog.showModal();
}

/**
 * Wires every [data-opens=dialogId] trigger under `root`: a click copies the trigger's data-* attributes into the fill and opens the dialog.
 * `onClose` is keyed by dialog id. When the invoker is gone after the handler ran (a blocked card), focus goes to the status region.
 */
export function bindDialogs(root: ParentNode, onClose: Record<string, CloseHandler> = {}): void {
  const invokers = new Map<HTMLDialogElement, HTMLElement>();
  for (const trigger of root.querySelectorAll<HTMLElement>('[data-opens]')) {
    const dialog = document.getElementById(trigger.dataset.opens!);
    if (!(dialog instanceof HTMLDialogElement)) continue;
    trigger.addEventListener('click', () => {
      invokers.set(dialog, trigger);
      const { opens: _opens, ...fill } = trigger.dataset;
      openDialog(dialog, fill as Fill);
    });
  }
  for (const dialog of root.querySelectorAll<HTMLDialogElement>('dialog')) {
    dialog.addEventListener('close', () => {
      const value = dialog.returnValue;
      dialog.returnValue = ''; // Esc sets no value and browsers differ on clearing the last one, so reset after reading
      const invoker = invokers.get(dialog) ?? null;
      invokers.delete(dialog);
      onClose[dialog.id]?.(value, invoker);
      if (invoker && !invoker.isConnected) {
        const status = document.querySelector<HTMLElement>('[data-finder-status]');
        status?.setAttribute('tabindex', '-1');
        status?.focus();
      }
    });
  }
}
