import { describe, expect, it } from 'vitest';
import { HARD_DELETE_DAYS, INACTIVITY_DAYS, POST_TTL_DAYS, TOMBSTONE_DAYS } from '../src/config/finder';
import { privacySections, termsSections, type LegalSection } from '../src/config/legal-text';
import { legal } from '../src/config/site';

const text = (sections: LegalSection[]) =>
  sections.flatMap((s) => [s.heading, ...s.body.flat().map((seg) => (typeof seg === 'string' ? seg : seg.text))]).join('\n');
const privacy = text(privacySections);
const all = `${privacy}\n${text(termsSections)}`;

describe('finder legal drafts', () => {
  it('names the processors, the cookie and the rights timing', () => {
    for (const s of ['Qboxmail', 'Cloudflare', 'Discord', 'toolify.session_token', 'within one month']) expect(all).toContain(s);
  });

  it('states backups age out within 30 days', () => {
    expect(privacy).toMatch(/Backups age out within 30 days/);
  });

  it('renders retention numbers from the finder constants', () => {
    expect(privacy).toContain(`visible for ${POST_TTL_DAYS} days`);
    expect(privacy).toContain(`${HARD_DELETE_DAYS} days after that`);
    expect(privacy).toContain(`${Math.round(INACTIVITY_DAYS / 30)} months`);
    expect(privacy).toContain(`for ${TOMBSTONE_DAYS} days`);
  });

  it('stays a draft: placeholders kept, not reviewed, no em dash', () => {
    expect(all).toContain('{CONTROLLER}');
    expect(legal.controller).toBe('{CONTROLLER}');
    expect(all).toContain('{GOVERNING_LAW}');
    expect(legal.reviewed).toBe(false);
    expect(all).not.toContain('—');
  });

  it('carries the finder terms', () => {
    const terms = text(termsSections);
    for (const s of ['adults only', 'one post per season', 'We do not verify anyone', 'ban an account', 'not affiliated']) {
      expect(terms.toLowerCase()).toContain(s.toLowerCase());
    }
  });
});
