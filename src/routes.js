// Every place on the island has its own address. Kept free of three.js so vite.config.js can read it
// at build time and write one HTML file per address (own <title> and description).

export const SITE = 'Duval Clinic, Jumeira Dubai';

/** id -> { path, title, description } */
export const ROUTES = {
  clinic: { path: 'about', title: 'About the clinic and team', description: 'Duval Digital Smile Design Polyclinic at 252 Jumeira Street, Jumeira First, Dubai. Led by Dr. Duval Aloush, General Dentist.' },
  smile: { path: 'smile-design', title: 'Digital smile design', description: 'Your new smile is designed on screen and previewed before anything is made.' },
  treatments: { path: 'treatments', title: 'Treatments', description: 'Consultation, X-ray, ceramic veneers, root canal treatment, fillings, cleaning, whitening, implants and crowns.' },
  abroad: { path: 'visiting-from-abroad', title: 'Visiting from abroad', description: 'Patients travel to Duval from abroad. Message us on WhatsApp before you book flights.' },
  contact: { path: 'contact', title: 'Contact', description: '252 Jumeira Street, Jumeira First, Dubai. Call 04 222 0222.' },
  reviews: { path: 'reviews', title: 'Reviews and videos', description: 'What patients say about Duval on Google.' },

  consultation: { path: 'consultation', title: 'Consultation', description: 'An examination and a conversation about what you would like, before any treatment is planned.' },
  xray: { path: 'x-ray', title: 'Dental X-ray', description: 'Dental X-rays show roots, bone and the spaces between teeth, so treatment can be planned accurately.' },
  veneers: { path: 'ceramic-veneers', title: 'Ceramic veneers', description: 'Thin porcelain shells bonded to the front of the teeth to change their shape, shade or length.' },
  rootcanal: { path: 'root-canal-treatment', title: 'Root canal treatment', description: 'Treats infection or inflammation inside a tooth so the natural tooth can be kept.' },
  fillings: { path: 'fillings', title: 'Fillings', description: 'Repairs a tooth damaged by decay or a small fracture and restores its shape.' },
  cleaning: { path: 'cleaning', title: 'Soft and deep cleaning', description: 'A professional clean removes plaque and tartar. A deep clean reaches below the gum line.' },
  whitening: { path: 'whitening', title: 'Teeth whitening', description: 'Lightens the natural shade of your teeth, after a check that it suits you.' },
  implants: { path: 'implants', title: 'Dental implants', description: 'Replaces a missing tooth with an implant that supports a new tooth.' },
  crowns: { path: 'crowns', title: 'Crowns', description: 'A cap that covers a damaged or weakened tooth and restores its shape and strength.' },
};

const BY_PATH = Object.fromEntries(Object.entries(ROUTES).map(([id, r]) => [r.path, id]));

/** Place id for a URL path ("/ceramic-veneers/" -> "veneers"), or null for home and unknown paths. */
export function idFromPath(pathname = location.pathname) {
  const seg = pathname.replace(/^\/+|\/+$/g, '').split('/').pop();
  return BY_PATH[seg] ?? null;
}

export const pathFor = (id) => (id && ROUTES[id] ? `/${ROUTES[id].path}/` : '/');
export const titleFor = (id) => (id && ROUTES[id] ? `${ROUTES[id].title} | ${SITE}` : `Dr. Duval | Digital Smile Design, Jumeira Dubai`);

// Full pages ("View more"): /info/ceramic-veneers/ and so on. Same slugs as the island, under /info/.
export const PAGE_PREFIX = 'info';
export const pagePathFor = (id) => (id && ROUTES[id] ? `/${PAGE_PREFIX}/${ROUTES[id].path}/` : '/');
