// Content for /info/whitening/. General wording; TODO(clinic) marks what the clinic must confirm.
import { GENERAL_VOICES } from './shared.js';

export default {
  id: 'whitening',
  title: 'Teeth whitening',
  whatsapp: "Hello Duval Clinic, I'd like to ask about teeth whitening.",
  accent: '#2bb6d6',

  layers: {
    intro: 'Lightens the natural shade of your teeth, after a check that it suits you.',
    layout: 'side',
    merge: true,   // after the last part, the layers join into one tooth
    label: 'Where tooth colour comes from',
    hint: 'Scroll to see where colour comes from',
    parts: [
      { part: 'dentinFront', label: 'Dentin', title: 'Dentin', text: 'The yellower layer underneath that gives teeth most of their colour. Whitening lightens it.' },
      { part: 'enamelShell', label: 'Enamel', title: 'Enamel', text: 'Slightly see-through, so the dentin shows through it. Whitening gel passes through the enamel.' },
      { part: 'stain', label: 'Surface stains', title: 'Surface stains', text: 'From coffee, tea and smoking. A clean and polish removes much of it.' },
    ],
  },

  steps: {
    heading: 'How it works',
    story: 'whitening',
    items: [
      { title: 'Shade check', text: 'Your current shade is recorded, and your teeth and gums are checked first.' },
      { title: 'Protecting the gums', text: 'A barrier is placed over the gums to keep the gel off them.' },
      { title: 'Applying the gel', text: 'Whitening gel is applied to the front of the teeth.' },
      { title: 'Letting it work', text: 'The gel stays on for a set time, sometimes in more than one round.' },
      { title: 'Your new shade', text: 'The new shade is compared with where you started.' },
    ],
  }, // TODO(clinic): confirm whether whitening is done in the clinic, at home with trays, or both

  fit: {
    heading: 'Will it work for you?',
    good: { title: 'Often works well for', items: ['Yellow tones from age, coffee or tea', 'Healthy teeth, free of decay', 'Anyone after a lighter, natural shade'] },
    first: { title: 'May not work, or needs care', items: ['Crowns, veneers and fillings do not change colour', 'Grey stains from some medicines respond less', 'Sensitive teeth: your dentist will advise', 'Not advised during pregnancy'] },
    note: 'If whitening will not get you the result you want, your dentist will tell you.',
    link: { label: 'About veneers', to: 'veneers' },
  },

  voices: GENERAL_VOICES,

  care: {
    heading: 'Keeping it white',
    items: [
      { title: 'The first 48 hours', text: 'Avoid strongly coloured food and drink such as coffee, tea and red wine.' },
      { title: 'Sensitivity', text: 'Some sensitivity for a day or two is common.' },
      { title: 'It fades slowly', text: 'Touch-ups can help keep the shade.' },
      { title: 'Regular cleans', text: 'A clean and polish removes new surface stains.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'Is whitening safe?', a: 'Done after a dental check and with the right products, whitening is considered safe for healthy teeth.' },
      { q: 'Will it hurt?', a: 'It should not hurt. Some people feel sensitivity for a day or two.' },
      { q: 'How long does it last?', a: 'Often from several months to a few years, depending on what you eat and drink and whether you smoke.' },
      { q: 'Will my veneers or fillings whiten too?', a: 'No. Crowns, veneers and fillings keep their colour, so they may need replacing to match.' },
      { q: 'How white can my teeth go?', a: 'It depends on your teeth. Your dentist will show you a realistic shade before you start.' },
    ],
  },

  cta: { heading: 'Ask about whitening', text: 'Send us a message, and we will check first that it suits your teeth.' },
};
