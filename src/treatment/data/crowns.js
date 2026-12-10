// Content for /info/crowns/. General wording; TODO(clinic) marks what the clinic must confirm.
import { GENERAL_VOICES } from './shared.js';

export default {
  id: 'crowns',
  title: 'Crowns',
  whatsapp: "Hello Duval Clinic, I'd like to ask about a crown.",
  accent: '#d4793a',

  layers: {
    intro: 'A cap that covers a damaged or weakened tooth, and restores its shape and strength.',
    layout: 'up',
    label: 'The parts of a crown',
    hint: 'Scroll to take it apart',
    parts: [
      { part: 'crownCap', label: 'The crown', title: 'The crown', text: 'Covers the whole visible tooth. Usually ceramic, shaped and shaded to match.' }, // TODO(clinic): confirm crown materials offered
      { part: 'cement', label: 'The cement', title: 'The cement', text: 'Holds the crown in place and seals its edges.' },
      { part: 'stump', label: 'Your tooth', title: 'Your tooth', text: 'Shaped down a little, so the crown can fit over it.' },
    ],
  },

  steps: {
    heading: 'How it works',
    story: 'crowns',
    items: [
      { title: 'Check', text: 'A large filling, a crack or a root canal can leave a tooth weak.' },
      { title: 'Preparing the tooth', text: 'Under local anaesthetic, the tooth is shaped so the crown can fit over it.' },
      { title: 'Scan or impression', text: 'Your tooth is scanned or measured. A temporary crown may protect it meanwhile.' },
      { title: 'Making the crown', text: 'The crown is made to fit, in a shade that matches your teeth.' },
      { title: 'Fitting', text: 'The crown is checked, adjusted and cemented in place.' },
    ],
  },

  fit: {
    heading: 'When a crown helps',
    good: { title: 'A crown often helps', items: ['A tooth with a large filling', 'A cracked or broken tooth', 'After root canal treatment, especially back teeth', 'A badly worn tooth'] },
    first: { title: 'Sometimes something else fits better', items: ['A small chip: a filling may be enough', 'Front teeth for looks only: a veneer needs less preparation', 'A tooth that cannot be saved: an implant'] },
  },

  voices: GENERAL_VOICES,

  care: {
    heading: 'Looking after a crown',
    items: [
      { title: 'Brush and floss', text: 'The tooth under the crown can still decay at the edge.' },
      { title: 'Hard bites', text: 'Avoid biting ice, pens and very hard sweets.' },
      { title: 'Grinding', text: 'A night guard protects crowns if you grind.' },
      { title: 'Check-ups', text: 'So the edges and the gum around the crown can be checked.' },
    ],
  },

  faq: {
    heading: 'Questions',
    items: [
      { q: 'Does getting a crown hurt?', a: 'Preparing the tooth is done under local anaesthetic. Some sensitivity for a few days afterwards is common.' },
      { q: 'How many visits does it take?', a: 'Often two: one to prepare the tooth and one to fit the crown. It depends on how the crown is made.' },
      { q: 'How long do crowns last?', a: 'Often ten years or more with good care.' },
      { q: 'Will it look natural?', a: 'Crowns are shaded and shaped to match your other teeth.' },
      { q: 'How much does a crown cost?', a: 'It depends on the tooth and the material. You get a plan with the cost after your consultation.' },
    ],
  },

  cta: { heading: 'Ask about a crown', text: 'Send us a message about the tooth, and we will find a time to check it.' },
};
