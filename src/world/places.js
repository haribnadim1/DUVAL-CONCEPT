import * as THREE from 'three';
import { CONTENT, MAIN_IDS, SERVICE_IDS, REVIEW_THEMES } from '../content.js';

// Directions on the planet from latitude/longitude in degrees. +Z faces the camera at start.
export function dirFromLatLon(lat, lon) {
  const la = THREE.MathUtils.degToRad(lat);
  const lo = THREE.MathUtils.degToRad(lon);
  return new THREE.Vector3(Math.cos(la) * Math.sin(lo), Math.sin(la), Math.cos(la) * Math.cos(lo)).normalize();
}

// Where each place sits on the island and which building stands there. The words live in ../content.js.
// lat/lon: position in degrees. ground: plateau height. flat: plateau radius. heading: building rotation.
const LAYOUT = {
  clinic: { lat: 14, lon: 2, ground: 0.16, flat: 0.21, building: 'clinic', heading: 0 },
  smile: { lat: 36, lon: -34, ground: 0.2, flat: 0.15, building: 'studio', heading: 0.6 },
  treatments: { lat: -12, lon: -38, ground: 0.18, flat: 0.16, building: 'pavilion', heading: -0.4 },
  abroad: { lat: -24, lon: 34, ground: 0.06, flat: 0.14, building: 'pier', heading: 2.2 },
  contact: { lat: 30, lon: 46, ground: 0.34, flat: 0.12, building: 'lighthouse', heading: 0 },
  reviews: { lat: -34, lon: 5, ground: 0.14, flat: 0.17, building: 'cinema', heading: 0 },
  // Treatment houses: building id = place id (see houses.js).
  consultation: { lat: -2, lon: 16, ground: 0.26 },
  xray: { lat: -18, lon: 12, ground: 0.2 },
  veneers: { lat: 54, lon: -12, ground: 0.24 },
  rootcanal: { lat: -40, lon: -36, ground: 0.2 },
  fillings: { lat: 4, lon: -46, ground: 0.26 },
  cleaning: { lat: -26, lon: -26, ground: 0.22 },
  whitening: { lat: 42, lon: 0, ground: 0.16 },
  implants: { lat: -28, lon: -48, ground: 0.3 },
  crowns: { lat: 26, lon: 20, ground: 0.2 },
};

function place(id) {
  const c = CONTENT[id];
  return {
    id, ...c, flat: 0.1, building: id, heading: 0, ...LAYOUT[id],
    hub: c.kind === 'hub', contact: c.kind === 'contact', reviews: c.kind === 'reviews', service: c.kind === 'service',
  };
}

export const PLACES = [...MAIN_IDS, ...SERVICE_IDS].map(place);
export const MAIN_PLACES = PLACES.filter((p) => !p.service);
export const SERVICES = PLACES.filter((p) => p.service);
export { REVIEW_THEMES };

for (const p of PLACES) p.dir = dirFromLatLon(p.lat, p.lon);
