// Loading screen: a glass molar fills with pearl liquid from the roots up, in step with real loading progress.
import { onProgress } from './loading.js';
import { createToothLoader } from './tooth-loader.js';

const el = document.getElementById('ld');
const pctEl = document.getElementById('ldPct');
const statusEl = document.getElementById('ldStatus');
const enter = document.getElementById('ldEnter');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const tooth = createToothLoader(document.getElementById('ldTooth'));
const debugFill = new URLSearchParams(location.search).get('fill'); // ?fill=0.4 freezes the liquid for screenshots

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
let mouseX = 0.5, mouseY = 0.5, mx = 0.5, my = 0.5, slosh = 0;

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
  const prev = shown;
  shown += (real - shown) * (reduced ? 1 : 1 - Math.exp(-dt * 4.5));
  if (real - shown < 0.0015) shown = real;
  // The liquid sloshes a little more while it is rising.
  slosh += (Math.min((shown - prev) / Math.max(dt, 0.001) * 0.8, 1) - slosh) * Math.min(1, dt * 3);
  mx += (mouseX - mx) * 0.05; my += (mouseY - my) * 0.05;
  label(shown);
  tooth?.render({ time: reduced ? 0 : (now - t0) / 1000, fill: debugFill !== null ? +debugFill : shown, slosh: reduced ? 0 : slosh, mouseX: mx, mouseY: my });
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
