// Shared dialog helpers for every finder dialog (UI-SPEC "Dialog anatomy"). The dialogs are native <dialog>: the browser gives focus
// containment, Esc, the back gesture and focus return to the invoker, so this file adds no focus trap, no key handler and no ARIA role.
// Text goes into the DOM through textContent only.

export type Fill = Record<string, string>;
/** Called once per close. `value` is the clicked button's value, or '' when the dialog was dismissed (Esc, back gesture, dismiss). */
export type CloseHandler = (value: string, invoker: HTMLElement | null) => void;

/**
 * A wheel or touch scroll over a modal dialog or its backdrop never reaches the page behind it. `overscroll-behavior: contain` covers a dialog
 * that overflows, but a dialog that fits the viewport is not a scroll container and Chromium still chains the scroll, so the move is cancelled
 * unless a scrollable box between the target and the dialog can still take it (an overflowing dialog, a long textarea).
 */
function guardScroll(dialog: HTMLDialogElement): void {
  const canTake = (from: EventTarget | null, dy: number): boolean => {
    for (let el = from instanceof Element ? from : null; el; el = el.parentElement) {
      const scrolls = /^(auto|scroll)$/.test(getComputedStyle(el).overflowY) && el.scrollHeight > el.clientHeight;
      if (scrolls && (dy < 0 ? el.scrollTop > 0 : dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1)) return true;
      if (el === dialog) break;
    }
    return false;
  };
  dialog.addEventListener('wheel', (e) => !canTake(e.target, e.deltaY) && e.preventDefault(), { passive: false });
  let lastY = 0;
  dialog.addEventListener('touchstart', (e) => (lastY = e.touches[0]?.clientY ?? 0), { passive: true });
  dialog.addEventListener(
    'touchmove',
    (e) => {
      const y = e.touches[0]?.clientY ?? lastY;
      const dy = lastY - y; // finger up (dy > 0) scrolls content down
      lastY = y;
      if (!canTake(e.target, dy)) e.preventDefault();
    },
    { passive: false },
  );
}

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
    guardScroll(dialog);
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
