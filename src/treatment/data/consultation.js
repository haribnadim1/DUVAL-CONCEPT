// Content for /info/consultation/. General wording; TODO(clinic) marks what the clinic must confirm.
import { GENERAL_VOICES } from './shared.js';

export default {
  id: 'consultation',
  title: 'Consultation',
  whatsapp: "Hello Duval Clinic, I'd like to book a consultation.",
  accent: '#2f9e96',

  layers: {
    intro: 'A first visit to look at your teeth, gums and bite, and to talk about what you would like. Nothing is done without a plan you agree to.',
    layout: 'up',
    label: 'What we check',
    hint: 'Scroll to see what we check',
    parts: [
      { part: 'molarCrown', label: 'Your teeth', title: 'Your teeth', text: 'Checked one by one for decay, wear, cracks and old fillings that need attention.' },
      { part: 'gum', label: 'Your gums', title: 'Your gums', text: 'Checked for bleeding, swelling and pockets. Healthy gums come before any cosmetic work.' },
      { part: 'bone', label: 'The bone', title: 'The bone underneath', text: 'Not visible in the mirror. If needed, an X-ray shows the roots and the bone that holds them.' },
    ],
  },

  steps: {
    heading: 'How the visit goes',
    story: 'consultation',
    items: [
      { title: 'Talk', text: 'You tell us what bothers you and what you would like to change.' },
      { title: 'Examination', text: 'Your teeth, gums and bite are checked, tooth by tooth.' },
      { title: 'Photos and X-rays', text: 'Taken if they are needed, so nothing hidden is missed.' },
      { title: 'Your options', text: 'We explain what we found and the options, including doing nothing for now. You leave with a plan and decide when, or if, to go ahead.' }, // TODO(clinic): confirm whether the plan and cost are given in writing
    ],
  },

  fit: {
    heading: 'When to book',
    good: { title: 'Book a consultation if', items: ['You have pain or sensitivity', 'Your gums bleed when you brush', 'You want to change how your smile looks', 'You have not had a check-up for a while'] },
    first: { title: 'Useful to bring', items: ['Any recent X-rays', 'A list of medicines you take', 'Questions you want answered', 'Photos of smiles you like, if you are thinking about cosmetic work'] },
  },

  voices: GENERAL_VOICES,

  care: {
    heading: 'Good to know',
    items: [
      { title: 'No pressure', text: 'A consultation is for information. You decide what happens next.' },
      { title: 'Insurance', text: 'The clinic works with 17 insurance plans, including Daman and Thiqa. Check your plan with us.' },
      { title: 'From abroad', text: 'Message us before you book flights, so we can plan your visits.' },
      { title: 'Write it down', text: 'Note your questions before you come, so nothing is forgotten.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'How long does a consultation take?', a: 'It depends on what you need. Ask us when you book and we will tell you what to expect.' },
      { q: 'Will I have treatment on the same day?', a: 'Sometimes, if it is simple and you want to. Often the first visit is for checking and planning.' },
      { q: 'Do I need X-rays?', a: 'Only if they help answer a question, such as decay between teeth or the health of a root. If you have recent X-rays, bring them.' },
      { q: 'Is it covered by insurance?', a: 'The clinic works with 17 insurance plans, including Daman and Thiqa. Send us your plan on WhatsApp and we will check.' },
      { q: 'Can I come from abroad?', a: 'Yes. Message us before you book flights, so we can plan the visits you need.' },
    ],
  },

  cta: { heading: 'Book a consultation', text: 'Tell us on WhatsApp what you would like to talk about, and we will find a time.' },
};
