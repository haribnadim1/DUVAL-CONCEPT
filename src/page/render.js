// Full page for one place ("View more"), as an HTML string.
// Pure functions: no DOM, no three.js. The build calls them to pre-render /info/<slug>/index.html,
// and the browser calls them in dev. One template for every place; kind-specific blocks below.

import { CLINIC, VISIT, waLink, telLink } from '../config.js';
import { CONTENT, MAIN_IDS, SERVICE_IDS, REVIEW_THEMES } from '../content.js';
import { ROUTES, SITE, pathFor, pagePathFor } from '../routes.js';
import { roomMarkup } from '../reviews/markup.js';
import { TREATMENTS } from '../treatment/index.js';
import { aboutMain } from '../about/markup.js';
import { treatmentMain } from '../treatment/markup.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const arrow = '<i aria-hidden="true">&rarr;</i>';
const mapsUrl = VISIT.google;

/** The group a place belongs to (for "previous / next"). */
const groupOf = (id) => (CONTENT[id].kind === 'service' ? SERVICE_IDS : MAIN_IDS);

export const pageTitle = (id) => `${ROUTES[id].title} | ${SITE}`;
export const pageDescription = (id) => ROUTES[id].description;

// ---------- Pieces ----------

function crumbs(id) {
  const c = CONTENT[id];
  const trail = [`<a href="/">Duval</a>`];
  if (c.parent) trail.push(`<a href="${pagePathFor(c.parent)}">${esc(CONTENT[c.parent].sub)}</a>`);
  trail.push(`<span aria-current="page">${esc(c.sub)}</span>`);
  return `<nav class="pg-crumbs" aria-label="Breadcrumb">${trail.join('<span class="pg-crumbs__sep" aria-hidden="true">/</span>')}</nav>`;
}

function hero(id) {
  const c = CONTENT[id];
  const service = c.kind === 'service';
  const eyebrow = service ? `Treatment ${c.n} of ${String(SERVICE_IDS.length).padStart(2, '0')}` : c.sub;
  const heading = service ? ROUTES[id].title : c.title;
  const wa = waLink(service ? `Hello Duval Clinic, I'd like to ask about ${c.sub.toLowerCase()}.` : undefined);
  return `<header class="pg-hero">
    <p class="pg-eyebrow">${esc(eyebrow)}</p>
    <h1>${esc(heading)}</h1>
    <p class="pg-lede">${esc(ROUTES[id].description)}</p>
    <div class="pg-actions">
      <a class="btn btn--dark" href="${wa}" target="_blank" rel="noopener">Book on WhatsApp</a>
      <a class="btn btn--ghost" href="${telLink()}">Call ${esc(CLINIC.phoneDisplay)}</a>
      <a class="link" href="${pathFor(id)}" data-island>See it on the island</a>
    </div>
  </header>`;
}

/** Body paragraphs, skipping any that only repeat the lede. */
function body(id) {
  const paras = CONTENT[id].body.filter((t) => t !== ROUTES[id].description);
  return paras.length ? `<section class="pg-section pg-prose">${paras.map((t) => `<p>${esc(t)}</p>`).join('')}</section>` : '';
}

