import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource-variable/albert-sans/index.css';
import './style.css';

import { CLINIC, waLink, telLink } from './config.js';
import { createCurtain } from './curtain.js';

// Booking links come from one config file.
document.querySelectorAll('[data-wa]').forEach((a) => {
  a.href = waLink();
  a.target = '_blank';
  a.rel = 'noopener';
});
document.querySelectorAll('[data-tel]').forEach((a) => { a.href = telLink(); });

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const q = new URLSearchParams(location.search);
const forceStill = q.has('still');
const freeze = q.has('p') ? Math.min(1, Math.max(0, parseFloat(q.get('p')) || 0)) : null;

const intro = document.getElementById('intro');
const canvas = document.getElementById('curtain');
const hero = document.getElementById('hero');
const title = document.getElementById('title');
const hint = document.getElementById('hint');
const bulbsEl = document.getElementById('bulbs');
const nav = document.getElementById('nav');
const halvesL = title.querySelectorAll('[data-half="l"]');
const halvesR = title.querySelectorAll('[data-half="r"]');

const curtain = forceStill ? null : createCurtain(canvas);
if (!curtain) root.classList.add('no-webgl');

// Footlights along the front of the stage.
const bulbs = [];
function buildBulbs() {
  bulbsEl.textContent = '';
  bulbs.length = 0;
  const n = Math.max(9, Math.round(window.innerWidth / 72));
  for (let i = 0; i < n; i++) {
    const b = document.createElement('i');
    b.style.left = `${((i + 0.5) / n) * 100}%`;
    b.dataset.d = String(Math.abs((i + 0.5) / n - 0.5) * 2); // 0 centre -> 1 edge
    bulbsEl.appendChild(b);
    bulbs.push(b);
  }
}
buildBulbs();

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

// Scroll distance that fully opens the curtain.
const openDistance = () => window.innerHeight * 1.35;

let target = 0;
let current = 0;
let kick = 0;
let mouseX = 0.5, mouseY = 0.5, mx = 0.5, my = 0.5;

function readScroll() {
  const top = intro.getBoundingClientRect().top;
  target = freeze ?? clamp(-top / openDistance());
}
window.addEventListener('scroll', readScroll, { passive: true });
window.addEventListener('resize', () => { buildBulbs(); readScroll(); });
window.addEventListener('pointermove', (e) => {
  mouseX = e.clientX / window.innerWidth;
  mouseY = e.clientY / window.innerHeight;
}, { passive: true });

hint.addEventListener('click', () => {
  window.scrollTo({ top: intro.offsetTop + openDistance(), behavior: reduced.matches ? 'auto' : 'smooth' });
});

// Loading: the curtain stays shut until fonts (and later the 3D scene) are ready.
let loadProgress = 0;
let ready = false;
const minShow = new Promise((r) => setTimeout(r, freeze !== null ? 0 : 1400));
const tasks = [document.fonts.ready, new Promise((r) => (document.readyState === 'complete' ? r() : window.addEventListener('load', r, { once: true })))];
let done = 0;
tasks.forEach((t) => t.then(() => { done++; }));
Promise.all([...tasks, minShow]).then(() => {
  ready = true;
  root.classList.add('is-ready');
});

const t0 = performance.now();
function frame(now) {
  const time = (now - t0) / 1000;
  const rm = reduced.matches;

  // Fake-smooth loader bar toward the real task count.
  const goal = ready ? 1 : Math.min(0.9, (done / tasks.length) * 0.8 + Math.min(time / 1.4, 1) * 0.2);
  loadProgress += (goal - loadProgress) * 0.08;
  hint.style.setProperty('--load', loadProgress.toFixed(4));

  const goalOpen = ready || freeze !== null ? target : 0;
  const prev = current;
  current += (goalOpen - current) * (rm || freeze !== null ? 1 : 0.075);
  if (Math.abs(goalOpen - current) < 0.0004) current = goalOpen;
  kick += (Math.min(Math.abs(current - prev) * 40, 1) - kick) * 0.06;

  mx += (mouseX - mx) * 0.04;
  my += (mouseY - my) * 0.04;

  const o = easeInOut(current);
  root.style.setProperty('--open', o.toFixed(4));

  if (curtain) {
    curtain.render({ time, open: o, motion: rm ? 0 : 1, kick: rm ? 0 : kick, mouseX: mx, mouseY: my });
  }

  // Title halves travel with their panels and fade as the fabric gathers.
  const w = window.innerWidth;
  const shift = o * w * 0.36 * 0.72;
  const sway = rm ? 0 : Math.sin(time * 0.55) * 2.5;
  const tOp = 1 - smooth(0.25, 0.7, o);
  halvesL.forEach((el) => { el.style.transform = `translate3d(${(-shift + sway).toFixed(1)}px,0,0)`; });
  halvesR.forEach((el) => { el.style.transform = `translate3d(${(shift - sway * 0.8).toFixed(1)}px,0,0)`; });
  title.style.opacity = tOp.toFixed(3);
  title.style.visibility = tOp < 0.01 ? 'hidden' : 'visible';

  // The stage comes up behind.
  const hOp = smooth(0.32, 0.9, o);
  hero.style.opacity = hOp.toFixed(3);
  hero.style.transform = `translate3d(0, ${((1 - hOp) * 26).toFixed(1)}px, 0) scale(${(0.97 + hOp * 0.03).toFixed(4)})`;
  hero.style.pointerEvents = hOp > 0.6 ? 'auto' : 'none';

  hint.style.opacity = (1 - smooth(0.02, 0.18, o)).toFixed(3);
  hint.style.pointerEvents = o > 0.1 ? 'none' : 'auto';

  for (const b of bulbs) b.classList.toggle('on', o > 0.12 + Number(b.dataset.d) * 0.7);

  nav.classList.toggle('is-open', o > 0.6);

  requestAnimationFrame(frame);
}
readScroll();
requestAnimationFrame(frame);

// Exposed for later: the 3D scene can hold the curtain shut until it has loaded.
window.duval = { clinic: CLINIC };
