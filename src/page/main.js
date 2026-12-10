// Full page ("View more"). The HTML arrives pre-rendered from the build; in dev it is rendered here.
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource-variable/albert-sans/index.css';
import '@fontsource-variable/schibsted-grotesk/wght.css'; // treatment pages (only downloaded where used)
import './page.css';
import '../reviews/room.css';
import '../visit/visit.css';
import '../treatment/treatment.css';
import '../about/about.css';

import { idFromPath } from '../routes.js';
import { renderShell, pageTitle } from './render.js';

const main = document.getElementById('page');
if (!main.firstElementChild) {
  const id = idFromPath();
  if (!id) location.replace('/');
  else {
    const shell = renderShell(id);
    document.getElementById('pageHeader').innerHTML = shell.header;
    main.innerHTML = shell.main;
    document.getElementById('pageFooter').innerHTML = shell.footer;
    if (shell.bodyClass) document.body.classList.add(shell.bodyClass);
    document.title = pageTitle(id);
  }
}

// Sections ease in as they scroll into view (skipped when reduced motion is on).
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && 'IntersectionObserver' in window) {
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) { e.target.classList.add('is-in'); io.unobserve(e.target); }
  }, { rootMargin: '0px 0px -8% 0px' });
  document.querySelectorAll('.pg-section, .pg-steps, .tp, .tp-cta').forEach((el) => { el.classList.add('pg-reveal'); io.observe(el); });
}

// "Back to the island". Info pages open in a new tab from the island, so the island is usually still open in the
// tab next door, right where the visitor left it. Ask it: if it answers, close this tab and the browser shows it again.
// Otherwise (shared link, island tab closed) go to the island, which then skips its loading screen and curtain.
document.querySelectorAll('.pg-back, .rm-back').forEach((a) => a.addEventListener('click', (e) => {
  let ref = null;
  try { ref = new URL(document.referrer); } catch { /* no referrer */ }
  if (!ref || ref.origin !== location.origin || ref.pathname.startsWith('/info/') || history.length > 1 || !('BroadcastChannel' in window)) return;
  e.preventDefault();
  const ch = new BroadcastChannel('duval');
  const leave = () => { ch.close(); location.href = a.href; };
  const wait = setTimeout(leave, 160);
  ch.onmessage = (m) => {
    if (m.data !== 'island!') return;
    clearTimeout(wait);
    window.close();
    setTimeout(leave, 250);   // the browser refused to close the tab
  };
  ch.postMessage('island?');
}));

// "Find us" map (only on the contact page).
const visit = document.querySelector('[data-visit-map]');
if (visit) import('../visit/visit-map.js').then(({ initVisitMap }) => initVisitMap(visit));

// Layers section (treatment pages with a data file, e.g. ceramic veneers).
const layers = document.querySelector('[data-layers]');
const story = document.querySelector('[data-story]');
if (layers || story) {
  import('../treatment/layers.js').then(({ initLayers, initStory }) => { if (layers) initLayers(layers); if (story) initStory(story); });
}

// About the clinic and team.
const about = document.querySelector('[data-about]');
if (about) import('../about/about.js').then(({ initAbout }) => initAbout(about));

// Reviews lounge (only on the reviews page).
const room = document.querySelector('[data-room]');
if (room) import('../reviews/room.js').then(({ initRoom }) => initRoom(room));
