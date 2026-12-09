// Home: loading screen (real progress) -> Enter -> shut silk curtain -> scroll it open -> the island.
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource-variable/albert-sans/index.css';
import './intro.css';
import { createCurtain } from './curtain.js';
import { entered } from './loader.js';
import { idFromPath } from './routes.js';

// The island loads in the background while the loading screen draws.
import('./world/main.js');

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const q = new URLSearchParams(location.search);
const freeze = q.has('p') ? Math.min(1, Math.max(0, parseFloat(q.get('p')) || 0)) : null;

const intro = document.getElementById('intro');
const canvas = document.getElementById('curtain');
const title = document.getElementById('title');
const hint = document.getElementById('hint');
const halvesL = title.querySelectorAll('[data-half="l"]');
const halvesR = title.querySelectorAll('[data-half="r"]');

const curtain = q.has('still') ? null : createCurtain(canvas);
// Touch devices: say swipe, not scroll.
if (window.matchMedia('(pointer: coarse)').matches) {
  document.querySelectorAll('[data-ready]').forEach((n) => { n.textContent = 'Swipe up to open the curtain'; });
  const note = document.querySelector('.ld__note'); if (note) note.textContent = 'Then swipe up to open the curtain';
}
if (!curtain) root.classList.add('no-webgl');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };

// --- Curtain physics ---
// The rod follows the visitor's pull on a critically damped spring (no overshoot, velocity carries over).
// The hem (bottom of the silk) follows the rod on a softer, slightly bouncy spring, so it trails and settles.
// Everything is timed in seconds, so it feels the same at 60 Hz, 120 Hz or with dropped frames.
const ROD_DRAG = 0.32;   // seconds to catch up while the visitor is pulling
const ROD_AUTO = 0.62;   // seconds-ish for the self-opening glide
const HEM_HZ = 1.25, HEM_DAMP = 0.42;

/** Critically damped spring toward target (Game Programming Gems 4, "SmoothDamp"). */
function smoothDamp(s, target, smoothTime, dt) {
  const w = 2 / smoothTime, x = w * dt, k = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x);
  const change = s.x - target, temp = (s.v + w * change) * dt;
  s.v = (s.v - w * temp) * k;
  s.x = target + (change + temp) * k;
}
/** Underdamped spring toward target, sub-stepped for stability. */
function spring(s, target, hz, damping, dt) {
  const w = 2 * Math.PI * hz;
  for (let left = dt; left > 0; left -= 1 / 240) {
    const h = Math.min(left, 1 / 240);
    s.v += (w * w * (target - s.x) - 2 * damping * w * s.v) * h;
    s.x += s.v * h;
  }
}

let target = 0;                 // where the visitor has pulled the curtain to
const rod = { x: 0, v: 0 };     // top of the curtain
const hem = { x: 0, v: 0 };     // bottom of the curtain
let kick = 0;
let ready = false;
let finished = false;
let auto = null;     // tap-to-open animation
let mouseX = 0.5, mouseY = 0.5, mx = 0.5, my = 0.5;

// --- Input: wheel, touch, keys, tap ---
const pull = (dy) => {
  if (!ready || finished || auto) return;
  target = clamp(target + dy / (window.innerHeight * 1.3));
  // Past halfway the gesture is committed: the curtain glides open by itself, keeping the pull's speed.
  if (target > 0.5) openAll();
};
window.addEventListener('wheel', (e) => { if (!finished) { e.preventDefault(); pull(e.deltaY); } }, { passive: false });
let ty = null;
window.addEventListener('touchstart', (e) => { ty = e.touches[0].clientY; }, { passive: true });
window.addEventListener('touchmove', (e) => {
  if (finished || ty === null) return;
  const y = e.touches[0].clientY;
  pull((ty - y) * 1.8);
  ty = y;
}, { passive: true });
window.addEventListener('keydown', (e) => {
  if (finished || !ready) return;
  if (['ArrowDown', 'PageDown', ' ', 'Enter'].includes(e.key)) { e.preventDefault(); openAll(); }
});
hint.addEventListener('click', () => { if (ready) openAll(); });
window.addEventListener('pointermove', (e) => { mouseX = e.clientX / window.innerWidth; mouseY = e.clientY / window.innerHeight; }, { passive: true });

function openAll() { auto = true; target = 1.02; } // aims just past 1 so the glide ends crisply, without a long crawl

// --- The curtain becomes usable once everything has loaded and the visitor pressed Enter ---
entered.then(() => setTimeout(markReady, 500));
if (freeze !== null) { document.getElementById('ld').hidden = true; const w = () => (window.duvalWorld?.ready ? markReady() : setTimeout(w, 100)); w(); }
function markReady() {
  ready = true;
  root.classList.add('intro-ready');
  if (freeze !== null) target = freeze;
  // Someone opened a shared link (/ceramic-veneers/ ...): play the curtain for them and take them there.
  else if (idFromPath()) setTimeout(openAll, 350);
}

const t0 = performance.now();
let last = t0;
function frame(now) {
  if (finished) return;
  const time = (now - t0) / 1000;
  const dt = Math.min(0.05, Math.max(0.0001, (now - last) / 1000));
  last = now;
  const rm = reduced.matches;
  const world = window.duvalWorld;

  if (rm || freeze !== null) {
    rod.x = hem.x = Math.min(1, target); rod.v = hem.v = 0;
  } else {
    smoothDamp(rod, target, auto ? ROD_AUTO : ROD_DRAG, dt);
    spring(hem, rod.x, HEM_HZ, HEM_DAMP, dt);
  }
  // Billow grows with speed and fades over about half a second.
  const ease = 1 - Math.exp(-dt * 4);
  kick += (Math.min(Math.abs(rod.v) * 0.9, 1) - kick) * ease;
  const look = 1 - Math.exp(-dt * 2.4);
  mx += (mouseX - mx) * look; my += (mouseY - my) * look;

  const o = Math.min(1, rod.x);
  root.style.setProperty('--open', o.toFixed(4));
  curtain?.render({ time, open: o, hem: Math.min(1.04, Math.max(-0.04, hem.x)), motion: rm ? 0 : 1, kick: rm ? 0 : kick, mouseX: mx, mouseY: my });
  world?.setIntro(smooth(0.05, 1, o));

  // Title halves travel with the panels and fade.
  const shift = o * window.innerWidth * 0.36 * 0.72;
  const sway = rm ? 0 : Math.sin(time * 0.55) * 2.5;
  halvesL.forEach((el) => { el.style.transform = `translate3d(${(-shift + sway).toFixed(1)}px,0,0)`; });
  halvesR.forEach((el) => { el.style.transform = `translate3d(${(shift - sway * 0.8).toFixed(1)}px,0,0)`; });
  title.style.opacity = (1 - smooth(0.2, 0.6, o)).toFixed(3);
  hint.style.opacity = (1 - smooth(0.02, 0.15, o)).toFixed(3);

  // Last stretch: panels slide off-screen, then the island is handed over.
  intro.style.setProperty('--exit', smooth(0.82, 1, o).toFixed(3));
  if (rod.x >= 0.999 && freeze === null) finish();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function finish() {
  finished = true;
  window.duvalWorld?.open();
  intro.classList.add('is-gone');
  setTimeout(() => { intro.hidden = true; }, 1200);
}
