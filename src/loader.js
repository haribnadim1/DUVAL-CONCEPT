// Loading screen: real loading progress, with a glass molar and a scan ring behind it (src/glass-tooth.js).
import { onProgress } from './loading.js';

const el = document.getElementById('ld');
const pctEl = document.getElementById('ldPct');
const statusEl = document.getElementById('ldStatus');
const enter = document.getElementById('ldEnter');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('ldTooth');
let tooth = null;
// three.js arrives in the background; the tooth fades in as soon as it is ready (text and numbers show at once).
import('./glass-tooth.js').then(({ createGlassTooth }) => {
  if (el.classList.contains('is-done')) return;
  tooth = createGlassTooth(canvas);
  if (tooth) requestAnimationFrame(() => canvas.classList.add('is-on'));
}).catch(() => {});

const STATUS = [
  [0, 'Preparing your visit'],
  [0.12, 'Loading the fonts'],
  [0.3, 'Building the island'],
  [0.45, 'Planting the palms'],
  [0.7, 'Placing the clinic'],
  [0.86, 'Lighting the scene'],
  [0.995, 'Ready'],
];

let real = 0;      // true progress 0..1
let shown = 0;     // displayed, eases toward real, never ahead
let resolveReady;
export const loaded = new Promise((r) => { resolveReady = r; });
let isReady = false;
let mouseX = 0.5, mouseY = 0.5, mx = 0.5, my = 0.5;

onProgress((v) => { real = v; });
window.addEventListener('pointermove', (e) => { mouseX = e.clientX / window.innerWidth; mouseY = e.clientY / window.innerHeight; }, { passive: true });

function label(p) {
  const pct = Math.floor(p * 100);
  pctEl.textContent = String(pct);
  el.setAttribute('aria-valuenow', String(pct));
  let s = STATUS[0][1];
  for (const [at, text] of STATUS) if (p >= at) s = text;
  statusEl.textContent = s;
}

const t0 = performance.now();
let last = t0;
function tick(now) {
  // Time-based easing, so the number keeps pace even if frames are throttled.
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  shown += (real - shown) * (reduced ? 1 : 1 - Math.exp(-dt * 4.5));
  if (real - shown < 0.0015) shown = real;
  mx += (mouseX - mx) * 0.05; my += (mouseY - my) * 0.05;
  label(shown);
  tooth?.render({ time: reduced ? 0 : (now - t0) / 1000, mouseX: mx, mouseY: my });
  if (shown >= 1 && !isReady) {
    isReady = true;
    el.classList.add('is-ready');
    enter.focus({ preventScroll: true });
    resolveReady();
  }
  if (!el.classList.contains('is-done')) requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

/** Resolves when the visitor presses Enter (after everything has loaded). */
export const entered = loaded.then(() => new Promise((r) => {
  const go = () => {
    el.classList.add('is-done');
    setTimeout(() => { el.hidden = true; tooth?.dispose(); }, 950);
    r();
  };
  enter.addEventListener('click', go, { once: true });
}));
