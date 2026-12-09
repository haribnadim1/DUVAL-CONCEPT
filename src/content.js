// All words about each place, in one file. Read by the island (panels) and by the full pages (/info/...).
// No three.js and no DOM here, so the build can read it too.
// Titles exactly as registered. No invented claims, quotes or prices.

import { ROUTES } from './routes.js';

/**
 * id -> {
 *   n: '01', name: building name on the island, sub: short label (menus, chips),
 *   title: headline, body: paragraphs,
 *   kind: 'place' | 'hub' | 'contact' | 'reviews' | 'service', parent?: id
 * }
 */
const MAIN = {
  clinic: {
    name: 'The clinic', sub: 'About and team', kind: 'place',
    title: 'A calm clinic on Jumeira Street.',
    body: [
      'Duval Digital Smile Design Polyclinic sits at 252 Jumeira Street, Jumeira First.',
      'Fourteen dentists work here, led by Dr. Duval Aloush, General Dentist, together with a specialist periodontist and a dentist with implantology privileges.',
      'A Dubai Health Authority licensed facility, no. 0002291.',
    ],
  },
  smile: {
    name: 'Smile design studio', sub: 'Smile design', kind: 'place',
    title: 'Your smile, designed before it is made.',
    body: [
      'Photos and a conversation first. Then your new smile is designed on screen, to the millimetre.',
      'You preview it before anything is made, and only then does it become real in porcelain.',
    ],
  },
  treatments: { name: 'Treatment pavilion', sub: 'Treatments', kind: 'hub', title: 'Nine treatments, one careful team.', body: [] },
  abroad: {
    name: 'Arrivals pier', sub: 'Visiting from abroad', kind: 'place',
    title: 'Worth the journey.',
    body: [
      'Patients travel to Duval from abroad, some as far as Australia.',
      'Message us on WhatsApp before you book flights. We will confirm how many visits your treatment needs and how long to stay.',
    ],
  },
  contact: { name: 'The lighthouse', sub: 'Contact', kind: 'contact', title: 'Find us, or just say hello.', body: [] },
  reviews: { name: 'Open-air cinema', sub: 'Reviews and videos', kind: 'reviews', title: 'What patients say about Duval.', body: [] },
};

// The clinic's own list of services (sent by the clinic, December 2026).
// Descriptions are general, plain-language explanations; the clinic should confirm them before launch.
const SERVICE_LIST = [
  ['consultation', 'The conversation house', 'Consultation'],
  ['xray', 'The X-ray lab', 'X-ray'],
  ['veneers', 'The porcelain atelier', 'Ceramic veneers'],
  ['rootcanal', 'The root house', 'Root canal treatment'],
  ['fillings', 'The repair workshop', 'Fillings'],
  ['cleaning', 'The fountain house', 'Soft and deep cleaning'],
  ['whitening', 'The white villa', 'Whitening'],
  ['implants', 'The spiral tower', 'Implants'],
  ['crowns', 'The crown pavilion', 'Crowns'],
];

const num = (i) => String(i + 1).padStart(2, '0');

export const MAIN_IDS = Object.keys(MAIN);
export const SERVICE_IDS = SERVICE_LIST.map(([id]) => id);

export const CONTENT = {
  ...Object.fromEntries(MAIN_IDS.map((id, i) => [id, { n: num(i), ...MAIN[id] }])),
  ...Object.fromEntries(SERVICE_LIST.map(([id, name, sub], i) => [id, {
    n: num(i), name, sub, kind: 'service', parent: 'treatments',
    title: ROUTES[id].title, body: [ROUTES[id].description],
  }])),
};

// What reviews mention most (themes, not quotes). Source: Google reviews, November 2026.
export const REVIEW_THEMES = [
  'Natural-looking results',
  'Patients fly in from abroad, as far as Australia',
  'Veneers still perfect years later',
  'A warm welcome, down to a smoothie on arrival',
  'Precise, never rushed',
  'Work that patients describe as artistry',
];