/** Kind-specific blocks. */
const BLOCKS = {
  hub: () => `<section class="pg-section">
    <h2>All treatments</h2>
    <ol class="pg-cards">${SERVICE_IDS.map((s) => `<li><a class="pg-card" href="${pagePathFor(s)}">
      <span class="pg-card__n">${CONTENT[s].n}</span>
      <span class="pg-card__t">${esc(CONTENT[s].sub)}</span>
      <span class="pg-card__d">${esc(ROUTES[s].description)}</span>
      <span class="pg-card__go">Read more ${arrow}</span>
    </a></li>`).join('')}</ol>
  </section>`,

  contact: () => `<section class="pg-section">
    <dl class="pg-facts">
      <dt>Visit</dt><dd>${esc(CLINIC.address)}<br /><a class="link" href="${mapsUrl}" target="_blank" rel="noopener">Open in Google Maps</a></dd>
      <dt>Call</dt><dd><a href="${telLink()}">${esc(CLINIC.phoneDisplay)}</a></dd>
      <dt>WhatsApp</dt><dd><a href="${waLink()}" target="_blank" rel="noopener">Send a message</a></dd>
      <dt>Email</dt><dd><a href="mailto:${CLINIC.email}">${esc(CLINIC.email)}</a></dd>
      <dt>Hours</dt><dd>${esc(CLINIC.hours)}</dd>
    </dl>
  </section>`,

  reviews: () => `<section class="pg-section">
    <div class="pg-score"><b>${CLINIC.rating.toFixed(1)}</b><span class="pg-stars" aria-hidden="true">&#9733;&#9733;&#9733;&#9733;&#9733;</span><span>${CLINIC.reviewCount} Google reviews</span></div>
    <h2>What patients mention most</h2>
    <ul class="pg-themes">${REVIEW_THEMES.map((t) => `<li>${esc(t)}</li>`).join('')}</ul>
    <p><a class="link" href="${CLINIC.reviewsUrl}" target="_blank" rel="noopener">Read every review on Google</a></p>
  </section>`,
};

/** PLACEHOLDER: the full content for each page is still to be designed with the clinic. */
function comingSoon(id) {
  const c = CONTENT[id];
  if (c.kind === 'hub' || c.kind === 'contact') return '';
  return `<section class="pg-section pg-soon" data-placeholder>
    <h2>More to come</h2>
    <p>A fuller page about ${esc(c.sub.toLowerCase())} is being prepared with the clinic. Until then, ask us anything on WhatsApp and the team will reply.</p>
  </section>`;
}

function prevNext(id) {
  const list = groupOf(id);
  const i = list.indexOf(id);
  const prev = list[(i - 1 + list.length) % list.length];
  const next = list[(i + 1) % list.length];
  const card = (to, label, cls) => `<a class="pg-step ${cls}" href="${pagePathFor(to)}"><small>${label}</small><span>${esc(CONTENT[to].sub)}</span></a>`;
  const all = CONTENT[id].kind === 'service' ? `<a class="link" href="${pagePathFor('treatments')}">All treatments</a>` : '';
  return `<nav class="pg-steps" aria-label="More pages">${card(prev, 'Previous', 'pg-step--prev')}${all}${card(next, 'Next', 'pg-step--next')}</nav>`;
}

const LOGO = `<svg viewBox="-2 0 98 38" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.6">
  <circle cx="9" cy="28" r="7.7" /><path d="M16.7 2 V36" /><path d="M24.3 19.5 V28 a7.7 7.7 0 0 0 15.4 0 V19.5 M39.7 28 V36" />
  <path d="M45.5 19.5 L53.5 36 L61.5 19.5" /><path d="M67 36 L75 19.5 L83 36" /><path d="M89.7 2 V36" /></svg>`;

function header(id) {
  return `<div class="pg-nav">
    <a class="pg-brand" href="/" aria-label="Duval Clinic, home">${LOGO}</a>
    <a class="pg-back" href="${pathFor(id)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 L5 8 L10 13" /></svg>Back to the island</a>
    <a class="btn btn--dark pg-nav__book" href="${waLink()}" target="_blank" rel="noopener" aria-label="Book on WhatsApp">Book<span class="pg-long">&nbsp;on WhatsApp</span></a>
  </div>`;
}

// ---------- Public ----------

/** Everything inside <main> for one place. */
export function renderPage(id) {
  if (!CONTENT[id]) return '';
  const kind = CONTENT[id].kind;
  return [crumbs(id), hero(id), body(id), BLOCKS[kind]?.() ?? '', comingSoon(id), prevNext(id)].join('\n');
}

