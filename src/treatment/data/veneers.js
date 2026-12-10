// Content for the Ceramic veneers page (/info/ceramic-veneers/). Every word on the page lives here.
// General dental facts are written as general ("usually", "often"); nothing here is a claim about the clinic
// that the clinic has not made. Lines marked TODO(clinic) need the clinic's confirmation before launch.

export default {
  id: 'veneers',

  // The pinned "layers" section at the top of the page.
  intro: {
    eyebrow: 'Treatment 03 of 09',
    title: ['A closer look', 'at a veneer.'],
    lede: 'A ceramic veneer is a thin shell, bonded to the front of a tooth to change its shape, shade or length. Scroll through the three layers that make it work.',
  },

  // One entry per layer, front to back. `look` picks the 3D material (see src/treatment/layers-scene.js).
  layers: [
    {
      look: 'porcelain',
      label: ['01 The veneer', '(ceramic shell)'],
      tab: { title: 'The veneer', text: 'Sets the new shape and shade.' },
      card: {
        kicker: 'What you see',
        heading: 'Sets the shape, shade and length of the tooth.',
        chipLabel: 'Made of',
        chip: 'Dental ceramic',
        text: 'Ceramic reflects light much like natural enamel and resists staining. A veneer is usually only about 0.3 to 0.7 mm thick, close to the thickness of a fingernail.',
        link: { label: 'Designed on screen first', sub: 'Smile design', to: 'smile' },
      },
    },
    {
      look: 'bond',
      label: ['02 The bond', '(resin cement)'],
      tab: { title: 'The bond', text: 'Holds the veneer and seals the edges.' },
      card: {
        kicker: 'What holds it',
        heading: 'Joins the veneer to the tooth and seals its edges.',
        chipLabel: 'Made of',
        chip: 'Resin cement, set with light',
        text: 'A thin layer of tooth-coloured cement fills the space between veneer and tooth. It is hardened with a curing light, so the veneer and tooth work as one.',
        link: { label: 'Placed at the fitting visit', sub: 'How it works', href: '#how' },
      },
    },
    {
      look: 'enamel',
      label: ['03 Your tooth', '(natural enamel)'],
      tab: { title: 'Your tooth', text: 'The healthy base everything rests on.' },
      card: {
        kicker: 'What it rests on',
        heading: 'Your own tooth stays underneath, and it has to be healthy.',
        chipLabel: 'Prepared by',
        chip: 'Light reshaping of enamel',
        text: 'Usually a thin layer of enamel is reshaped so the veneer does not look bulky. How much depends on your teeth and the result you want; your dentist will tell you before anything is done.',
        link: { label: 'Checked before planning', sub: 'Consultation and X-ray', to: 'xray' },
      },
    },
  ],

  // "How it works", in order. TODO(clinic): confirm the steps, and whether a trial smile is offered.
  steps: [
    { title: 'Consultation', text: 'We look at your teeth and gums, talk about what you would like to change, and take photos and X-rays.' },
    { title: 'Design on screen', text: 'Your new smile is planned digitally first, so you can see the shape and length before anything is made.' },
    { title: 'Preparing the teeth', text: 'Under local anaesthetic, a thin layer of enamel is reshaped where needed and your teeth are scanned or measured.' },
    { title: 'Making the veneers', text: 'Each veneer is made to the approved design and matched to the shade you chose.' },
    { title: 'Fitting', text: 'The veneers are checked for fit and colour, then bonded in place and polished.' },
    { title: 'Review', text: 'A follow-up visit to check your bite, your gums and how you are getting on.' },
  ],

  fit: {
    good: {
      title: 'Often a good fit for',
      items: ['Chipped or worn edges', 'Small gaps between front teeth', 'Stains that whitening cannot lift', 'Teeth that are uneven in shape or length'],
    },
    first: {
      title: 'Worth sorting first',
      items: [
        'Decay or gum disease: these are treated before any veneer',
        'Heavy grinding: a night guard may be needed to protect the veneers',
        'Only want a lighter shade: whitening may be enough',
        'Very crooked teeth: straightening may suit you better',
      ],
    },
  },

  care: [
    { title: 'Brush and floss', text: 'Twice a day, as with natural teeth. The edges of a veneer need the same care as your gums.' },
    { title: 'Regular check-ups', text: 'So the veneers, the bond and your gums can be checked and polished.' },
    { title: 'Mind hard bites', text: 'Avoid biting ice, pens or opening packets with your teeth.' },
    { title: 'Grinding at night', text: 'If you grind, wear the night guard your dentist gives you.' },
  ],

  faq: [
    { q: 'Does it hurt?', a: 'Preparing the teeth is usually done under local anaesthetic, so you should feel pressure rather than pain. Some people notice mild sensitivity for a few days afterwards.' },
    { q: 'How long do veneers last?', a: 'With good care, ceramic veneers often last ten years or more. Grinding, accidents and gum health all make a difference.' },
    { q: 'Can veneers be reversed?', a: 'Usually not, because some enamel is reshaped. That is why the design is agreed with you before any tooth is touched.' },
    { q: 'Can I whiten my teeth afterwards?', a: 'Whitening does not change the colour of ceramic. If you want whiter teeth overall, it is best to whiten first and match the veneers to the new shade.' },
    { q: 'How many visits does it take?', a: 'It depends on how many teeth and how much planning is needed. Ask us on WhatsApp and we will give you a plan, including for visits from abroad.' }, // TODO(clinic): typical number of visits and days
    { q: 'How much do veneers cost?', a: 'The price depends on how many veneers you need and the material. You get a written plan with the cost after your consultation.' },
  ],

  // Short themes from the clinic's Google reviews (see the brief). Themes, not quotes.
  voices: ['Natural-looking results', 'Veneers still perfect years later', 'A dentist flew in from abroad for veneers'],

  cta: {
    title: 'See your new smile before anything is made.',
    text: 'Send us a message with what you would like to change. We will reply with the next step.',
  },
};
