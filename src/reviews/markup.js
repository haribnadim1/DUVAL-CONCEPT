// HTML for the reviews lounge. Pure string, so the build can pre-render it; src/reviews/room.js brings it to life.

import { REVIEW_VIDEOS, EMPTY_SLOTS } from './videos.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const V = '/reviews/v/';

/** "Sara, 2025", or "Patient video" when name and year are not known. */
const byline = (v) => (v.name || v.year ? [v.name ?? 'Patient', v.year].filter(Boolean).join(', ') : 'Patient video');

function card(v, i) {
  return `<li class="rm-card" data-i="${i}">
    <button class="rm-card__hit" type="button" aria-label="Play ${esc(v.treatment)}, ${esc(byline(v))}" data-title="${esc(v.treatment)}" data-by="${esc(byline(v))}">
      <img class="rm-card__poster" src="${V}${v.poster}" alt="" loading="${i < 3 ? 'eager' : 'lazy'}" decoding="async" />
      <video class="rm-card__video" data-src="${V}${v.file}" muted playsinline preload="none"></video>
    </button>
  </li>`;
}

function emptyCard(i) {
  return `<li class="rm-card rm-card--empty" data-i="${i}" aria-hidden="true"><span class="rm-card__hit"><span class="rm-card__ring"></span></span></li>`;
}

function thumb(v, i) {
  return `<button class="rm-thumb" type="button" data-i="${i}" aria-label="Show ${esc(v.treatment)}"><img src="${V}${v.poster}" alt="" loading="lazy" decoding="async" /></button>`;
}

const ICON = {
  play: '<svg class="rm-i-play" viewBox="0 0 20 20" aria-hidden="true"><path d="M6.5 4.2v11.6L16 10z" /></svg>',
  pause: '<svg class="rm-i-pause" viewBox="0 0 20 20" aria-hidden="true"><path d="M6 4h2.6v12H6zM11.4 4H14v12h-2.6z" /></svg>',
  sound: '<svg class="rm-i-on" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" /><path class="rm-i-wave" d="M13 7a4 4 0 0 1 0 6M15.2 5a7 7 0 0 1 0 10" /></svg>',
  mute: '<svg class="rm-i-off" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 7.5h3l4-3.5v12l-4-3.5H3z" /><path class="rm-i-wave" d="M13 7.5l5 5M18 7.5l-5 5" /></svg>',
  prev: '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="rm-i-wave" d="M12 4.5L6.5 10l5.5 5.5" /></svg>',
  next: '<svg viewBox="0 0 20 20" aria-hidden="true"><path class="rm-i-wave" d="M8 4.5l5.5 5.5L8 15.5" /></svg>',
};

/**
 * The whole lounge section.
 * full: the lounge is the whole page (fills the screen; wheel and keys turn the row).
 * top: HTML floated over the top of the room (logo, back, book) when full.
 */
export function roomMarkup({ full = false, top = '' } = {}) {
  const vids = REVIEW_VIDEOS;
  const empty = vids.length === 0;
  const first = vids[0];
  const cards = empty ? Array.from({ length: EMPTY_SLOTS }, (_, i) => emptyCard(i)).join('') : vids.map(card).join('');

  const bar = empty
    ? `<div class="rm-bar rm-bar--empty">
        <span class="rm-bar__dot" aria-hidden="true"></span>
        <p class="rm-bar__text"><b>Patient videos</b><span>Being added. Check back soon.</span></p>
      </div>`
    : `<div class="rm-bar">
        <button class="rm-btn rm-play" type="button" aria-label="Pause" data-state="playing">${ICON.play}${ICON.pause}</button>
        <p class="rm-bar__text" aria-live="polite"><b class="rm-title">${esc(first.treatment)}</b><span class="rm-by">${esc(byline(first))}</span></p>
        <div class="rm-strip" role="group" aria-label="All videos">${vids.map(thumb).join('')}</div>
        <span class="rm-time" aria-hidden="true">0:00</span>
        <button class="rm-btn rm-sound" type="button" aria-label="Turn sound on" aria-pressed="false">${ICON.mute}${ICON.sound}</button>
      </div>`;

  return `<section class="rm${full ? ' rm--full' : ''}" data-room${full ? ' data-full' : ''}${empty ? ' data-placeholder' : ''} aria-label="Patient videos" style="--n:${empty ? EMPTY_SLOTS : vids.length}">
    <div class="rm-bg" aria-hidden="true"><img src="/reviews/lounge.jpg" alt="" decoding="async" fetchpriority="high" /></div>
    <div class="rm-glow" aria-hidden="true"></div>
    ${top}
    <div class="rm-in">
      ${full ? '<h1 class="rm-eyebrow">Patients in their own words</h1>' : '<p class="rm-eyebrow">The lounge</p>'}
      <div class="rm-stage">
        <ul class="rm-row" role="list">${cards}</ul>
        <button class="rm-nav rm-nav--prev" type="button" aria-label="Previous video">${ICON.prev}</button>
        <button class="rm-nav rm-nav--next" type="button" aria-label="Next video">${ICON.next}</button>
      </div>
      ${bar}
    </div>
  </section>`;
}