/** Header, main and footer for one place. The build writes these into page.html; dev renders them in the browser. */
export function renderShell(id) {
  if (CONTENT[id].kind === 'reviews') return roomShell(id);
  if (CONTENT[id].kind === 'contact') return mapShell(id);
  if (id === 'clinic') return { header: header(id), main: aboutMain(), footer: renderFooter(), bodyClass: 'pg--about' };
  if (TREATMENTS[id]) return { header: header(id), main: treatmentMain(TREATMENTS[id], { after: prevNext(id) }), footer: renderFooter(), bodyClass: 'pg--treat' };
  return { header: header(id), main: renderPage(id), footer: renderFooter() };
}

/** The reviews page is only the lounge, full screen, with glass controls floating on top. */
function roomShell(id) {
  const top = `<div class="rm-top">
    <a class="rm-glass rm-back" href="${pathFor(id)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 L5 8 L10 13" /></svg>Back to the island</a>
    <a class="rm-logo" href="/" aria-label="Duval Clinic, home">${LOGO}</a>
    <a class="rm-glass rm-book" href="${waLink()}" target="_blank" rel="noopener">Book<span class="pg-long">&nbsp;on WhatsApp</span></a>
  </div>`;
  return { header: '', main: roomMarkup({ full: true, top }), footer: '', bodyClass: 'pg--room' };
}

/** The contact page is only the "Find us" map, full screen: scroll from the drawing of Dubai to the clinic door. */
function mapShell(id) {
  const main = `<div class="rm-top vm-top">
    <a class="rm-glass rm-back" href="${pathFor(id)}"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3 L5 8 L10 13" /></svg>Back to the island</a>
    <a class="rm-logo" href="/" aria-label="Duval Clinic, home">${LOGO}</a>
    <a class="rm-glass rm-book" href="${waLink()}" target="_blank" rel="noopener">Book<span class="pg-long">&nbsp;on WhatsApp</span></a>
  </div>
  <section class="vm vm--full" data-visit-map>
    <div class="vm__track">
      <div class="vm__stage">
        <div class="vm__map" role="img" aria-label="Map: Duval Clinic on Jumeira Street, near Jumeirah Fishing Harbour, with the route along Jumeira Street to the door"></div>
        <div class="vm__art" aria-hidden="true"></div>
        <p class="vm__chip" aria-hidden="true">Duval Clinic</p>
        <p class="vm__hint" aria-hidden="true">Scroll to fly in</p>
        <div class="vm__card">
          <h1 class="vm__title">252 Jumeira Street, Dubai</h1>
          <p class="vm__open" data-open></p>
          <div class="vm__go">
            <a class="btn btn--dark" href="${VISIT.google}" target="_blank" rel="noopener">Google Maps</a>
            <a class="btn btn--ghost" href="${VISIT.apple}" target="_blank" rel="noopener">Apple Maps</a>
            <a class="btn btn--ghost" href="${VISIT.waze}" target="_blank" rel="noopener">Waze</a>
          </div>
          <p class="vm__more"><a href="${telLink()}">${esc(CLINIC.phoneDisplay)}</a><a href="${waLink()}" target="_blank" rel="noopener">WhatsApp</a><a href="mailto:${CLINIC.email}">Email</a></p>
        </div>
      </div>
    </div>
  </section>`;
  return { header: '', main, footer: '', bodyClass: 'pg--map' };
}

/** Site footer (same on every page). */
export function renderFooter() {
  return `<div class="pg-footer__in">
    <p class="pg-footer__name">${esc(CLINIC.name)}</p>
    <p>${esc(CLINIC.address)} &middot; <a href="${telLink()}">${esc(CLINIC.phoneDisplay)}</a> &middot; <a href="mailto:${CLINIC.email}">${esc(CLINIC.email)}</a></p>
    <p>${esc(CLINIC.hours)}</p>
    <p class="pg-footer__small">Dubai Health Authority licensed facility, no. ${esc(CLINIC.dha)}.</p>
  </div>`;
}
