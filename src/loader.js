// Loading screen: a glass molar with a scan ring (src/glass-tooth.js) and a count that climbs slowly and evenly.
// The count follows its own calm timeline, but it never reaches 100 until everything has really loaded
// (island built, models in, shaders compiled, every view drawn once), so nothing loads after Enter.
import { onProgress } from './loading.js';

const el = document.getElementById('ld');
const pctEl = document.getElementById('ldPct');
const statusEl = document.getElementById('ldStatus');
const enter = document.getElementById('ldEnter');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const canvas = document.getElementById('ldTooth');
// Back from an info page: the loading screen is only a quiet veil, and it lifts by itself once the island is ready.
const RETURN = document.documentElement.classList.contains('is-return');
let tooth = null;
// three.js arrives in the background; the tooth fades in as soon as it is ready (text and numbers show at once).
if (!RETURN) import('./glass-tooth.js').then(({ createGlassTooth }) => {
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

const DURATION = 5.2;   // seconds the count takes from 0 to 100 when loading is quick
const MAX_SPEED = 0.32; // most the count may climb per second (so it never races)
let real = 0;           // true progress 0..1
let shown = 0;          // displayed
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
  // Time-based, so the count keeps its pace even if frames are throttled.
  const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));   // a frame stamp can predate t0
  last = now;
  const u = Math.min(1, Math.max(0, (now - t0) / 1000 / DURATION));
  const pace = 0.5 - 0.5 * Math.cos(Math.PI * u);          // soft start, soft finish
  // While loading is still going, hold just short of the end and creep with the real work.
  const limit = real >= 1 ? 1 : 0.9 + 0.08 * real;
  const goal = reduced || RETURN ? (real >= 1 ? 1 : real) : Math.min(pace, limit);
  if (reduced || RETURN) shown = goal;
  else if (goal > shown) shown = Math.min(goal, shown + Math.max(0.02, (goal - shown) * 3) * dt, shown + MAX_SPEED * dt);
  if (goal >= 1 && 1 - shown < 0.002) shown = 1;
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
  if (RETURN) go();
  else enter.addEventListener('click', go, { once: true });
}));
