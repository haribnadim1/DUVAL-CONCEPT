// Content for /info/implants/. General wording; TODO(clinic) marks what the clinic must confirm.
import { GENERAL_VOICES } from './shared.js';

export default {
  id: 'implants',
  title: 'Dental implants',
  whatsapp: "Hello Duval Clinic, I'd like to ask about dental implants.",
  accent: '#4f86b8',

  layers: {
    intro: 'Replaces a missing tooth with an implant in the jaw that supports a new tooth.',
    layout: 'up',
    label: 'The parts of an implant',
    hint: 'Scroll to take it apart',
    parts: [
      { part: 'crownCap', label: 'The crown', title: 'The crown', text: 'The new tooth you see, made to match your other teeth.' },
      { part: 'abutment', label: 'The abutment', title: 'The abutment', text: 'A connector that joins the crown to the implant.' },
      { part: 'implant', label: 'The implant', title: 'The implant', text: 'A small post, usually titanium, placed in the jaw bone, where it works like a root.' },
    ],
  },

  steps: {
    heading: 'How it works',
    story: 'implants',
    items: [
      { title: 'Planning', text: 'X-rays or a scan show the bone, so the implant can go in the right place.' },
      { title: 'Placing the implant', text: 'Under local anaesthetic, the implant is placed in the bone.' },
      { title: 'Healing', text: 'Over the following months the bone grows tightly around the implant.' },
      { title: 'The abutment', text: 'A connector is fixed to the implant.' },
      { title: 'The new tooth', text: 'A crown made to match your teeth is fixed on top.' },
    ],
  },

  fit: {
    heading: 'Is it right for you?',
    good: { title: 'Often suitable if', items: ['One or more teeth are missing', 'There is enough healthy bone, or it can be built up', 'Your gums are healthy'] },
    first: { title: 'Worth discussing first', items: ['Smoking slows healing', 'Diabetes needs to be well controlled', 'Bone loss may need grafting first', 'Gum disease is treated before any implant'] },
    note: 'A dentist with implantology privileges is part of the clinic team.',
  },

  voices: GENERAL_VOICES,

  care: {
    heading: 'Looking after an implant',
    items: [
      { title: 'Clean it like a tooth', text: 'Brush twice a day and clean between teeth, around the implant too.' },
      { title: 'Check-ups', text: 'So the gum and bone around the implant can be checked.' },
      { title: 'Smoking', text: 'Stopping, or cutting down, helps the implant heal and last.' },
      { title: 'Grinding', text: 'If you grind at night, a guard protects the new tooth.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'Does it hurt?', a: 'The implant is placed under local anaesthetic. Some soreness for a few days afterwards is common.' },
      { q: 'How long does the whole process take?', a: 'Usually a few months, mostly while the bone heals around the implant. Your plan will give you the timeline.' },
      { q: 'How long do implants last?', a: 'With good care and regular check-ups, implants often last many years.' },
      { q: 'Am I too old for an implant?', a: 'Age alone is rarely the issue. Your general health and your bone matter more.' },
      { q: 'How much does an implant cost?', a: 'It depends on how many teeth, the bone and the crown. You get a plan with the cost after your consultation.' },
    ],
  },

  cta: { heading: 'Missing a tooth?', text: 'Send us a message and we will plan a consultation and the scans you need.' },
};
