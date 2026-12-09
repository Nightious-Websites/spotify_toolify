// Draft legal text for counsel (D-07, D-15): the email list and the finder. Controller and governing law stay placeholders.
// Every claim here must match the build; if the code changes, change the text and bump legal.consentVersion.
// Retention numbers come from finder.ts so text and code cannot drift. Any edit here must re-pin LEGAL_SHA256 in scripts/check-glass-css.sh.
import {
  BACKUP_DAYS,
  CARD_VIEW_DAYS,
  DIGEST_MAX_AGE_HOURS,
  EXPORTS_PER_DAY,
  HARD_DELETE_DAYS,
  INACTIVITY_DAYS,
  NOTIFICATION_DAYS,
  OUTBOX_SENT_DAYS,
  POST_TTL_DAYS,
  RATE_COUNTER_DAYS,
  SESSION_DAYS,
  TOMBSTONE_DAYS,
} from './finder';
import { brand, legal, routes, type Segment } from './site';

export type LegalSection = { id: string; heading: string; body: Segment[][] };

const contact: Segment = { text: legal.contactEmail, href: `mailto:${legal.contactEmail}` };
const removeLink: Segment = { text: 'remove your email address', href: routes.remove };

const WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
const numberWord = (n: number) => WORDS[n] ?? String(n);

