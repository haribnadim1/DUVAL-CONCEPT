// Content for the Ceramic veneers page (/info/ceramic-veneers/). Every word on the page lives here.
// General dental facts are written as general ("usually", "often"); nothing here is a claim about the clinic
// that the clinic has not made. Lines marked TODO(clinic) need the clinic's confirmation before launch.

export default {
  id: 'veneers',
  title: 'Ceramic veneers',
  whatsapp: "Hello Duval Clinic, I'd like to ask about ceramic veneers.",
  accent: '#e9a93a',   // glow colour for this page (3D and highlights)

  // The pinned 3D section at the top. One entry per part, in the order they separate (tooth, bond, veneer).
  // `part` picks what lights up in the 3D scene (see src/treatment/layers-scene.js).
  layers: {
    intro: 'Thin ceramic shells, bonded to the front of your teeth to change their shape, shade or length.',
    layout: 'side',
    merge: { hide: 'bond' },   // after the last part, the veneer settles onto the tooth
    label: 'The parts of a veneer',
    parts: [
      {
        part: 'tooth',
        label: 'Your tooth',
        title: 'Your tooth',
        text: 'Stays underneath. A thin layer of enamel is usually reshaped so the veneer does not look bulky. Decay and gum problems are treated first.',
      },
      {
        part: 'bond',
        label: 'The bond',
        title: 'The bond',
        text: 'A tooth-coloured resin cement, hardened with a curing light. It seals the edges and makes veneer and tooth work as one.',
      },
      {
        part: 'veneer',
        label: 'The veneer',
        title: 'The veneer',
        text: 'Dental ceramic, usually 0.3 to 0.7 mm thick. It reflects light much like enamel and resists staining.',
      },
    ],
  },

  // "How it works". The 3D story beside the steps is stories/veneers.js; one step per stage:
  // as-is, design (outline of the new teeth), prep, made (veneers in front), fitted, done.
  // TODO(clinic): confirm the steps.
  steps: {
    heading: 'How it works',
    story: 'veneers',
    items: [
      { title: 'Consultation', text: 'We look at your teeth and gums, talk about what you would like to change, and take photos and X-rays.' },
      { title: 'Design on screen', text: 'The new shape and length are planned digitally first, so you see them before anything is made.' },
      { title: 'Preparing the teeth', text: 'Under local anaesthetic, a thin layer of enamel is reshaped where needed. Then your teeth are scanned or measured.' },
      { title: 'Making the veneers', text: 'Each veneer is made to the approved design, in the shade you chose.' },
      { title: 'Fitting', text: 'Checked for fit and colour, then bonded in place and polished.' },
      { title: 'Review', text: 'A follow-up visit to check your bite, your gums and how you are getting on.' },
    ],
  },

  fit: {
    heading: 'Who veneers suit',
    good: { title: 'Often a good fit', items: ['Chipped or worn edges', 'Small gaps between front teeth', 'Stains that whitening cannot lift', 'Teeth uneven in shape or length'] },
    first: {
      title: 'Worth sorting first',
      items: [
        'Decay or gum disease, treated before any veneer',
        'Heavy grinding, which may need a night guard',
        'Only wanting a lighter shade: whitening may be enough',
        'Very crooked teeth: straightening may suit you better',
      ],
    },
    note: 'If another treatment would suit you better, your dentist will say so.',
    link: { label: 'About whitening', to: 'whitening' },
  },

  // Short themes from the clinic's Google reviews (see the brief). Themes, not quotes.
  voices: {
    heading: 'What patients mention',
    items: ['Natural-looking results', 'Veneers still perfect years later', 'A dentist flew in from abroad for veneers'],
  },

  care: {
    heading: 'Looking after them',
    items: [
      { title: 'Brush and floss', text: 'Twice a day, as with natural teeth. The edges need the same care as your gums.' },
      { title: 'Check-ups', text: 'So the veneers, the bond and your gums can be checked and polished.' },
      { title: 'Hard bites', text: 'No biting ice or pens, and no opening packets with your teeth.' },
      { title: 'Grinding', text: 'If you grind at night, wear the guard your dentist gives you.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'Does it hurt?', a: 'Preparing the teeth is usually done under local anaesthetic, so you should feel pressure rather than pain. Some people notice mild sensitivity for a few days afterwards.' },
      { q: 'How long do veneers last?', a: 'With good care, ceramic veneers often last ten years or more. Grinding, accidents and gum health all make a difference.' },
      { q: 'Can veneers be reversed?', a: 'Usually not, because some enamel is reshaped. That is why the design is agreed with you before any tooth is touched.' },
      { q: 'Can I whiten my teeth afterwards?', a: 'Whitening does not change the colour of ceramic. If you want whiter teeth overall, whiten first and match the veneers to the new shade.' },
      { q: 'How many visits does it take?', a: 'It depends on how many teeth and how much planning is needed. Ask us on WhatsApp and we will give you a plan, including for visits from abroad.' }, // TODO(clinic): typical number of visits and days
      { q: 'How much do veneers cost?', a: 'It depends on how many veneers you need and the material. You get a written plan with the cost after your consultation.' },
    ],
  },

  cta: {
    heading: 'Start with a consultation',
    text: 'Send us a message with what you would like to change, and we will reply with the next step.',
  },
};
