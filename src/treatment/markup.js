// Markup for a full treatment page built from a data file (src/treatment/data/*.js).
// Pure functions, no DOM: the build pre-renders the page and the browser can render it in dev.

import { CLINIC, waLink, telLink } from '../config.js';
import { pagePathFor } from '../routes.js';
import { REVIEW_VIDEOS } from '../reviews/videos.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = (i) => String(i + 1).padStart(2, '0');
const arrow = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8 H13 M9 4 L13 8 L9 12" /></svg>';
const href = (l) => (l.to ? pagePathFor(l.to) : l.href);

/** The pinned scroll section: intro, floating layers, the card for the active layer, and tabs. */
function layersSection(d) {
  const { intro, layers } = d;
  const looks = layers.map((l) => l.look).join(',');
  const labels = layers.map((l, i) => `<li class="ly-label" data-i="${i}"><span class="ly-label__t">${esc(l.label[0])}<br />${esc(l.label[1])}</span><i class="ly-label__line"></i><i class="ly-label__dot"></i></li>`).join('');
  const panels = layers.map((l, i) => {
    const c = l.card;
    return `<div class="ly-panel" data-i="${i}"${i ? ' hidden' : ''}>
        <p class="ly-k">${esc(c.kicker)}</p>
        <h2 class="ly-panel__h">${esc(c.heading)}</h2>
        <p class="ly-k ly-k--sub">${esc(c.chipLabel)}</p>
        <p class="ly-chip">${esc(c.chip)}</p>
        <p class="ly-panel__text">${esc(c.text)}</p>
        <a class="ly-link" href="${href(c.link)}"><span><b>${esc(c.link.label)}</b><small>${esc(c.link.sub)}</small></span><i>${arrow}</i></a>
      </div>`;
  }).join('');
  const tabs = layers.map((l, i) => `<button class="ly-tab" type="button" data-i="${i}" aria-controls="lyCard" aria-pressed="${i === 0}">
      <span class="ly-tab__bar"><i></i></span>
      <span class="ly-tab__n">${pad(i)}</span>
      <span class="ly-tab__body"><b>${esc(l.tab.title)}</b><span>${esc(l.tab.text)}</span></span>
      <span class="ly-tab__go">${arrow}</span>
    </button>`).join('');
  return `<section class="ly" data-layers="${looks}" aria-label="The layers of a veneer">
  <div class="ly__track">
    <div class="ly__stage">
      <div class="ly__intro">
        <p class="pg-eyebrow">${esc(intro.eyebrow)}</p>
        <h1 class="ly__title">${intro.title.map(esc).join('<br />')}</h1>
        <p class="ly__lede">${esc(intro.lede)}</p>
        <div class="ly__actions">
          <a class="btn btn--dark" href="${waLink("Hello Duval Clinic, I'd like to ask about ceramic veneers.")}" target="_blank" rel="noopener">Ask about veneers</a>
          <a class="link" href="${telLink()}">or call ${esc(CLINIC.phoneDisplay)}</a>
        </div>
      </div>
      <div class="ly__view">
        <canvas class="ly__canvas" aria-hidden="true"></canvas>
        <ol class="ly__labels" aria-hidden="true">${labels}</ol>
      </div>
      <aside class="ly__card" id="lyCard" aria-live="polite">${panels}</aside>
      <nav class="ly__tabs" aria-label="Layers">${tabs}</nav>
    </div>
  </div>
</section>`;
}

function stepsSection(d) {
  return `<section class="tp tp-steps" id="how">
  <header class="tp__head"><p class="pg-eyebrow">How it works</p><h2>From first visit to final smile.</h2></header>
  <ol class="tp-steps__list">${d.steps.map((s, i) => `<li><span class="tp-n">${pad(i)}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('')}</ol>
</section>`;
}

function fitSection(d) {
  const col = (c, cls) => `<div class="tp-fit__col ${cls}"><h3>${esc(c.title)}</h3><ul>${c.items.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></div>`;
  return `<section class="tp tp-fit">
  <header class="tp__head"><p class="pg-eyebrow">Is it right for you?</p><h2>Veneers suit some smiles better than others.</h2></header>
  <div class="tp-fit__grid">${col(d.fit.good, 'is-good')}${col(d.fit.first, 'is-first')}</div>
  <p class="tp-note">Your dentist will tell you honestly if another treatment would suit you better, such as <a class="link" href="${pagePathFor('whitening')}">whitening</a>.</p>
</section>`;
}

function careSection(d) {
  return `<section class="tp tp-care">
  <header class="tp__head"><p class="pg-eyebrow">Living with veneers</p><h2>Simple care, for years of wear.</h2></header>
  <ul class="tp-care__grid">${d.care.map((c, i) => `<li><span class="tp-n">${pad(i)}</span><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></li>`).join('')}</ul>
</section>`;
}

function voicesSection(d) {
  const vids = REVIEW_VIDEOS.slice(0, 3).map((v) => `<span class="tp-vid"><img src="/reviews/v/${v.poster}" alt="" loading="lazy" width="270" height="480" /></span>`).join('');
  return `<section class="tp tp-voices">
  <div class="tp-voices__text">
    <p class="pg-eyebrow">What patients mention</p>
    <ul class="tp-voices__list">${d.voices.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
    <p class="tp-note">Themes from ${CLINIC.reviewCount} Google reviews, rated ${CLINIC.rating.toFixed(1)}.</p>
  </div>
  <a class="tp-voices__vids" href="${pagePathFor('reviews')}" aria-label="Watch patients in their own words">${vids}<span class="tp-voices__play">Watch patients in their own words ${arrow}</span></a>
</section>`;
}

function faqSection(d) {
  return `<section class="tp tp-faq">
  <header class="tp__head"><p class="pg-eyebrow">Questions</p><h2>What people ask before veneers.</h2></header>
  <div class="tp-faq__list">${d.faq.map((f) => `<details><summary>${esc(f.q)}<i aria-hidden="true"></i></summary><p>${esc(f.a)}</p></details>`).join('')}</div>
</section>`;
}

function ctaSection(d) {
  return `<section class="tp-cta">
  <h2>${esc(d.cta.title)}</h2>
  <p>${esc(d.cta.text)}</p>
  <div class="tp-cta__actions">
    <a class="btn tp-cta__btn" href="${waLink("Hello Duval Clinic, I'd like to ask about ceramic veneers.")}" target="_blank" rel="noopener">Message us on WhatsApp</a>
    <a class="link tp-cta__link" href="${telLink()}">Call ${esc(CLINIC.phoneDisplay)}</a>
  </div>
</section>`;
}

/** Everything inside <main> for a treatment page with a data file. */
export function treatmentMain(d, { after = '' } = {}) {
  return [layersSection(d), stepsSection(d), fitSection(d), voicesSection(d), careSection(d), faqSection(d), ctaSection(d), after].join('\n');
}
