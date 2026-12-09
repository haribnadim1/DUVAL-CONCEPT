// Full page ("View more"). The HTML arrives pre-rendered from the build; in dev it is rendered here.
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource-variable/albert-sans/index.css';
import './page.css';
import '../reviews/room.css';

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
  document.querySelectorAll('.pg-section, .pg-steps').forEach((el) => { el.classList.add('pg-reveal'); io.observe(el); });
}

// Reviews lounge (only on the reviews page).
const room = document.querySelector('[data-room]');
if (room) import('../reviews/room.js').then(({ initRoom }) => initRoom(room));
