// Public handles, `Adjective Noun NN`: colours and weather, then instruments and birds. Plain English only.
// Randomness is crypto.getRandomValues, never the non-crypto generator (RESEARCH V6): a handle must not be guessable from another.
export const ADJECTIVES = [
  'Amber', 'Azure', 'Blue', 'Bronze', 'Coral', 'Cobalt', 'Copper', 'Crimson', 'Golden', 'Green', 'Indigo', 'Ivory',
  'Jade', 'Lilac', 'Maroon', 'Olive', 'Orange', 'Pink', 'Plum', 'Purple', 'Red', 'Rose', 'Ruby', 'Saffron', 'Sage',
  'Scarlet', 'Silver', 'Slate', 'Teal', 'Violet', 'White', 'Yellow',
  'Balmy', 'Breezy', 'Cloudy', 'Crisp', 'Dewy', 'Dusty', 'Foggy', 'Frosty', 'Gusty', 'Hazy', 'Icy', 'Misty',
  'Muggy', 'Rainy', 'Snowy', 'Starry', 'Stormy', 'Sunny', 'Windy', 'Wintry', 'Humid', 'Drizzly', 'Thundery',
  'Sleety', 'Mellow', 'Sparkly', 'Glowing', 'Tidal', 'Dawn', 'Dusk', 'Autumn', 'Summer',
] as const;

export const NOUNS = [
  'Banjo', 'Bass', 'Bell', 'Bongo', 'Bugle', 'Cello', 'Clarinet', 'Cymbal', 'Drum', 'Fiddle', 'Flute', 'Gong',
  'Guitar', 'Harp', 'Horn', 'Kazoo', 'Lute', 'Lyre', 'Mandolin', 'Oboe', 'Organ', 'Piano', 'Piccolo', 'Sitar',
  'Synth', 'Tuba', 'Ukulele', 'Viola', 'Violin', 'Zither', 'Trumpet', 'Accordion',
  'Robin', 'Wren', 'Finch', 'Heron', 'Swan', 'Crane', 'Dove', 'Eagle', 'Falcon', 'Hawk', 'Ibis', 'Jay', 'Kiwi',
  'Lark', 'Magpie', 'Owl', 'Parrot', 'Pelican', 'Plover', 'Puffin', 'Quail', 'Raven', 'Sparrow', 'Starling',
  'Stork', 'Swift', 'Swallow', 'Thrush', 'Toucan', 'Condor', 'Osprey', 'Egret',
] as const;

export function makeHandle(): string {
  // 2^32 is a multiple of 64, so the word picks are unbiased; the two digits carry a bias too small to matter.
  const [a, b, n] = crypto.getRandomValues(new Uint32Array(3)) as Uint32Array & [number, number, number];
  return `${ADJECTIVES[a % 64]} ${NOUNS[b % 64]} ${String(n % 100).padStart(2, '0')}`;
}
