// Home: loading screen (real progress) -> Enter -> shut silk curtain -> scroll it open -> the island.
import '@fontsource/cormorant-garamond/300.css';
import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource/cormorant-garamond/500-italic.css';
import '@fontsource-variable/albert-sans/index.css';
import './intro.css';
import { createCurtain } from './curtain.js'; // fallback if the cloth cannot start
import { entered } from './loader.js';
import { idFromPath } from './routes.js';

// The island loads in the background while the loading screen draws.
import('./world/main.js');

const root = document.documentElement;
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
const q = new URLSearchParams(location.search);
const freeze = q.has('p') ? Math.min(1, Math.max(0, parseFloat(q.get('p')) || 0)) : null;

const RETURN = root.classList.contains('is-return');   // back from an info page: no curtain
const intro = document.getElementById('intro');
const canvas = document.getElementById('curtain');
const title = document.getElementById('title');
const hint = document.getElementById('hint');
const halvesL = title.querySelectorAll('[data-half="l"]');
const halvesR = title.querySelectorAll('[data-half="r"]');

// Real cloth (three.js, loaded with the island). The flat shader curtain is the fallback.
let curtain = null;
if (!q.has('still') && !RETURN) {
  import('./cloth-curtain.js')
    .then(({ createClothCurtain }) => { curtain = createClothCurtain(canvas) ?? createCurtain(canvas); })
    .catch(() => { curtain = createCurtain(canvas); })
    .finally(() => { if (!curtain) root.classList.add('no-webgl'); });
}
// Touch devices: say swipe, not scroll.
if (window.matchMedia('(pointer: coarse)').matches) {
  document.querySelectorAll('[data-ready]').forEach((n) => { n.textContent = 'Swipe up to open the curtain'; });
  const note = document.querySelector('.ld__note'); if (note) note.textContent = 'Then swipe up to open the curtain';
}
if (q.has('still')) root.classList.add('no-webgl');

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

let target = 0;      // where the visitor has pulled the curtain to
let current = 0;     // smoothed
let kick = 0;
let ready = false;
let finished = false;
let auto = null;     // tap-to-open animation
let mouseX = 0.5, mouseY = 0.5, mx = 0.5, my = 0.5;

// --- Input: wheel, touch, keys, tap ---
const pull = (dy) => {
  if (!ready || finished || auto) return;
  target = clamp(target + dy / (window.innerHeight * 1.3));
  // Past halfway the gesture is committed: the curtain finishes opening by itself.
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

function openAll() { auto = { from: target, t: 0 }; }

// --- The curtain becomes usable once everything has loaded and the visitor pressed Enter ---
if (RETURN) entered.then(() => { finished = true; intro.hidden = true; window.duvalWorld?.setIntro(1); window.duvalWorld?.open(); });
else entered.then(() => setTimeout(markReady, 500));
if (freeze !== null) { document.getElementById('ld').hidden = true; const w = () => (window.duvalWorld?.ready ? markReady() : setTimeout(w, 100)); w(); }
function markReady() {
  ready = true;
  root.classList.add('intro-ready');
  if (freeze !== null) target = freeze;
  // Someone opened a shared link (/ceramic-veneers/ ...): play the curtain for them and take them there.
  else if (idFromPath()) setTimeout(openAll, 350);
}

const t0 = performance.now();
function frame(now) {
  if (finished) return;
  const time = (now - t0) / 1000;
  const rm = reduced.matches;
  const world = window.duvalWorld;

  if (auto) {
    auto.t = Math.min(1, auto.t + 1 / (rm ? 1 : 150));
    target = auto.from + (1 - auto.from) * easeInOut(auto.t);
  }
  const prev = current;
  current += (target - current) * (rm || freeze !== null ? 1 : 0.07);
  if (Math.abs(target - current) < 0.0004) current = target;
  kick += (Math.min(Math.abs(current - prev) * 40, 1) - kick) * 0.06;
  mx += (mouseX - mx) * 0.04; my += (mouseY - my) * 0.04;

  const o = easeInOut(current);
  root.style.setProperty('--open', o.toFixed(4));
  curtain?.render({ time, open: o, motion: rm ? 0 : 1, kick: rm ? 0 : kick, mouseX: mx, mouseY: my });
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
  // The panels are already off screen well before the easing tail ends; hand over then, so the island never waits.
  if (current >= 0.97 && freeze === null) finish();

  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

function finish() {
  finished = true;
  window.duvalWorld?.open();
  intro.classList.add('is-gone');
  setTimeout(() => { intro.hidden = true; }, 1200);
  // Free the curtain's GPU memory once the camera has landed and the page is idle (not mid-glide).
  const c = curtain; curtain = null;
  setTimeout(() => (window.requestIdleCallback ?? setTimeout)(() => c?.dispose?.(), { timeout: 2000 }), 4500);
}
