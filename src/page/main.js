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

// "Back to the island" (and "See it on the island"). View more opens pages in the same tab, so when the previous
// entry in this tab is the island, step back to it: instant, and the island is exactly where the visitor left it.
// Otherwise (shared link, or after moving between pages) follow the link: /<slug>/ skips the loader and curtain and
// flies to the place, because it is reached from an /info/ page.
function previousPage() {
  try {
    if (window.navigation?.currentEntry) {
      const prev = navigation.entries()[navigation.currentEntry.index - 1];
      return prev?.url ? new URL(prev.url) : null;
    }
    return document.referrer && history.length > 1 ? new URL(document.referrer) : null;
  } catch { return null; }
}
document.querySelectorAll('.pg-back, .rm-back, [data-island]').forEach((a) => a.addEventListener('click', (e) => {
  if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const prev = previousPage();
  if (prev?.origin !== location.origin || prev.pathname.startsWith('/info/')) return;
  e.preventDefault();
  history.back();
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
