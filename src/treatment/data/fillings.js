// Content for /info/fillings/. General wording; TODO(clinic) marks what the clinic must confirm.
import { GENERAL_VOICES } from './shared.js';

export default {
  id: 'fillings',
  title: 'Fillings',
  whatsapp: "Hello Duval Clinic, I'd like to ask about a filling.",
  accent: '#6b5ce7',

  layers: {
    intro: 'Repairs a tooth damaged by decay or a small fracture, and restores its shape so you can bite normally.',
    layout: 'up',
    label: 'The parts of a filling',
    hint: 'Scroll to take it apart',
    parts: [
      { part: 'filling', label: 'The filling', title: 'The filling', text: 'Usually tooth-coloured composite, shaped to your bite.' }, // TODO(clinic): confirm filling materials offered
      { part: 'fillingBond', label: 'The bond', title: 'The bond', text: 'An adhesive that joins the filling to the tooth, set hard with a blue curing light.' },
      { part: 'molarCavity', label: 'Your tooth', title: 'Your tooth', text: 'The decay is removed first, leaving clean, healthy tooth to fill.' },
    ],
  },

  steps: {
    heading: 'How it works',
    story: 'fillings',
    items: [
      { title: 'Finding the decay', text: 'Seen in your mouth, or on an X-ray if it is between teeth.' },
      { title: 'Numbing', text: 'Local anaesthetic if needed, so you feel pressure rather than pain.' },
      { title: 'Removing the decay', text: 'The soft, decayed part is removed and the cavity cleaned.' },
      { title: 'Filling in layers', text: 'Composite is placed in thin layers, each one set with a blue curing light.' },
      { title: 'Shaping and polishing', text: 'The filling is shaped to your bite and polished smooth.' },
    ],
  },

  fit: {
    heading: 'When you may need one',
    good: { title: 'You may need a filling if', items: ['A tooth is sensitive to sweet, hot or cold', 'You can feel a hole or a rough edge', 'Food keeps catching in one spot', 'A small piece of tooth has chipped off'] },
    first: { title: 'Sometimes something else fits better', items: ['Large damage: a crown may protect the tooth better', 'Decay close to the nerve: a root canal may be needed', 'An old filling that is failing may need replacing, not patching'] },
  },

  voices: GENERAL_VOICES,

  care: {
    heading: 'After a filling',
    items: [
      { title: 'Numbness', text: 'Wait until the numbness wears off before eating, so you do not bite your cheek.' },
      { title: 'Sensitivity', text: 'Mild sensitivity for a few days is common.' },
      { title: 'Bite feels high', text: 'If your bite feels uneven, tell us. It is a quick adjustment.' },
      { title: 'The next one', text: 'Fluoride toothpaste, flossing and fewer sugary snacks help prevent new decay.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'Does a filling hurt?', a: 'With local anaesthetic, most people feel pressure and vibration rather than pain.' },
      { q: 'How long does it take?', a: 'Often under an hour for one filling, depending on its size.' },
      { q: 'Can I eat afterwards?', a: 'A composite filling is set before you leave. Wait for the numbness to wear off first.' },
      { q: 'How long do fillings last?', a: 'Many years, depending on the size of the filling, your bite and how you look after it.' },
      { q: 'Can old silver fillings be replaced?', a: 'Sometimes. Ask your dentist whether replacing them makes sense for you.' },
    ],
  },

  cta: { heading: 'Get it checked early', text: 'Small decay means a small filling. Send us a message and we will find a time.' },
};
