import { describe, expect, it } from 'vitest';
import { DIGEST_MAX_AGE_HOURS, EXPORTS_PER_DAY, HARD_DELETE_DAYS, INACTIVITY_DAYS, NOTIFICATION_DAYS, POST_TTL_DAYS, TOMBSTONE_DAYS } from '../src/config/finder';
import { privacySections, termsSections, type LegalSection } from '../src/config/legal-text';
import { copy, legal } from '../src/config/site';

const text = (sections: LegalSection[]) =>
  sections.flatMap((s) => [s.heading, ...s.body.flat().map((seg) => (typeof seg === 'string' ? seg : seg.text))]).join('\n');
const privacy = text(privacySections);
const all = `${privacy}\n${text(termsSections)}`;

// The match-updates consent line, hashed per consent version (T-02.1-78). Changing the line means a new version and a new entry here; never edit an old entry.
const CONSENT_SHA256: Record<string, string> = {
  '2026-12-v3': '4496e23bd05e8c03b24f896e27b154a3864a46a9db9c9d42155008f54139bc0f',
};
const sha256 = async (t: string) =>
  [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');

describe('finder legal drafts', () => {
  it('pins the match-updates consent line to the consent version', async () => {
    expect(CONSENT_SHA256[legal.consentVersion]).toBeDefined();
    expect(await sha256(copy.finder.match.consent)).toBe(CONSENT_SHA256[legal.consentVersion]);
  });

  it('covers every 1B data flow with the numbers from the finder constants', () => {
    expect(privacy).toContain(`Updates are kept for ${NOTIFICATION_DAYS} days`);
    expect(privacy).toContain(`dropped without being sent after ${DIGEST_MAX_AGE_HOURS} hours`);
    expect(privacy).toContain('up to three times a day');
    expect(privacy).toContain('reports other people made about you');
    for (const s of ['Reactions:', 'Match updates:', 'playlist code', 'Your language', 'restore the database', 'Art 6(1)(a)']) expect(privacy).toContain(s);
    expect(EXPORTS_PER_DAY).toBe(3);
  });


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
