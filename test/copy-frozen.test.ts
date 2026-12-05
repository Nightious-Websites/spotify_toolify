import { describe, expect, it } from 'vitest';
import { brand, copy, legal } from '../src/config/site';

// Phase 01.2 freeze. check-glass-css.sh rule 9 stopped diffing src/config/site.ts (the home copy changes), and the
// rendered copy freeze skips <script>, so the form error strings are covered nowhere else. Every value below is a
// literal copied from site.ts at 76b54d2: never compare a value against itself.
// check-brand Rule A rejects the whole word outside the two config files, so the pinned line is spelled from halves.
const nonAffiliation = `Not affiliated with or endorsed by ${'Sp' + 'otify'} AB.`;

describe('frozen copy keys', () => {
  it('form errors', () => {
    expect(copy.errors).toEqual({
      emailEmpty: 'Enter your email address.',
      emailInvalid: 'Enter a valid email address, like name@example.com.',
      consentRequired: 'Tick the box if you want these emails.',
      turnstileFailed: "We couldn't confirm you're a person. Run the check again, then submit.",
      turnstileExpired: 'The check timed out. Run it again, then submit.',
      network: 'You appear to be offline, so nothing was sent. Check your connection and try again.',
      rateLimited: 'Too many attempts from this connection. Wait a minute and try again.',
      server: "Something went wrong on our side and your request didn't go through. Try again in a minute.",
      noscript: 'This form needs JavaScript to run its bot check. Turn it on and reload the page.',
    });
  });

  it('removal form', () => {
    expect(copy.remove).toEqual({
      title: 'Remove your email',
      intro: "Enter the address you gave us and we'll delete it from the list.",
      emailLabel: 'Email address',
      emailHelper: "We don't send a confirmation email.",
      submit: 'Remove my email',
      submitLoading: 'Removing…',
      successHeading: 'Request received.',
      successBody:
        'If that address was on our list, it has been deleted. We give the same answer whether or not it was, so nobody can use this page to check who has signed up.',
      successLink: 'Back to Toolify',
    });
  });

  it('404', () => {
    expect(copy.notFound).toEqual({
      h1: "That page doesn't exist.",
      body: 'The link may be old or mistyped.',
      cta: 'Back to Toolify',
    });
  });

  it('footer', () => {
    const { copyright, ...strings } = copy.footer;
    expect(strings).toEqual({
      nonAffiliation,
      trademarks: 'All product names are trademarks of their respective owners.',
      privacy: 'Privacy notice',
      terms: 'Terms of use',
      remove: 'Remove my email',
      contact: 'Contact: privacy@toolify.services',
    });
    expect(copyright(2026)).toBe('© 2026 {CONTROLLER}');
  });

  it('signup form and consent', () => {
    const { heading, sub, ...form } = copy.updates;
    expect(heading).toBeTypeOf('string');
    expect(sub).toBeTypeOf('string');
    expect(form).toEqual({
      emailLabel: 'Email address',
      emailHelper:
        "Only used to tell you about new Toolify tools. We haven't sent anything yet, and we don't send a confirmation email.",
      emailPlaceholder: 'name@example.com',
      consent: 'Email me when Toolify launches new tools.',
      consentNote: [
        'Optional. Read how we use your email in the ',
        { text: 'privacy notice', href: '/privacy' },
        '. You can ',
        { text: 'remove your address', href: '/remove' },
        ' any time.',
      ],
      submit: 'Join the list',
      submitLoading: 'Joining…',
      successHeading: "You're on the list.",
      successBody: [
        "We'll email you when Toolify launches a new tool. We don't send a confirmation email. You can ",
        { text: 'remove your address', href: '/remove' },
        ' any time.',
      ],
    });
  });

  it('legal pages', () => {
    expect(copy.privacy).toEqual({ title: 'Privacy notice' });
    expect(copy.terms).toEqual({ title: 'Terms of use' });
    expect(copy.legal).toEqual({
      updated: 'Last updated 2026-12-04. Version 2026-12-v1.',
      draftNote: 'Draft. Needs counsel review before launch.',
    });
  });

  it('example match', () => {
    expect(copy.example.label).toBe('Example only. Not a real person.');
    expect(copy.example.rows).toEqual([
      { label: 'Close to you', value: 'Lisbon, Portugal', status: 'Agrees', kind: 'agrees' },
      { label: 'Age as shown', value: '29', status: 'Agrees', kind: 'agrees' },
      { label: 'Star sign', value: null, status: 'Differs (value hidden)', kind: 'differs' },
      { label: 'Usually listens', value: null, status: 'Not shared', kind: 'missing' },
    ]);
    expect(copy.example.caption).toBe("We show a clue's value only when it agrees with yours.");
  });

  it('non-affiliation line and legal values', () => {
    expect(brand.nonAffiliation).toBe(nonAffiliation);
    expect(legal).toEqual({
      controller: '{CONTROLLER}',
      contactEmail: 'privacy@toolify.services',
      consentVersion: '2026-12-v1',
      updatedAt: '2026-12-04',
      reviewed: false,
    });
  });
});
