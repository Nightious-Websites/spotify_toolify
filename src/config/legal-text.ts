// Draft legal text for counsel (D-07). Scoped to exactly what Phase 1 does: one email list.
// Every claim here must match the build; if the code changes, change the text and bump legal.consentVersion.
import { brand, legal, routes, type Segment } from './site';

export type LegalSection = { id: string; heading: string; body: Segment[][] };

const contact: Segment = { text: legal.contactEmail, href: `mailto:${legal.contactEmail}` };
const removeLink: Segment = { text: 'remove your email address', href: routes.remove };

export const privacySections: LegalSection[] = [
  {
    id: 'who-we-are',
    heading: 'Who we are',
    body: [
      [`${legal.controller} runs ${brand.name} and decides how your email address is used. That makes it the controller of the data described here.`],
      ['You can reach us at ', contact, '.'],
    ],
  },
  {
    id: 'what-we-collect',
    heading: 'What we collect',
    body: [
      ['When you join the list we store your email address, the time you agreed, and the version of the consent text you agreed to.'],
      [
        'When you use a form, Cloudflare Turnstile checks in your browser that you are a person. It looks at your IP address and some browser signals. We pass your IP address on to Turnstile to confirm the result, and to limit repeated attempts. We do not store it with your email address.',
      ],
      ['Cloudflare also processes standard request data, such as your IP address and browser type, to deliver the site to you.'],
    ],
  },
  {
    id: 'why-and-legal-basis',
    heading: 'Why we use it, and our legal basis',
    body: [
      [`We use your email address only to tell you when ${brand.name} launches new tools. We have not sent any emails yet.`],
      [
        'Our legal basis is your consent (Art 6(1)(a) of the GDPR). You can withdraw it at any time by using the page to ',
        removeLink,
        '. Withdrawing does not affect anything done before.',
      ],
    ],
  },
  {
    id: 'who-processes-it',
    heading: 'Who processes it',
    body: [
      ['Cloudflare hosts the site and acts as our processor. We use Cloudflare Workers to run the site, Cloudflare D1 to store the list, and Cloudflare Turnstile for the bot check.'],
      ['We do not sell your data or share it with anyone else.'],
    ],
  },
  {
    id: 'how-long-we-keep-it',
    heading: 'How long we keep it',
    body: [
      ['We keep your email address until you remove it or we close the list. Removing it deletes it from the live list straight away. Our database host may keep backups that still contain it for up to 30 days, after which it is gone from them too. Our logs do not contain your email address.'],
    ],
  },
  {
    id: 'your-rights',
    heading: 'Your rights and how to use them',
    body: [
      ['You can ', removeLink, ' yourself at any time. The page does not tell anyone whether an address was on the list.'],
      ['For access to your data, correction, or any other right you have under data protection law, email ', contact, '.'],
      ['You can also complain to your national data protection authority.'],
    ],
  },
  {
    id: 'cookies',
    heading: 'Cookies',
    body: [
      [`${brand.name} sets no cookies and uses no analytics or advertising tools.`],
      ['When you use a form, Cloudflare Turnstile runs its check in your browser. We have no control over how that check works inside Cloudflare.'],
    ],
  },
  {
    id: 'contact',
    heading: 'Contact',
    body: [['Questions about this notice or your data: ', contact, '.']],
  },
  {
    id: 'changes',
    heading: 'Changes to this notice',
    body: [
      ['If we change what we collect or why, we will publish a new version number at the top of this page.'],
      ['We store the version you agreed to with your address, so we can show what you agreed to.'],
    ],
  },
];

export const termsSections: LegalSection[] = [
  {
    id: 'who-runs-it',
    heading: `Who runs ${brand.name}`,
    body: [[`${brand.name} is run by ${legal.controller}. By using this site you agree to these terms.`]],
  },
  {
    id: 'what-the-list-is',
    heading: 'What the list is',
    body: [
      [`The list is one optional email list for news about new ${brand.name} tools. Nothing is emailed until a tool launches.`],
      ['You join with one tick box. We do not send a confirmation email.'],
    ],
  },
  {
    id: 'using-the-forms',
    heading: 'Using the forms',
    body: [
      ['Use the forms honestly, and only with your own email address. Do not submit addresses in bulk or with scripts.'],
      ['A bot check and rate limits apply, and we may refuse requests that look automated.'],
    ],
  },
  {
    id: 'not-affiliated',
    heading: 'Not affiliated',
    body: [[`${brand.name} is an independent product. ${brand.nonAffiliation} ${brand.trademarkNote}`]],
  },
  {
    id: 'no-warranty',
    heading: 'No warranty and limits on liability',
    body: [
      ['The site is provided as it is, with no promise that it will always be available or free of errors.'],
      ['To the extent the law allows, we are not liable for losses from using the site. Nothing here limits liability that cannot be limited by law.'],
    ],
  },
  {
    id: 'governing-law',
    heading: 'Governing law',
    body: [['These terms are governed by the law of {GOVERNING_LAW}.']],
  },
  {
    id: 'changes',
    heading: 'Changes to these terms',
    body: [['We may update these terms. The date and version at the top of this page show the latest one.']],
  },
  {
    id: 'contact',
    heading: 'Contact',
    body: [['Questions about these terms: ', contact, '.']],
  },
];
