// Content for /info/x-ray/. General wording; TODO(clinic) marks what the clinic must confirm.
import { GENERAL_VOICES } from './shared.js';

export default {
  id: 'xray',
  title: 'Dental X-ray',
  whatsapp: "Hello Duval Clinic, I'd like to ask about a dental X-ray.",
  accent: '#3d8fd6',

  layers: {
    intro: 'X-rays show what the mirror cannot: roots, bone and the spaces between teeth. They help plan treatment accurately.',
    layout: 'up',
    label: 'What an X-ray shows',
    hint: 'Scroll to look below the gum',
    parts: [
      { part: 'molarCrown', label: 'The crown', title: 'What you see', text: 'The part above the gum. Decay between teeth is often hard to see here.' },
      { part: 'roots', label: 'The roots', title: 'The roots', text: 'Hidden under the gum. An X-ray shows their shape and length, and infection at the tip.' },
      { part: 'bone', label: 'The bone', title: 'The bone', text: 'Holds the roots. Its level matters for gum health and for implants.' },
    ],
  },

  steps: {
    heading: 'How it works',
    story: 'xray',
    items: [
      { title: 'Positioning', text: 'A small sensor is placed in your mouth, next to the teeth we need to see.' }, // TODO(clinic): which X-ray types are offered (small films, panoramic, 3D scan)
      { title: 'Taking the image', text: 'It takes a moment. You keep still for a few seconds.' },
      { title: 'The image', text: 'Roots, bone and the spaces between teeth become visible.' },
      { title: 'Reading it together', text: 'We show you the image and explain what it means for your treatment.' },
    ],
  },

  fit: {
    heading: 'What X-rays help find',
    good: { title: 'Often used to find', items: ['Decay between teeth', 'Infection at the tip of a root', 'Bone loss around teeth', 'The position of wisdom teeth'] },
    first: { title: 'Tell us first if', items: ['You are or might be pregnant', 'You had dental X-rays recently elsewhere: bring them', 'You have a health condition we should know about'] },
  },

  voices: GENERAL_VOICES,

  care: {
    heading: 'Good to know',
    items: [
      { title: 'Low dose', text: 'Dental X-rays use a low dose of radiation.' },
      { title: 'When they help', text: 'X-rays are taken when they add information your dentist needs.' },
      { title: 'Bring old ones', text: 'Recent X-rays from another clinic can sometimes save taking new ones.' },
      { title: 'Ask anything', text: 'We are happy to explain what each image shows.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'Are dental X-rays safe?', a: 'Dental X-rays use a low dose of radiation. Your dentist takes them when they help, and will ask first if you might be pregnant.' },
      { q: 'Does it hurt?', a: 'No. Some people find the sensor a little awkward to hold for a moment.' },
      { q: 'How often do I need them?', a: 'It depends on your teeth and your risk of decay. Your dentist will advise.' },
      { q: 'Can I get a copy?', a: 'Ask us and we will tell you how.' },
    ],
  },

  cta: { heading: 'Ask about an X-ray', text: 'Send us a message, and bring any recent X-rays you have.' },
};
