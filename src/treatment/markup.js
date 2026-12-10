// Markup for a full treatment page built from a data file (src/treatment/data/*.js).
// Pure functions, no DOM: the build pre-renders the page and the browser can render it in dev.

import { CLINIC, waLink, telLink } from '../config.js';
import { pagePathFor } from '../routes.js';
import { REVIEW_VIDEOS } from '../reviews/videos.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const pad = (i) => String(i + 1).padStart(2, '0');
const ICON = {
  arrow: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8 H13 M9 4 L13 8 L9 12" /></svg>',
  down: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 3 V13 M4 9 L8 13 L12 9" /></svg>',
  check: '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3.5 8.4 6.6 11.3 12.5 4.9" /></svg>',
  wait: '<svg viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="5.5" /><path d="M8 5 V8.3 L10.2 9.6" /></svg>',
};

/** The pinned exploded tooth: title row, 3D view with labels, and the tabs that explain each part. */
function layersSection(d) {
  const { parts, intro, layout = 'side', label = 'The parts', hint = 'Scroll to take it apart' } = d.layers;
  const labels = parts.map((p, i) => `<li class="ly-label" data-i="${i}"><span>${esc(p.label)}</span><i></i></li>`).join('');
  const tabs = parts.map((p, i) => `<button class="ly-tab" type="button" data-i="${i}">
      <span class="ly-tab__bar"><i></i></span>
      <span class="ly-tab__n">${pad(i)}</span>
      <span class="ly-tab__body"><b>${esc(p.title)}</b><span>${esc(p.text)}</span></span>
    </button>`).join('');
  return `<section class="ly ly--${layout}${d.layers.merge ? ' ly--merge' : ''}" data-layers="${parts.map((p) => p.part).join(',')}" data-layout="${layout}" data-accent="${d.accent}"${d.layers.merge ? ` data-merge='${JSON.stringify(d.layers.merge === true ? {} : d.layers.merge)}'` : ''} aria-label="${esc(label)}">
  <div class="ly__track">
    <div class="ly__stage">
      <header class="ly__top">
        <h1 class="ly__title">${esc(d.title)}</h1>
        <p class="ly__intro">${esc(intro)}</p>
      </header>
      <div class="ly__view">
        <canvas class="ly__canvas" aria-hidden="true"></canvas>
        <ol class="ly__labels" aria-hidden="true">${labels}</ol>
        <p class="ly__hint" aria-hidden="true">${ICON.down} ${esc(hint)}</p>
      </div>
      <nav class="ly__tabs" aria-label="${esc(label)}">${tabs}</nav>
    </div>
  </div>
</section>`;
}

/** "How it works": the treatment's 3D story (stories/<name>.js) stays in view while the steps scroll past it. */
function stepsSection(d) {
  const items = d.steps.items.map((s, i) => `<li class="sm-step"><span class="sm-step__n">${pad(i)}</span><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></li>`).join('');
  return `<section class="sm" id="how" data-story="${d.steps.story ?? d.id}" data-accent="${d.accent}">
  <div class="sm__view"><canvas class="sm__canvas" aria-hidden="true"></canvas></div>
  <div class="sm__text">
    <h2 class="tp-h">${esc(d.steps.heading)}</h2>
    <ol class="sm__steps">${items}</ol>
  </div>
</section>`;
}

function fitSection(d) {
  const { fit } = d;
  const list = (c, icon, cls) => `<div class="tp-fit__col ${cls}"><h3>${esc(c.title)}</h3><ul>${c.items.map((t) => `<li>${ICON[icon]}<span>${esc(t)}</span></li>`).join('')}</ul></div>`;
  return `<section class="tp tp-fit">
  <h2 class="tp-h">${esc(fit.heading)}</h2>
  <div class="tp-fit__grid">${list(fit.good, 'check', 'is-good')}${list(fit.first, 'wait', 'is-first')}</div>
  ${fit.note ? `<p class="tp-note">${esc(fit.note)}${fit.link ? ` <a class="link" href="${pagePathFor(fit.link.to)}">${esc(fit.link.label)}</a>` : ''}</p>` : ''}
</section>`;
}

function voicesSection(d) {
  const vids = [0, 2, 1].map((i) => REVIEW_VIDEOS[i]).map((v) => `<span class="tp-vid"><img src="/reviews/v/${v.poster}" alt="" loading="lazy" width="270" height="480" /></span>`).join('');
  return `<section class="tp tp-voices">
  <div>
    <h2 class="tp-h">${esc(d.voices.heading)}</h2>
    <ul class="tp-voices__list">${d.voices.items.map((v) => `<li>${esc(v)}</li>`).join('')}</ul>
    <p class="tp-note">Common themes in ${CLINIC.reviewCount} Google reviews, rated ${CLINIC.rating.toFixed(1)}.</p>
  </div>
  <a class="tp-voices__vids" href="${pagePathFor('reviews')}">${vids}<span class="tp-voices__play">Watch patients in their own words ${ICON.arrow}</span></a>
</section>`;
}

function careSection(d) {
  return `<section class="tp tp-care">
  <h2 class="tp-h">${esc(d.care.heading)}</h2>
  <ul class="tp-care__row">${d.care.items.map((c) => `<li><h3>${esc(c.title)}</h3><p>${esc(c.text)}</p></li>`).join('')}</ul>
</section>`;
}

function faqSection(d) {
  return `<section class="tp tp-faq">
  <h2 class="tp-h">${esc(d.faq.heading)}</h2>
  <div class="tp-faq__list">${d.faq.items.map((f) => `<details><summary>${esc(f.q)}<i aria-hidden="true"></i></summary><p>${esc(f.a)}</p></details>`).join('')}</div>
</section>`;
}

function ctaSection(d) {
  return `<section class="tp-cta">
  <div>
    <h2>${esc(d.cta.heading)}</h2>
    <p>${esc(d.cta.text)}</p>
  </div>
  <div class="tp-cta__actions">
    <a class="btn tp-cta__btn" href="${waLink(d.whatsapp)}" target="_blank" rel="noopener">Message us on WhatsApp</a>
    <a class="tp-cta__tel" href="${telLink()}">or call ${esc(CLINIC.phoneDisplay)}</a>
  </div>
</section>`;
}

/** Everything inside <main> for a treatment page with a data file. */
export function treatmentMain(d, { after = '' } = {}) {
  const sections = [layersSection(d), stepsSection(d), fitSection(d), d.voices && voicesSection(d), careSection(d), faqSection(d), ctaSection(d), after];
  return `<div class="tp-page" style="--glow:${d.accent}">\n${sections.filter(Boolean).join('\n')}\n</div>`;
}
