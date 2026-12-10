// About the clinic and team (/info/about/). Pure HTML strings; behaviour in about.js, styles in about.css.
// Every fact here is from src/config.js or the clinic's own listings (see PROJECT-MAP.md, "Honest content only").
// Review themes are what Google reviews mention most, written as such. Team titles exactly as on the DHA register.
// TODO(clinic): team portraits, languages spoken, the year the clinic opened.
import { CLINIC, waLink, telLink } from '../config.js';
import { pagePathFor } from '../routes.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3 H13 V10 M13 3 L4 12" /></svg>';
const img = (name, alt, cls = '') => `<img class="${cls}" src="/about/${name}.webp" alt="${esc(alt)}" loading="lazy" decoding="async" width="1800" height="1200" />`;

// The manifesto lights up word by word as it scrolls past. Words in *stars* are picked out in bronze.
const MANIFESTO = 'Patients most often describe their results as *natural-looking* and the care as *precise, never rushed.* Some fly in from as far as *Australia* for it. That is the standard every visit here is held to.';
function words(text) {
  let hot = false;
  return text.split(' ').map((w) => {
    if (w.startsWith('*')) hot = true;
    const html = `<span class="ab-w${hot ? ' ab-w--hot' : ''}">${esc(w.replace(/\*/g, ''))}</span>`;
    if (/\*[.,;]?$/.test(w)) hot = false;
    return html;
  }).join(' ');
}

const WAYS = [
  { n: '01', title: 'Designed on screen first', text: 'A new smile is planned digitally and shown to you before anything is made. Nothing is fixed in porcelain until you have seen it.', pic: ['screen', 'Treatment room with a large screen for showing smile designs'], link: ['How smile design works', 'smile'] },
  { n: '02', title: 'Seen up close', text: 'The treatment rooms are fitted with Zeiss dental microscopes.', pic: ['microscope', 'A Zeiss dental microscope in a Duval treatment room'] },
  { n: '03', title: 'A welcome, not a waiting room', text: 'Reviews often mention the welcome, down to a drink on arrival.', pic: ['coffee', 'Coffee and biscuits on a tray in the Duval lounge'] },
];

const ROOMS = [
  ['reception', 'Reception, with its marble desk'],
  ['lounge', 'The lounge'],
  ['stairs', 'The staircase'],
  ['room', 'A treatment room with two microscopes'],
  ['consult', 'A consultation room'],
];

const TEAM = [
  ['1', 'specialist periodontist'],
  ['1', 'dentist with implantology privileges'],
  ['12', 'general dentists'],
];

export function aboutMain() {
  return `
<article class="ab" data-about>
  <section class="ab-hero">
    <h1 class="ab-hero__title" aria-label="Precise work, never rushed">
      <span class="ab-line"><span>Precise work,</span></span>
      <span class="ab-line"><span><em>never</em> rushed</span></span>
    </h1>
    <div class="ab-hero__row">
      <p class="ab-hero__lede">${esc(CLINIC.name.replace(' LLC', ''))} is a dental clinic in a white villa at 252 Jumeira Street, led by Dr. Duval Aloush, General Dentist.</p>
      <dl class="ab-facts">
        <div><dt>Dentists</dt><dd>14</dd></div>
        <div><dt>Google rating</dt><dd>${CLINIC.rating}<small>from ${CLINIC.reviewCount} reviews</small></dd></div>
        <div><dt>DHA licence</dt><dd>${esc(CLINIC.dha)}</dd></div>
      </dl>
    </div>
    <figure class="ab-hero__pic" data-ab-hero>
      <div class="ab-hero__frame">${img('facade', 'The Duval villa on Jumeira Street, white with gold duval letters', 'ab-hero__img')}</div>
      <figcaption>252 Jumeira Street, Jumeira First</figcaption>
    </figure>
  </section>

  <section class="ab-manifesto" data-ab-manifesto aria-label="What patients say">
    <p class="ab-manifesto__text">${words(MANIFESTO)}</p>
    <p class="ab-manifesto__src">From what Google reviews mention most. <a class="ab-link" href="${pagePathFor('reviews')}">Watch patient videos</a></p>
  </section>

  <section class="ab-ways">
    <h2 class="ab-h">How a visit <em>feels</em></h2>
    <ol class="ab-ways__list">
      ${WAYS.map((w, i) => `<li class="ab-way ab-way--${i + 1}">
        <div class="ab-way__pic">${img(w.pic[0], w.pic[1])}</div>
        <div class="ab-way__text">
          <span class="ab-way__n" aria-hidden="true">${w.n}</span>
          <h3>${esc(w.title)}</h3>
          <p>${esc(w.text)}</p>
          ${w.link ? `<a class="ab-link" href="${pagePathFor(w.link[1])}">${esc(w.link[0])}</a>` : ''}
        </div>
      </li>`).join('')}
    </ol>
  </section>

  <section class="ab-inside" data-ab-inside>
    <div class="ab-inside__stage">
      <h2 class="ab-h ab-inside__h">Inside the <em>villa</em></h2>
      <ul class="ab-inside__row">
        ${ROOMS.map(([n, alt], i) => `<li class="ab-room ab-room--${i + 1}"><figure>${img(n, alt)}<figcaption>${esc(alt)}</figcaption></figure></li>`).join('')}
      </ul>
    </div>
  </section>

  <section class="ab-team">
    <h2 class="ab-h">The <em>team</em></h2>
    <div class="ab-team__grid">
      <div class="ab-lead">
        <p class="ab-lead__name">Dr. Duval Aloush</p>
        <p class="ab-lead__title">General Dentist, leads the clinic</p>
        <p class="ab-lead__note">In reviews, patients often describe his work as artistry.</p>
      </div>
      <div class="ab-crew">
        <ul>
          ${TEAM.map(([n, t]) => `<li><b>${n}</b><span>${esc(t)}</span></li>`).join('')}
        </ul>
        <p class="ab-crew__total"><b>14</b><span>dentists in total</span></p>
        <p class="ab-crew__note">Titles as registered with the Dubai Health Authority. Team portraits are coming soon.</p>
      </div>
    </div>
  </section>

  <section class="ab-cta">
    <div class="ab-cta__in">
      <h2 class="ab-cta__h">Come and see us on <em>Jumeira Street</em></h2>
      <div class="ab-cta__go">
        <a class="ab-btn ab-btn--gold" href="${waLink()}" target="_blank" rel="noopener">Book on WhatsApp ${arrow}</a>
        <a class="ab-btn ab-btn--line" href="${telLink()}">Call ${esc(CLINIC.phoneDisplay)}</a>
      </div>
      <dl class="ab-cta__info">
        <div><dt>Address</dt><dd>${esc(CLINIC.address)}</dd></div>
        <div><dt>Hours</dt><dd>${esc(CLINIC.hours)}</dd></div>
        <div><dt>Travelling in</dt><dd><a href="${pagePathFor('abroad')}">Visiting from abroad</a></dd></div>
      </dl>
    </div>
  </section>
</article>`;
}
