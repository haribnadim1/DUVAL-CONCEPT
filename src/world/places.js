import * as THREE from 'three';
import { ROUTES } from '../routes.js';

// Directions on the planet from latitude/longitude in degrees. +Z faces the camera at start.
export function dirFromLatLon(lat, lon) {
  const la = THREE.MathUtils.degToRad(lat);
  const lo = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)).normalize();
}

// Every place on the island is a section of the site. Copy follows the brief (titles exactly as registered).
export const PLACES = [
  {
    id: 'clinic', n: '01', name: 'The clinic', sub: 'About and team',
    lat: 14, lon: 2, ground: 0.16, flat: 0.21, building: 'clinic', heading: 0,
    title: 'A calm clinic on Jumeira Street.',
    body: [
      'Duval Digital Smile Design Polyclinic sits at 252 Jumeira Street, Jumeira First.',
      'Fourteen dentists work here, led by Dr. Duval Aloush, General Dentist, together with a specialist periodontist and a dentist with implantology privileges.',
      'A Dubai Health Authority licensed facility, no. 0002291.',
    ],
  },
  {
    id: 'smile', n: '02', name: 'Smile design studio', sub: 'Smile design',
    lat: 36, lon: -34, ground: 0.2, flat: 0.15, building: 'studio', heading: 0.6,
    title: 'Your smile, designed before it is made.',
    body: [
      'Photos and a conversation first. Then your new smile is designed on screen, to the millimetre.',
      'You preview it before anything is made, and only then does it become real in porcelain.',
    ],
  },
  {
    id: 'treatments', n: '03', name: 'Treatment pavilion', sub: 'Treatments',
    lat: -12, lon: -38, ground: 0.18, flat: 0.16, building: 'pavilion', heading: -0.4,
    title: 'Nine treatments, one careful team.',
    hub: true,
  },
  {
    id: 'abroad', n: '04', name: 'Arrivals pier', sub: 'Visiting from abroad',
    lat: -24, lon: 34, ground: 0.06, flat: 0.14, building: 'pier', heading: 2.2,
    title: 'Worth the journey.',
    body: [
      'Patients travel to Duval from abroad, some as far as Australia.',
      'Message us on WhatsApp before you book flights. We will confirm how many visits your treatment needs and how long to stay.',
    ],
  },
  {
    id: 'contact', n: '05', name: 'The lighthouse', sub: 'Contact',
    lat: 30, lon: 46, ground: 0.34, flat: 0.12, building: 'lighthouse', heading: 0,
    title: 'Find us, or just say hello.',
    contact: true,
  },
  {
    id: 'reviews', n: '06', name: 'Open-air cinema', sub: 'Reviews and videos',
    lat: -34, lon: 5, ground: 0.14, flat: 0.17, building: 'cinema', heading: 0,
    title: 'What patients say about Duval.',
    reviews: true,
  },

  // The clinic's own list of services (sent by the clinic, December 2026). Each has its own house.
  // Descriptions are general, plain-language explanations; the clinic should confirm them before launch.
  ...[
    ['consultation', 'The conversation house', 'Consultation', -2, 16, 0.26],
    ['xray', 'The X-ray lab', 'X-ray', -18, 12, 0.2],
    ['veneers', 'The porcelain atelier', 'Ceramic veneers', 54, -12, 0.24],
    ['rootcanal', 'The root house', 'Root canal treatment', -40, -36, 0.2],
    ['fillings', 'The repair workshop', 'Fillings', 4, -46, 0.26],
    ['cleaning', 'The fountain house', 'Soft and deep cleaning', -26, -26, 0.22],
    ['whitening', 'The white villa', 'Whitening', 42, 0, 0.16],
    ['implants', 'The spiral tower', 'Implants', -28, -48, 0.3],
    ['crowns', 'The crown pavilion', 'Crowns', 26, 20, 0.2],
  ].map(([id, name, sub, lat, lon, ground], i) => ({
    id, name, sub, lat, lon, ground, flat: 0.1, building: id, heading: 0,
    service: true, n: String(i + 1).padStart(2, '0'), parent: 'treatments',
    title: ROUTES[id].title, body: [ROUTES[id].description],
  })),
];

export const MAIN_PLACES = PLACES.filter((p) => !p.service);
export const SERVICES = PLACES.filter((p) => p.service);

// What reviews mention most (themes, not quotes). Source: Google reviews, November 2026.
export const REVIEW_THEMES = [
  'Natural-looking results',
  'Patients fly in from abroad, as far as Australia',
  'Veneers still perfect years later',
  'A warm welcome, down to a smoothie on arrival',
  'Precise, never rushed',
  'Work that patients describe as artistry',
];

for (const p of PLACES) p.dir = dirFromLatLon(p.lat, p.lon);
