// Pins one example clue at a time: the pressed chip lights its pip (CSS :has() reads aria-pressed); pressing it again clears it.
// The pressed clue's own chip text (label and status, plus the note on the one that differs) is also spoken through the polite <output>.
document.querySelector('[data-clue-meter]')?.addEventListener('click', (e) => {
  const chip = (e.target as Element).closest<HTMLButtonElement>('.chip');
  if (!chip) return;
  const meter = chip.closest('[data-clue-meter]')!;
  const on = chip.getAttribute('aria-pressed') !== 'true';
  for (const c of meter.querySelectorAll('.chip')) c.setAttribute('aria-pressed', 'false');
  chip.setAttribute('aria-pressed', String(on));
  const say = [chip.textContent?.replace(/\s+/g, ' ').trim(), chip.dataset.note].filter(Boolean).join('. ');
  meter.querySelector('output')!.textContent = on ? say : '';
});
