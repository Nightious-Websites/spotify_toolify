// Single config module (D-08): brand, routes, legal and every user-facing string.
// The trademark may appear only inside copy VALUES (descriptive use), never in a key or identifier.

export type Segment = string | { text: string; href: string };

const name = 'Toolify';
const domain = 'toolify.services';
const tagline = 'Look for your Audio Twin';
const nonAffiliation = 'Not affiliated with or endorsed by Spotify AB.';
const description = `${name} helps you look for the person Wrapped called your Audio Twin. Post your clues, compare the evidence and connect only if you both agree.`;

export const brand = {
  name,
  domain,
  url: `https://${domain}`,
  tagline,
  title: `${name} | ${tagline}`,
  description,
  ogTitle: `${name} | ${tagline}`,
  ogDescription: description,
  ogImage: '/og.png',
  themeColor: '#08080b',
  locale: 'en',
  nonAffiliation,
  trademarkNote: 'All product names are trademarks of their respective owners.',
} as const;

export const routes = {
  home: '/',
  privacy: '/privacy',
  terms: '/terms',
  remove: '/remove',
  finder: '/finder',
  updates: '#updates',
} as const;

export const legal = {
  // D-07: the owner supplies the entity before deploy.
  controller: '{CONTROLLER}',
  contactEmail: `privacy@${domain}`,
  // Bump whenever copy.updates.consent or the privacy notice scope changes.
  consentVersion: '2026-12-v1',
  updatedAt: '2026-12-04',
  reviewed: false,
} as const;

export const copy = {
  nav: {
    skip: 'Skip to main content',
    updates: 'Get updates',
  },
  hero: {
    h1: 'Somewhere out there, someone listened like you.',
    sub: 'Wrapped gave you an Audio Twin and no way to reach them. Post the clues, read the evidence, and meet only if you both say yes.',
    cta: 'Find your Audio Twin',
    cta2: 'Read how it works',
    note: 'Free. 18+ only. No Spotify login needed.',
    caption: 'Cover. Ice setting / No. 01',
  },
  how: {
    heading: 'Three steps, no guesswork',
    // Read aloud before each step title ("Step 1: ..."); the numerals are decorative.
    stepPrefix: 'Step',
    steps: [
      {
        title: 'Post your clues.',
        body: 'The city, age and star sign Wrapped showed about your twin, plus a few about you.',
      },
      {
        title: 'Read the evidence.',
        body: "Each match lists what agrees, what differs and what's missing. We never claim to know who anyone is.",
      },
      {
        title: "Say yes, or don't.",
        body: 'Send a request with an optional note. Contact details stay hidden until they accept.',
      },
    ],
  },
  example: {
    heading: 'Exhibit A: a match, annotated',
    aria: 'Example match',
    plateCaption: 'Candle on toile, detail',
    label: 'Example only. Not a real person.',
    statusPrefix: 'Status:',
    rows: [
      { label: 'Close to you', value: 'Lisbon, Portugal', status: 'Agrees', kind: 'agrees' },
      { label: 'Age as shown', value: '29', status: 'Agrees', kind: 'agrees' },
      { label: 'Star sign', value: null, status: 'Differs (value hidden)', kind: 'differs' },
      { label: 'Usually listens', value: null, status: 'Not shared', kind: 'missing' },
    ],
    caption: "We show a clue's value only when it agrees with yours.",
  },
  trust: {
    heading: 'The fine print, in large print',
    // Fact tiles: true product facts only (60-day expiry, 18+, zero logins).
    sixty: { fig: '60', unit: 'days', line: 'Posts expire on their own' },
    adultsFig: '18+',
    adults: 'Adults only, with block and report on every match.',
    contact: 'Contact details stay hidden until a request is accepted.',
    zero: { fig: '0', unit: 'logins', line: 'You type the clues yourself' },
    // The meter label is the frozen example.label; its chips and pips are the frozen example.rows.
    meter: {
      count: '4 clues',
      score: '2 of 4',
      scoreUnit: 'clues agree',
      hint: 'Pick a clue to find it in the count.',
      chipsLabel: 'Example clues and their status',
      statusPrefix: 'status',
      pips: ['Agrees', 'Agrees', 'Differs', 'Not shared'],
    },
    pull: 'Only the clues that agree show their value.',
    pullSource: 'From the match card, Exhibit A',
  },
  updates: {
    heading: 'More tools, in the next issue',
    sub: 'The finder is the first Toolify tool. Tools for your own listening data come next. Leave your email to hear when one launches.',
    emailLabel: 'Email address',
    emailHelper:
      "Only used to tell you about new Toolify tools. We haven't sent anything yet, and we don't send a confirmation email.",
    emailPlaceholder: 'name@example.com',
    // This exact string is the consent text; changing it requires bumping legal.consentVersion.
    consent: 'Email me when Toolify launches new tools.',
    consentNote: [
      'Optional. Read how we use your email in the ',
      { text: 'privacy notice', href: routes.privacy },
      '. You can ',
      { text: 'remove your address', href: routes.remove },
      ' any time.',
    ] satisfies Segment[],
    submit: 'Join the list',
    submitLoading: 'Joining…',
    successHeading: "You're on the list.",
    successBody: [
      "We'll email you when Toolify launches a new tool. We don't send a confirmation email. You can ",
      { text: 'remove your address', href: routes.remove },
      ' any time.',
    ] satisfies Segment[],
  },
  remove: {
    title: 'Remove your email',
    intro: "Enter the address you gave us and we'll delete it from the list.",
    emailLabel: 'Email address',
    emailHelper: "We don't send a confirmation email.",
    submit: 'Remove my email',
    submitLoading: 'Removing…',
    successHeading: 'Request received.',
    successBody:
      'If that address was on our list, it has been deleted. We give the same answer whether or not it was, so nobody can use this page to check who has signed up.',
    successLink: `Back to ${name}`,
  },
  errors: {
    emailEmpty: 'Enter your email address.',
    emailInvalid: 'Enter a valid email address, like name@example.com.',
    consentRequired: 'Tick the box if you want these emails.',
    turnstileFailed: "We couldn't confirm you're a person. Run the check again, then submit.",
    turnstileExpired: 'The check timed out. Run it again, then submit.',
    network: 'You appear to be offline, so nothing was sent. Check your connection and try again.',
    rateLimited: 'Too many attempts from this connection. Wait a minute and try again.',
    server: "Something went wrong on our side and your request didn't go through. Try again in a minute.",
    noscript: 'This form needs JavaScript to run its bot check. Turn it on and reload the page.',
  },
  footer: {
    nonAffiliation: brand.nonAffiliation,
    trademarks: brand.trademarkNote,
    privacy: 'Privacy notice',
    terms: 'Terms of use',
    remove: 'Remove my email',
    contact: `Contact: ${legal.contactEmail}`,
    copyright: (year: number) => `© ${year} ${legal.controller}`,
  },
  privacy: { title: 'Privacy notice' },
  terms: { title: 'Terms of use' },
  legal: {
    updated: `Last updated ${legal.updatedAt}. Version ${legal.consentVersion}.`,
    draftNote: 'Draft. Needs counsel review before launch.',
  },
  notFound: {
    h1: "That page doesn't exist.",
    body: 'The link may be old or mistyped.',
    cta: `Back to ${name}`,
  },
  meta: {
    title: `${name} | ${tagline}`,
    description,
  },
} as const;
