// Content for /info/cleaning/. General wording; TODO(clinic) marks what the clinic must confirm.
import { GENERAL_VOICES } from './shared.js';

export default {
  id: 'cleaning',
  title: 'Soft and deep cleaning',
  whatsapp: "Hello Duval Clinic, I'd like to book a cleaning.",
  accent: '#2fb38a',

  layers: {
    intro: 'A professional clean removes plaque and tartar. A deep clean reaches below the gum line.',
    layout: 'side',
    merge: true,   // after the last part, tartar and plaque settle back onto the tooth
    label: 'What a clean removes',
    hint: 'Scroll to clean it off',
    parts: [
      { part: 'tooth', label: 'Your tooth', title: 'Your tooth and gum', text: 'Once the deposits are gone, gums can settle and bleed less.' },
      { part: 'tartar', label: 'Tartar', title: 'Tartar', text: 'Plaque that has hardened, often along the gum line. It cannot be brushed off, so it is removed at the clinic.' },
      { part: 'plaque', label: 'Plaque', title: 'Plaque', text: 'A soft, sticky film of bacteria. Brushing and cleaning between teeth remove it every day.' },
    ],
  },

  steps: {
    heading: 'How it works',
    story: 'cleaning',
    items: [
      { title: 'Checking your gums', text: 'We look for bleeding, swelling and pockets between tooth and gum.' },
      { title: 'Removing tartar', text: 'Tartar and plaque are removed from the teeth, above the gum line.' },
      { title: 'Deep cleaning, if needed', text: 'Under local anaesthetic, deposits below the gum line are cleaned off the roots.' },
      { title: 'Polishing', text: 'Teeth are polished to lift surface stains and leave them smooth.' },
      { title: 'Advice for home', text: 'How to brush and clean between your teeth, for your mouth.' },
    ],
  },

  fit: {
    heading: 'Soft or deep',
    good: { title: 'A clean helps if', items: ['Your gums bleed when you brush', 'Bad breath does not go away', 'You can see hard yellow or brown deposits', 'It has been a while since your last clean'] },
    first: { title: 'A deep clean may be needed if', items: ['The pockets around your teeth are deep', 'Your gums have pulled back', 'Teeth feel loose'] },
    note: 'For gum problems, the clinic has a specialist periodontist on the team.',
  },

  voices: GENERAL_VOICES,

  care: {
    heading: 'Between cleans',
    items: [
      { title: 'Brush twice a day', text: 'Two minutes, with fluoride toothpaste, angled towards the gum line.' },
      { title: 'Between teeth', text: 'Floss or small brushes once a day reach where a toothbrush cannot.' },
      { title: 'Regular cleans', text: 'Many people need a clean about every six months. Your dentist will say what suits you.' },
      { title: 'After a deep clean', text: 'Some sensitivity for a few days is common and settles.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'Does cleaning hurt?', a: 'A soft clean is usually comfortable. A deep clean is done under local anaesthetic.' },
      { q: 'What is the difference between soft and deep cleaning?', a: 'A soft clean removes deposits above the gum line. A deep clean also cleans the roots below the gum line, for gum disease.' },
      { q: 'Will it damage my enamel?', a: 'No. A professional clean removes deposits, not healthy enamel.' },
      { q: 'How often should I come?', a: 'Often every six months, sometimes more for gum problems. Your dentist will advise.' },
    ],
  },

  cta: { heading: 'Book a clean', text: 'Send us a message and we will find a time that suits you.' },
};
