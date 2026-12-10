// Content for /info/root-canal-treatment/. General wording; TODO(clinic) marks what the clinic must confirm.
import { GENERAL_VOICES } from './shared.js';

export default {
  id: 'rootcanal',
  title: 'Root canal treatment',
  whatsapp: "Hello Duval Clinic, I'd like to ask about root canal treatment.",
  accent: '#e0574a',

  layers: {
    intro: 'Treats infection or inflammation inside a tooth, so you can keep your own tooth instead of losing it.',
    layout: 'side',
    merge: { slim: true, hide: 'pulp' },   // after the last part, keep scrolling and the layers join into one tooth
    label: 'The layers of a tooth',
    hint: 'Scroll to look inside the tooth',
    parts: [
      { part: 'molarCrown', label: 'Enamel', title: 'Enamel', text: 'The hard outer layer, the part you see and bite with.' },
      { part: 'dentin', label: 'Dentin', title: 'Dentin', text: 'The layer under the enamel. It makes up most of the tooth, roots included.' },
      { part: 'pulp', label: 'The pulp', title: 'The pulp', text: 'Nerves and blood vessels in the middle. When it is infected or inflamed, a root canal treatment removes it.' },
    ],
  },

  steps: {
    heading: 'How it works',
    story: 'rootcanal',
    items: [
      { title: 'Diagnosis', text: 'Pain, swelling or an X-ray can show that the pulp is infected or inflamed.' },
      { title: 'Numbing', text: 'Local anaesthetic, so the treatment should feel much like having a filling.' },
      { title: 'Cleaning the canals', text: 'A small opening is made in the top of the tooth. The pulp is removed and the canals are cleaned and shaped.' },
      { title: 'Filling the canals', text: 'The clean canals are filled and sealed, so bacteria cannot get back in.' },
      { title: 'Restoring the tooth', text: 'The tooth is closed with a filling, and often a crown to protect it.' },
    ],
  },

  fit: {
    heading: 'Signs to get checked',
    good: { title: 'See a dentist if you have', items: ['Pain that lingers after hot or cold', 'Pain when you bite', 'Swelling, or a small bump on the gum near a tooth', 'A tooth that has turned darker'] },
    first: { title: 'Good to know', items: ['Not every painful tooth needs a root canal', 'More than one visit may be needed', 'Sometimes a tooth cannot be saved, and other options are discussed'] },
  },

  voices: GENERAL_VOICES,

  care: {
    heading: 'After treatment',
    items: [
      { title: 'Some tenderness', text: 'A tender tooth for a few days is common. Your dentist will advise on pain relief.' },
      { title: 'Chew carefully', text: 'Avoid hard food on that side until the tooth is fully restored.' },
      { title: 'Finish the job', text: 'If a crown is recommended, have it done: a treated tooth can be more brittle.' },
      { title: 'Call us', text: 'If swelling or pain gets worse instead of better, contact us.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'Does a root canal hurt?', a: 'It is done under local anaesthetic, so most people say it feels like a long filling. The pain from the infection usually eases afterwards.' },
      { q: 'How many visits does it take?', a: 'Sometimes one, sometimes more, depending on the tooth and the infection.' },
      { q: 'How long will the tooth last?', a: 'With a good filling or crown on top, a treated tooth can last many years.' },
      { q: 'What is the alternative?', a: 'Usually removing the tooth, then replacing it with an implant or bridge, or leaving a gap. Your dentist will explain the options.' },
    ],
  },

  cta: { heading: 'Tooth pain? Talk to us', text: 'Send us a message describing the pain, and we will find you a time.' },
};
