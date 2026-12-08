import { describe, expect, it } from 'vitest';
import runbook from '../docs/restore-runbook.md?raw';

describe('restore runbook', () => {
  it.each(['time-travel info', 'time-travel restore', 'bookmark', 'tombstone', 're-erase', 'session', '4 hours', 'maintenance'])('mentions %s', (word) => {
    expect(runbook).toContain(word);
  });
});
