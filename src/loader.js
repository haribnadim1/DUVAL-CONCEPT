// Loading screen: the smile design draws itself in step with real loading progress.
import { onProgress } from './loading.js';

const el = document.getElementById('ld');
const pctEl = document.getElementById('ldPct');
const statusEl = document.getElementById('ldStatus');
const enter = document.getElementById('ldEnter');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// Drawing order: guides, ring, lips, centrals, laterals, canines, dimension line.
const paths = [...el.querySelectorAll('.ld-d:not(.ld-guide)')];
const lengths = paths.map((p) => p.getTotalLength());
paths.forEach((p, i) => { p.style.strokeDasharray = `${lengths[i]} ${lengths[i]}`; p.style.strokeDashoffset = String(lengths[i]); });

const STATUS = [
  [0, 'Preparing the drawing'],
  [0.12, 'Setting the midline'],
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

onProgress((v) => { real = v; });

function draw(p) {
  const n = paths.length;
  paths.forEach((path, i) => {
    // Each line draws in its own slice of the progress, slices overlap a little.
    const a = (i / n) * 0.92, b = a + 0.92 / n + 0.08;
    const t = Math.min(1, Math.max(0, (p - a) / (b - a)));
    path.style.strokeDashoffset = String(lengths[i] * (1 - t));
  });
  el.classList.toggle('show-labels', p > 0.9);
  const pct = Math.floor(p * 100);
  pctEl.textContent = String(pct);
  el.setAttribute('aria-valuenow', String(pct));
  let label = STATUS[0][1];
  for (const [at, s] of STATUS) if (p >= at) label = s;
  statusEl.textContent = label;
}

let last = performance.now();
function tick(now) {
  // Time-based easing, so the number keeps pace even if frames are throttled.
  const dt = Math.min(0.25, (now - last) / 1000);
  last = now;
  shown += (real - shown) * (reduced ? 1 : 1 - Math.exp(-dt * 4.5));
  if (real - shown < 0.0015) shown = real;
  draw(shown);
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
    setTimeout(() => { el.hidden = true; }, 950);
    r();
  };
  enter.addEventListener('click', go, { once: true });
}));
