// Pins one example clue at a time: the pressed chip lights its pip (CSS :has() reads aria-pressed); pressing it again clears it.
document.querySelector('[data-clue-meter]')?.addEventListener('click', (e) => {
  const chip = (e.target as Element).closest<HTMLButtonElement>('.chip');
  if (!chip) return;
  const on = chip.getAttribute('aria-pressed') !== 'true';
  for (const c of chip.closest('[data-clue-meter]')!.querySelectorAll('.chip')) c.setAttribute('aria-pressed', 'false');
  chip.setAttribute('aria-pressed', String(on));
});