export const privacySections: LegalSection[] = [
  {
    id: 'who-we-are',
    heading: 'Who we are',
    body: [
      [`${legal.controller} runs ${brand.name} and decides how your data is used. That makes it the controller of the data described here: the email list, and the finder if you sign in to it.`],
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
      ['If you sign in to the finder we also store the following.'],
      [
        'Your email address, the time you confirmed that you are 18 or older (stamped by our server; we record your confirmation and do not check your age or identity), and a sign-in session.',
      ],
      [
        'What you put in a post: the clues about you and about your twin that you choose to enter (such as city, age, star sign, when you listen, the month and year you joined, artists, genre and a song), a made-up handle we give the post, and any contacts you choose to share (your email address, Instagram, Discord or another handle). Contacts are shown only to a person whose request you accept.',
      ],
      [
        'Your activity: requests you send and receive with their short notes, people you block, reports you make with the reason and any details you add, and the day you were last seen.',
      ],
      [
        'Reactions: if you react to a post with one of the five emoji, we store which emoji, which post, your account and the time. One reaction per post, and you can change or remove it. People who can see the post see only a count for each emoji, never who reacted.',
      ],
      [
        'Updates: when someone sends you a request, accepts yours or, if you turn on match updates, is a strong match, we store a short note in your updates. It holds an internal id for the other person, what happened, when, and whether you have read it. It holds no clue and no contact.',
      ],
      [
        'Match updates: they are off until you turn them on. When you do, we store that you did, the time, the version of the consent text you saw, and, if you turn them off again, the time you did.',
      ],
      [
        'A playlist link, if you add one to your post: we keep only the playlist code. We drop the rest of a pasted link, including any tracking part.',
      ],
      ['Your language, if you pick one in settings. We store it on your account.'],
      [
        'Keyed hashes: to limit repeated attempts we store a keyed hash of your IP address or email address, which cannot be turned back into the address. For a deleted or banned account we keep one keyed hash of the email address, so a ban cannot be avoided by deleting the account.',
      ],
    ],
  },
  {
    id: 'why-and-legal-basis',
    heading: 'Why we use it, and our legal basis',
    body: [
      [`For the email list, we use your email address only to tell you when ${brand.name} launches new tools. We have not sent any list emails yet. For the finder, we use your email address to sign you in, to send you the request emails you ask for, to send the daily match email if you turn match updates on, and to keep the finder safe.`],
      [
        'Our legal basis is your consent (Art 6(1)(a) of the GDPR). You can withdraw it at any time by using the page to ',
        removeLink,
        '. Withdrawing does not affect anything done before.',
      ],
      ['For the finder, our legal bases are:'],
      ['Contract (Art 6(1)(b)): running the finder you signed in to, including your post, requests and sign-in emails.'],
      ['Consent (Art 6(1)(a)): match updates, in the finder and by email. They are off until you turn them on, and you can turn them off at any time. Turning them off does not affect anything done before.'],
      ['Legitimate interests (Art 6(1)(f)): keeping the finder safe, preventing abuse and moderating reports. You can object to this in the way described under your rights.'],
      ['Legal obligation (Art 6(1)(c)): answering your data protection rights requests.'],
      ['We do not verify who anyone is, and we do not claim that anyone on the finder is who they say they are.'],
    ],
  },
  {
    id: 'who-processes-it',
    heading: 'Who processes it',
    body: [
      ['Cloudflare hosts the site and acts as our processor. We use Cloudflare Workers to run the site, Cloudflare D1 to store the list and the finder data, and Cloudflare Turnstile for the bot check.'],
      [
        'Cloudflare also runs Cloudflare Email Sending for the sign-in and request emails. Cloudflare is based in the United States, so your data may be transferred there. We rely on the EU-US Data Privacy Framework and standard contractual clauses for those transfers.',
      ],
      ['Qboxmail, an email delivery provider in the European Union, also delivers our sign-in and request emails as our processor.'],
      ['The daily match email, if you turn it on, goes through the same email providers. If you add a playlist link, a person who opens it leaves our site, and the service that hosts the playlist has its own privacy notice. We never contact that service ourselves.'],
      ['Discord receives moderator alerts that carry only a report id and a reason code. It receives no personal data.'],
      ['We do not sell your data or share it with anyone else.'],
    ],
  },
  {
    id: 'how-long-we-keep-it',
    heading: 'How long we keep it',
    body: [
      ['For the list, we keep your email address until you remove it or we close the list. Removing it deletes it from the live list straight away. Our database host may keep backups that still contain it for up to 30 days, after which it is gone from them too. Our logs do not contain your email address.'],
      ['For the finder:'],
      [`Your post is visible for ${POST_TTL_DAYS} days after you publish it, and we delete it ${HARD_DELETE_DAYS} days after that.`],
      [`We delete an account, and everything in it, that has not been used for ${Math.round(INACTIVITY_DAYS / 30)} months.`],
      [`When an account is deleted or banned we keep one keyed hash of its email address for ${TOMBSTONE_DAYS} days, and nothing else.`],
      [
        `Rate-limit counters are kept for ${numberWord(RATE_COUNTER_DAYS)} days and records of the cards you viewed for ${numberWord(CARD_VIEW_DAYS)} days. Sent mail queue entries are kept for ${numberWord(OUTBOX_SENT_DAYS)} days. A sign-in session lasts ${SESSION_DAYS} days.`,
      ],
      [`Updates are kept for ${NOTIFICATION_DAYS} days, or until you or the other person block each other, a moderator bans an account, or either account is deleted.`],
      ['A reaction is kept until you change or remove it, the post it is on is deleted, you delete your account, or a block or a ban removes it.'],
      [
        `A match email waiting to be sent is dropped without being sent after ${DIGEST_MAX_AGE_HOURS} hours, or as soon as you turn match updates off. The record that you turned them on, with its time and version, is kept until you delete your account, so we can show what you agreed to.`,
      ],
      ['A playlist code is kept with your post. Your language is kept until you delete your account.'],
      ['An export is made when you ask for it. We do not keep a copy.'],
      [`Backups age out within ${BACKUP_DAYS} days, so deleted data can remain in them until then and is gone from them after that.`],
      [
        `If we ever have to restore the database from a backup, accounts deleted since that backup could come back. Our restore steps delete them again before the site opens to visitors, using the keyed hashes we keep for ${TOMBSTONE_DAYS} days after a deletion.`,
      ],
    ],
  },
  {
    id: 'your-rights',
    heading: 'Your rights and how to use them',
    body: [
      ['You can ', removeLink, ' yourself at any time. The page does not tell anyone whether an address was on the list.'],
      ['If you use the finder you can delete your account yourself in settings. That removes your post, contacts, requests and blocks straight away.'],
      [
        `You can download your data from settings. The file is made when you ask, saves to your device, is never emailed, and you can ask for it up to ${numberWord(EXPORTS_PER_DAY)} times a day. It holds your account, your post and its contacts, your requests and notes, the contacts a person shared with you when you accepted a request, your reactions, your updates, the dates you blocked people (not who), the reports you made, your data requests and your language and match-update settings. It leaves out sign-in sessions and codes, keyed hashes, mail queue entries, rate-limit and viewing records, moderator records, and reports other people made about you.`,
      ],
      ['For anything that is not in the file, use the data request in settings or email us. We answer within one month.'],
      ['You can turn match updates off in settings, or with the link in every match email. The link works when you are signed out.'],
      ['For correction, objection, or any other right you have under data protection law, email ', contact, '.'],
      ['You can also complain to your national data protection authority.'],
    ],
  },
  {
    id: 'cookies',
    heading: 'Cookies',
    body: [
      [
        `${brand.name} uses no analytics or advertising tools. If you sign in to the finder it sets one cookie, toolify.session_token, which keeps you signed in. In production its name starts with __Secure-. It is strictly necessary, so it needs no consent, and it lasts ${SESSION_DAYS} days. We set no other cookies.`,
      ],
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
    id: 'the-finder',
    heading: 'The finder',
    body: [
      ['The finder is for adults only. You must be 18 or older to sign in or post, and by signing in you confirm that you are.'],
      ['You may make one post per season. A post shows the clues you choose and a made-up handle. Your contacts are shown only to a person whose request you accept.'],
      ['If you have a post of your own you can react to other posts with one of five emoji. You can add one playlist link to your post, which is shown to people who can see it. Only share a playlist you are happy for them to see. Match updates are optional and stay off until you turn them on.'],
      ['We do not verify anyone\'s identity and we make no claim that anyone on the finder is who they say they are. Take care before you share anything or meet anyone.'],
    ],
  },
  {
    id: 'conduct',
    heading: 'Conduct and moderation',
    body: [
      ['Do not pretend to be someone else, post about a person without their agreement, harass anyone, send spam, or collect data from the finder by scripts.'],
      ['People can report posts and requests. Moderators review reports, and may hide a post or ban an account. If we remove something or ban an account we may keep a keyed hash of the email address so the ban holds.'],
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
