// Every clinic fact in one place. Facts checked November 2026 (see duval-project-brief.md).
export const CLINIC = {
  name: 'Duval Digital Smile Design Polyclinic LLC',
  short: 'Duval Clinic',
  address: '252 Jumeira Street, Jumeira First, Dubai',
  phoneDisplay: '04 222 0222',
  phoneIntl: '+97142220222',
  // PLACEHOLDER: the landline. Replace with the clinic's WhatsApp Business number.
  whatsapp: '97142220222',
  email: 'duval@doctorduval.com',
  hours: 'Sunday to Friday, 10 am to 6 pm. Saturday closed.',
  dha: '0002291',
  // Google rating as checked November 2026. Recheck before launch.
  rating: 4.6,
  reviewCount: 209,
  reviewsUrl: 'https://www.google.com/maps/search/?api=1&query=Duval+Digital+Smile+Design+Polyclinic+252+Jumeira+Street',
  // PLACEHOLDER: the clinic's Instagram handle is not known yet. Leave null until confirmed.
  instagram: null,
};

// Where the clinic is, from its own Google Maps listing (share link sent by the client, December 2026).
// Directories call the area "Jumeira First"; OpenStreetMap puts this spot in Jumeira 2. Ask the clinic which is right.
export const VISIT = {
  lat: 25.2096185,
  lng: 55.2459646,
  google: 'https://maps.app.goo.gl/aaUXVXpvFefXH4na7',
  apple: 'https://maps.apple.com/?ll=25.2096185,55.2459646&q=Duval%20Clinic',
  waze: 'https://waze.com/ul?ll=25.2096185,55.2459646&navigate=yes',
  // Same as CLINIC.hours, for the "Open now" line. Days: 0 = Sunday ... 6 = Saturday. Dubai time.
  hours: { days: [0, 1, 2, 3, 4, 5], from: 10, to: 18 },
};

export const waLink = (text = "Hello Duval Clinic, I'd like to book a consultation.") =>
  `https://wa.me/${CLINIC.whatsapp}?text=${encodeURIComponent(text)}`;

export const telLink = () => `tel:${CLINIC.phoneIntl}`;
