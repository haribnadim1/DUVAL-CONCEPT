import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource-variable/albert-sans/index.css';
import './world.css';

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

import { CLINIC, waLink, telLink } from '../config.js';
import { R, buildTerrain, buildWater, elevation, placeOnSurface } from './planet.js';
import { PLACES, MAIN_PLACES, SERVICES, REVIEW_THEMES } from './places.js';
import { buildProps, buildBoats, makeBoatRoutes, updateBoats } from './props.js';
import { BUILDERS, BUILDING_SCALE } from './buildings.js';
import { HOUSES, HOUSE_SCALE } from './houses.js';
import { bake } from './bake.js';
import { LOAD } from '../loading.js';
import { REVIEW_VIDEOS } from '../reviews/videos.js';
import { idFromPath, pagePathFor, titleFor } from '../routes.js';

LOAD.code.done();
document.fonts.ready.then(() => LOAD.fonts.done());

const $ = (s) => document.querySelector(s);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
// Intro mode: the page opens behind the curtain (index.html). The island waits, then glides in.
const INTRO = document.body.hasAttribute('data-intro');
let opened = !INTRO;
let introP = INTRO ? 0 : 1;
// Home distance fits the whole island on any screen shape (portrait phones need the camera further back).
// Phones: the island sits in the free space between the headline and the hint at the bottom, sized to fit it
// (Safari's bars make the visible height vary from about 660 to 960 px). Measured on resize.
let phoneFit = null;
let barTop = Infinity;
function measurePhone() {
  const w = window.innerWidth, h = window.innerHeight;
  const bar = w <= 900 ? document.getElementById('placeNav')?.getBoundingClientRect() : null;
  barTop = bar?.height ? bar.top : Infinity;   // phones: the places bar along the bottom
  if (w > 900 || w / h >= 0.85) { phoneFit = null; return; }
  const top = 84;   // below the top bar
  const bottom = Number.isFinite(barTop) ? barTop - 12 : h - 92;
  const r = Math.max(110, Math.min(w * 0.46, (bottom - top) / 2));
  phoneFit = { d: (11.6 * h * 0.5) / (r * Math.tan(THREE.MathUtils.degToRad(16))), offset: (top + bottom) / 2 - h / 2 };
}
measurePhone();
let viewOff = 0, viewDirty = true;
function homeDist() {
  if (phoneFit) return phoneFit.d;
  const aspect = window.innerWidth / window.innerHeight;
  const halfV = THREE.MathUtils.degToRad(16);
  const fitW = 11.6 / (Math.tan(halfV) * aspect * 0.94);
  return Math.max(53, fitW);   // overview: the island about 70% of the screen height, so the headline and labels sit clear of it
}
const introFar = () => homeDist() * 2.1;

document.querySelectorAll('[data-wa]').forEach((a) => { a.href = waLink(); a.target = '_blank'; a.rel = 'noopener'; });

// ---------- Renderer ----------
const canvas = $('#world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
// Phones and small screens get a lighter tier; resolution also adapts to the measured frame rate.
const MOBILE = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 800;
let dpr = Math.min(window.devicePixelRatio || 1, MOBILE ? 1.5 : 1.6);
renderer.setPixelRatio(dpr);
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // PCFSoftShadowMap was removed in three r187; softness comes from shadow.radius

const scene = new THREE.Scene();
{
  // Soft sea-mist sky, lighter in the middle.
  const c = document.createElement('canvas');
  c.width = 16; c.height = 256;
  const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#dfeaec'); gr.addColorStop(0.5, '#f6f8f5'); gr.addColorStop(1, '#e8eee9');
  g.fillStyle = gr; g.fillRect(0, 0, 16, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  scene.background = tex;
}
const camera = new THREE.PerspectiveCamera(32, window.innerWidth / window.innerHeight, 0.1, 400);
camera.position.set(0, 9, 44).setLength(INTRO ? introFar() : homeDist());

const uniforms = { uTime: { value: 0 } };

// ---------- Light ----------
scene.add(new THREE.HemisphereLight('#f4f7ff', '#d9c7a2', 0.85));
const sun = new THREE.DirectionalLight('#fff1d8', 3.1);
sun.castShadow = true;
sun.shadow.mapSize.set(MOBILE ? 1024 : 2048, MOBILE ? 1024 : 2048);
renderer.shadowMap.autoUpdate = false; // updated only when the light moves (see frame loop)
sun.shadow.camera.left = -13; sun.shadow.camera.right = 13;
sun.shadow.camera.top = 13; sun.shadow.camera.bottom = -13;
sun.shadow.camera.near = 1; sun.shadow.camera.far = 60;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.03;
sun.shadow.radius = 4;
scene.add(sun, sun.target);

// ---------- World ----------
const world = new THREE.Group();
scene.add(world);

const manager = new THREE.LoadingManager();
const bar = $('#loadBar');
const pct = $('#loadPct');
let loaded = 0;
manager.onProgress = (_u, l, t) => { loaded = l / Math.max(t, 25); LOAD.models.set(loaded); };

// Let the loading screen paint before the heavy island build.
await new Promise((r) => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); setTimeout(r, 0); }); });

// The build is split into pieces with a painted frame between them, so the loading screen never freezes.
const breathe = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));
world.add(buildTerrain());
await breathe();
world.add(buildWater(uniforms));
LOAD.terrain.done();
await breathe();

// The pier points at the deepest nearby water.
function seawardHeading(dir) {
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  let best = 0, bestE = Infinity;
  for (let h = 0; h < Math.PI * 2; h += Math.PI / 36) {
    const fwd = new THREE.Vector3(Math.sin(h), 0, Math.cos(h)).applyQuaternion(q);
    let e = 0;
    for (const s of [0.1, 0.16, 0.22]) e += elevation(dir.clone().add(fwd.clone().multiplyScalar(s)).normalize());
    if (e < bestE) { bestE = e; best = h; }
  }
  return best;
}

// Buildings
const clickables = [];
let built = 0;
for (const p of PLACES) {
  if (built++ % 3 === 0) await breathe();
  const b = bake((BUILDERS[p.building] ?? HOUSES[p.building])());
  b.scale.setScalar(BUILDING_SCALE[p.building] ?? HOUSE_SCALE[p.building]);
  const g = new THREE.Group();
  g.add(b);
  if (p.building === 'pier') p.heading = seawardHeading(p.dir);
  placeOnSurface(g, p.dir, p.ground, p.heading);
  g.userData.place = p;
  // One invisible box per place for picking (cheap to raycast).
  const box = new THREE.Box3().setFromObject(b);
  const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
  const proxy = new THREE.Mesh(new THREE.BoxGeometry(size.x, size.y, size.z), new THREE.MeshBasicMaterial({ visible: false }));
  proxy.position.copy(mid);
  proxy.userData.place = p;
  b.add(proxy);
  clickables.push(proxy);
  p.group = g;
  world.add(g);
}

// Pier moored boats are placed after models load.
let routes = [];
const flags = [];
const spinners = [];
world.traverse((o) => { if (o.name === 'flag') flags.push(o); if (o.name === 'smileArc') spinners.push(o); });
const updaters = [];
world.traverse((o) => { if (typeof o.userData.update === 'function') updaters.push(o.userData.update); });

// Clouds: soft clusters orbiting the island.
const clouds = new THREE.Group();
{
  const mat = new THREE.MeshStandardMaterial({ color: '#f4f4f2', roughness: 1, flatShading: true });
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const rnd = (a, b) => a + Math.random() * (b - a);
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Group();
    const n = 3 + Math.floor(Math.random() * 4);
    for (let k = 0; k < n; k++) {
      const m = new THREE.Mesh(geo, mat);
      const s = rnd(0.25, 0.5) * (k === 0 ? 1.3 : 1);
      m.scale.set(s, s * 0.8, s);
      m.position.set((k - n / 2) * 0.32 + rnd(-0.1, 0.1), rnd(-0.05, 0.12), rnd(-0.15, 0.15));
      m.castShadow = true;
      c.add(m);
    }
    const holder = new THREE.Group();
    const d = new THREE.Vector3(rnd(-1, 1), rnd(-0.8, 1), rnd(-1, 1)).normalize();
    placeOnSurface(c, d, rnd(2.6, 3.6), rnd(0, 6.28));
    holder.add(c);
    holder.userData.axis = new THREE.Vector3(rnd(-0.2, 0.2), 1, rnd(-0.2, 0.2)).normalize();
    holder.userData.speed = rnd(0.008, 0.02);
    clouds.add(holder);
  }
  world.add(clouds);
}

// Drifting sparkles above the island (pollen / sea spray).
let sparkles;
{
  const n = 260;
  const pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const d = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 2 - 1, Math.random() * 2 - 1).normalize();
    d.multiplyScalar(R + 0.4 + Math.random() * 2.2);
    pos.set([d.x, d.y, d.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const m = new THREE.PointsMaterial({ color: '#fff6e0', size: 0.05, transparent: true, opacity: 0.7, depthWrite: false });
  sparkles = new THREE.Points(g, m);
  world.add(sparkles);
}

// ---------- Post ----------
// Lamps glow with cheap additive sprites instead of a full-screen bloom pass.
{
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'); const rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, 'rgba(255,236,196,1)'); rg.addColorStop(0.25, 'rgba(255,214,150,0.55)'); rg.addColorStop(1, 'rgba(255,214,150,0)');
  g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
  const glowMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true });
  const lamps = [];
  world.traverse((o) => { if (o.isMesh && o.material.emissiveIntensity > 4) lamps.push(o); });
  for (const l of lamps) {
    const s = new THREE.Sprite(glowMat);
    const big = l.geometry.type === 'CylinderGeometry';
    s.scale.setScalar(big ? 0.75 : 0.22);
    s.castShadow = false;
    l.add(s);
  }
}

function renderFrame() { renderer.render(scene, camera); }

// ---------- Controls ----------
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 17;
controls.maxDistance = homeDist() * 1.4;
controls.rotateSpeed = 0.55;
controls.zoomSpeed = 0.7;
controls.autoRotate = !reduced;
controls.autoRotateSpeed = 0.35;
if (INTRO) controls.enabled = false;
controls.addEventListener('start', () => { controls.autoRotate = false; cancelFly(); });

// ---------- Labels ----------
const labelsEl = $('#labels');
for (const p of PLACES) {
  const b = document.createElement('button');
  b.className = p.service ? 'chip chip--svc' : 'chip';
  b.type = 'button';
  // What the place is comes first ("Contact"); the building's island name follows, small ("The lighthouse").
  b.innerHTML = p.service
    ? `<span class="chip__dot"></span><span class="chip__name">${p.sub}</span>`
    : `<span class="chip__dot"></span><span class="chip__name">${p.sub}</span><span class="chip__sub">${p.name}</span>`;
  if (!p.service) { b.setAttribute('aria-label', `${p.sub} (${p.name})`); b.style.setProperty('--i', MAIN_PLACES.indexOf(p)); }
  b.addEventListener('click', () => go(p.id));
  // Pointing at a label lifts its building too (mouse only; touch fires pointerenter as well).
  b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') chipHover = p; });
  b.addEventListener('pointerleave', (e) => { if (e.pointerType === 'mouse' && chipHover === p) chipHover = null; });
  labelsEl.appendChild(b);
  p.chip = b;
}
const navEl = $('#placeNav');
const markEnd = () => navEl.classList.toggle('is-end', navEl.scrollLeft + navEl.clientWidth >= navEl.scrollWidth - 4);
navEl.addEventListener('scroll', markEnd, { passive: true });
addEventListener('resize', markEnd);
for (const p of MAIN_PLACES) {
  const a = document.createElement('button');
  a.type = 'button';
  a.innerHTML = `<span>${p.n}</span> ${p.sub}`;
  a.addEventListener('click', () => go(p.id));
  navEl.appendChild(a);
  p.navBtn = a;
}

// ---------- Fly-to ----------
let fly = null;
let active = null;
const tmp = new THREE.Vector3();

function cancelFly() { if (fly) { fly = null; controls.enabled = true; } }

function focusPlace(p) {
  controls.autoRotate = false;
  atHome = false;
  document.body.classList.remove('at-home');
  const up = p.dir.clone();
  const site = up.clone().multiplyScalar(R + p.ground + 0.35);
  // Three-quarter view from the "south" of the building.
  const south = new THREE.Vector3(0, -1, 0).projectOnPlane(up);
  if (south.lengthSq() < 1e-4) south.set(0, 0, 1).projectOnPlane(up);
  south.normalize();
  const far = (window.innerWidth > 900 ? 1 : 1.7) * (p.service ? 0.8 : 1); // phones step back; the small houses get a closer look
  const camEnd = site.clone().add(up.clone().multiplyScalar(5.6 * far)).add(south.clone().multiplyScalar(6.6 * far));
  // Shift the look-at point to the right so the building sits left of the panel (desktop only).
  const fwd = site.clone().sub(camEnd).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
  const panelShift = window.innerWidth > 900 ? 2.1 : 0;
  const mobileDrop = window.innerWidth > 900 ? 0 : 3.2; // aim below the building so it sits above the panel
  const targetEnd = site.clone().add(right.multiplyScalar(panelShift)).add(south.clone().multiplyScalar(mobileDrop));
  // Short hops (house to house) are quicker than flights across the island.
  const span = camera.position.angleTo(camEnd);
  const hop = !!active;   // already at a building: a short hop
  startFly(camEnd, targetEnd, reduced ? 0.01 : THREE.MathUtils.clamp((hop ? 1.2 : 1.35) + span * 1.1, hop ? 1.2 : 1.35, 2.5), up, hop);
  controls.minDistance = 3.5;
  controls.maxDistance = 14;
  openPanel(p);
}

/** Home: a low three-quarter view of the real Duval facade, no panel. */
function focusHome(dur = 2.8) {
  hidePanel();
  controls.autoRotate = false;
  const p = PLACES.find((q) => q.id === 'clinic');
  const up = p.dir.clone();
  const site = up.clone().multiplyScalar(R + p.ground + 0.45);
  const south = new THREE.Vector3(0, -1, 0).projectOnPlane(up).normalize();
  const fwd0 = south.clone().negate();
  const side = new THREE.Vector3().crossVectors(up, south).normalize();
  const phone = window.innerWidth <= 900;
  const k = phone ? 1.9 : 1;
  // Slightly off-axis so the projecting central bay and pilasters read in depth.
  const camEnd = site.clone().add(up.clone().multiplyScalar(2.1 * k)).add(south.clone().multiplyScalar(5.6 * k)).add(side.clone().multiplyScalar(-1.6 * k));
  // Desktop: building left of the headline. Phone: building below the headline.
  const target = site.clone().add(phone ? up.clone().multiplyScalar(0.9) : side.clone().multiplyScalar(1.5)).add(fwd0.multiplyScalar(0));
  startFly(camEnd, target, reduced ? 0.01 : dur, up);
  controls.minDistance = 3;
  controls.maxDistance = 12;
  atHome = true;
  document.body.classList.add('at-home');
}
let atHome = false;
document.getElementById('exploreBtn')?.addEventListener('click', () => go('island'));

const WORLD_UP = new THREE.Vector3(0, 1, 0);
// Close to the ground the camera's "up" follows the local surface, so the horizon stays level.
function setOrbitUp(up) {
  camera.up.copy(up);
  // OrbitControls caches its up axis at construction (r187: _quat/_quatInverse); keep it in step.
  controls._quat.setFromUnitVectors(camera.up, WORLD_UP);
  controls._quatInverse.copy(controls._quat).invert();
}
function startFly(camEnd, targetEnd, dur, upEnd = WORLD_UP, hop = false) {
  fly = {
    t: 0, dur, hop,
    fromPos: camera.position.clone(), toPos: camEnd,
    fromTarget: controls.target.clone(), toTarget: targetEnd,
    fromUp: camera.up.clone(), toUp: upEnd.clone(),
  };
  controls.enabled = false;
}

function stepFly(dt) {
  if (!fly) return;
  fly.t = Math.min(1, fly.t + dt / fly.dur);
  const t = fly.t;
  // Long flights ease in and out. Hops answer the key at once and glide into place.
  const k = fly.hop
    ? (1 - (1 - t) ** 4) * (t < 0.15 ? (t / 0.15) ** 2 * (3 - 2 * t / 0.15) : 1)
    : t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;
  // Travel around the planet (never through it): slerp direction, lerp radius, lift in the middle.
  const a = _fa.copy(fly.fromPos).normalize(), b = _fb.copy(fly.toPos).normalize();
  slerpDir(a, b, k, camera.position);
  const lift = Math.sin(Math.PI * k) * Math.min(12, a.angleTo(b) * 8);
  const dist = THREE.MathUtils.lerp(fly.fromPos.length(), fly.toPos.length(), k) + lift;
  camera.position.multiplyScalar(dist);
  const r0 = fly.fromTarget.length(), r1 = fly.toTarget.length();
  if (r0 > 1 && r1 > 1) {
    slerpDir(_fa.copy(fly.fromTarget).divideScalar(r0), _fb.copy(fly.toTarget).divideScalar(r1), k, controls.target);
    controls.target.multiplyScalar(THREE.MathUtils.lerp(r0, r1, k) + lift * 0.25);
  } else controls.target.lerpVectors(fly.fromTarget, fly.toTarget, k);
  camera.up.copy(fly.fromUp).lerp(fly.toUp, k).normalize();
  camera.lookAt(controls.target);
  if (fly.t >= 1) { setOrbitUp(fly.toUp); fly = null; controls.enabled = true; }
}

const _fa = new THREE.Vector3(), _fb = new THREE.Vector3(), _fc = new THREE.Vector3();
function slerpDir(a, b, t, out) {
  const ang = a.angleTo(b);
  if (ang < 1e-4) return out.copy(b);
  const s = Math.sin(ang);
  return out.copy(a).multiplyScalar(Math.sin((1 - t) * ang) / s).add(_fc.copy(b).multiplyScalar(Math.sin(t * ang) / s)).normalize();
}

// ---------- Panel ----------
const panel = $('#panel');
const byId = Object.fromEntries(PLACES.map((p) => [p.id, p]));
function openPanel(p) {
  active = p;
  PLACES.forEach((q) => { q.chip.classList.toggle('is-active', q === p); q.navBtn?.classList.toggle('is-active', q === p || (p.parent === q.id)); });
  const eyebrow = p.service ? `Treatment ${p.n} of ${String(SERVICES.length).padStart(2, '0')}` : `${p.n} &middot; ${p.sub}`;
  let html = `<p class="panel__eyebrow">${eyebrow}</p><h2>${p.title}</h2>`;
  if (p.body) html += p.body.map((t) => `<p>${t}</p>`).join('');
  if (p.hub) {
    html += `<p>Choose a treatment to visit its house on the island.</p><ol class="panel__list panel__list--go">${SERVICES.map((s) => `<li><button type="button" data-go="${s.id}">${s.sub}<i aria-hidden="true">&rarr;</i></button></li>`).join('')}</ol>`;
  }
  if (p.service) {
    const i = SERVICES.indexOf(p), next = SERVICES[(i + 1) % SERVICES.length];
    html += `<div class="panel__steps"><button type="button" class="link" data-go="treatments">All treatments</button><button type="button" class="link" data-go="${next.id}">Next: ${next.sub} &rarr;</button></div>`;
  }
  if (p.reviews) {
    const stars = '&#9733;&#9733;&#9733;&#9733;&#9733;';
    html += `<div class="rv-score"><b>${CLINIC.rating.toFixed(1)}</b><span class="rv-stars" aria-hidden="true">${stars}</span><span>${CLINIC.reviewCount} Google reviews</span></div>
      <p>What patients mention most in their reviews:</p>
      <ul class="rv-themes">${REVIEW_THEMES.map((t) => `<li>${t}</li>`).join('')}</ul>
      <p><a class="link" href="${CLINIC.reviewsUrl}" target="_blank" rel="noopener">Read every review on Google</a></p>
      <p class="panel__eyebrow rv-label">Patient videos</p>
      ${REVIEW_VIDEOS.length
        ? `<a class="rv-videos" href="${pagePathFor('reviews')}" aria-label="Watch the patient videos">${REVIEW_VIDEOS.slice(0, 3).map((v) => `<span class="rv-video"><img src="/reviews/v/${v.poster}" alt="" loading="lazy" /><span aria-hidden="true">&#9654;</span></span>`).join('')}</a>`
        : `<div class="rv-videos">${[1, 2, 3].map(() => `<div class="rv-video"><span aria-hidden="true">&#9654;</span><small>Coming soon</small></div>`).join('')}</div>`}`;
  }
  if (p.contact) {
    html += `<dl class="panel__facts">
      <dt>Visit</dt><dd>${CLINIC.address}</dd>
      <dt>Call</dt><dd><a href="${telLink()}">${CLINIC.phoneDisplay}</a></dd>
      <dt>Email</dt><dd><a href="mailto:${CLINIC.email}">${CLINIC.email}</a></dd>
      <dt>Hours</dt><dd>${CLINIC.hours}</dd>
    </dl>`;
  }
  // One main action: the full page. Booking stays one quiet line below (and in the top bar).
  html += `<a class="panel__more" href="${pagePathFor(p.id)}">View more<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8 H13 M9 4 L13 8 L9 12" /></svg></a>`;
  const wa = p.service ? waLink(`Hello Duval Clinic, I'd like to ask about ${p.sub.toLowerCase()}.`) : waLink();
  const call = p.contact ? '' : `<span aria-hidden="true">&middot;</span><a href="${telLink()}">Call ${CLINIC.phoneDisplay}</a>`;   // contact lists the number already
  html += `<p class="panel__actions"><a href="${wa}" target="_blank" rel="noopener">Book on WhatsApp</a>${call}</p>`;
  const body = $('#panelBody');
  const swap = panel.classList.contains('is-open') && !reduced;
  const token = ++panelToken;
  const fill = () => { if (token !== panelToken) return; body.innerHTML = html; panel.scrollTop = 0; body.classList.remove('is-swap'); };
  if (swap) { body.classList.add('is-swap'); setTimeout(fill, 170); } else fill();
  panel.classList.add('is-open');
  document.body.classList.add('has-panel');
  updateStep(p);
}
let panelToken = 0;

// ---------- Step between places (arrow keys, and the small arrows on screen) ----------
// Treatment houses step through the treatments; everything else through the main places.
const stepEl = $('#placeStep');
const groupFor = (p) => (p?.service ? SERVICES : MAIN_PLACES);
function updateStep(p) {
  const list = groupFor(p), i = list.indexOf(p);
  $('#stepN').textContent = `${String(i + 1).padStart(2, '0')} / ${String(list.length).padStart(2, '0')}`;
  $('#stepName').textContent = p.sub;
  stepEl.querySelector('[data-step="-1"]').setAttribute('aria-label', `Previous: ${list[(i - 1 + list.length) % list.length].sub}`);
  stepEl.querySelector('[data-step="1"]').setAttribute('aria-label', `Next: ${list[(i + 1) % list.length].sub}`);
}
function step(dir) {
  const p = byId[view];
  if (!p) { go((dir > 0 ? MAIN_PLACES[0] : MAIN_PLACES[MAIN_PLACES.length - 1]).id); return; }
  const list = groupFor(p);
  // Stepping replaces the address, so Back still leads out to where you came from.
  go(list[(list.indexOf(p) + dir + list.length) % list.length].id, { replace: true });
}
stepEl.addEventListener('click', (e) => { const b = e.target.closest('[data-step]'); if (b) step(Number(b.dataset.step)); });
window.addEventListener('keydown', (e) => {
  if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
  if (!opened || menuOpen || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
  if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
  e.preventDefault();
  step(e.key === 'ArrowRight' ? 1 : -1);
});
$('#panelBody').addEventListener('click', (e) => {
  const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go);
  // Leaving for a View-more page in this tab (a plain click, not cmd/ctrl/middle into a new tab).
  if (e.target.closest('.panel__more, .rv-videos') && e.button === 0 && !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey)) leftForPage = true;
});
/** Panel away, no camera move. */
function hidePanel() {
  active = null;
  panel.classList.remove('is-open');
  document.body.classList.remove('has-panel');
  PLACES.forEach((q) => { q.chip.classList.remove('is-active'); q.navBtn?.classList.remove('is-active'); });
}
/** The whole island from above. */
function closePanel() {
  hidePanel();
  atHome = false;
  document.body.classList.remove('at-home');
  controls.minDistance = 17;
  controls.maxDistance = homeDist() * 1.4;
  const end = camera.position.clone().normalize().multiplyScalar(homeDist());
  startFly(end, new THREE.Vector3(), reduced ? 0.01 : 1.8);
}
$('#panelClose').addEventListener('click', () => go('island'));
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menuOpen && view !== 'home' && view !== 'island') go('island'); });

// ---------- Views, addresses and the back button ----------
// A view is 'home' (the facade), 'island' (overview) or a place id. On the main site (index.html)
// every place has its own address (/ceramic-veneers/ ...) and the browser's back button works too.
const ROUTED = INTRO;
let view = null;
let stack = [];     // views in this tab's history, index = history depth
let depth = 0;

// Opening the site always starts on the whole island. Only "Back to the island" from a View-more page returns to
// its place. The address bar stays on / while exploring, so a phone reopening the tab or autocompleting the
// address never drops the visitor into whichever place they looked at last.
const fromInfo = (() => { try { const r = new URL(document.referrer); return r.origin === location.origin && r.pathname.startsWith('/info/'); } catch (e) { return false; } })();
const asked = ROUTED ? idFromPath() : params.get('place');
// Back button from a View-more page when the browser reloads the island (no page cache): the history entry still
// holds the place the visitor left, so start there.
const navType = performance.getEntriesByType('navigation')[0]?.type;
const restored = ROUTED && navType === 'back_forward' && byId[history.state?.v] ? history.state : null;
const initialView = restored?.v ?? (ROUTED && !fromInfo ? null : asked) ?? 'home';
const HOME_URL = location.pathname.startsWith('/dummy') ? '/dummy/' : '/';   // the unlinked test page keeps its own address
if (ROUTED) {
  depth = restored?.depth ?? 0;
  stack[depth] = initialView;
  history.replaceState({ v: initialView, depth }, '', HOME_URL + location.search);
}

function apply(v) {
  if (v === 'home') focusHome();
  else if (v === 'island') closePanel();
  else if (byId[v]) focusPlace(byId[v]);
}
/** Go to a view (pushes a history entry on the main site). */
function go(v, { replace = false } = {}) {
  if (!v || (v === view && !replace)) { closeMenu(); return; }
  view = v;
  apply(v);
  if (ROUTED) {
    const url = HOME_URL;
    if (replace) { stack[depth] = v; history.replaceState({ v, depth }, '', url + (depth === 0 ? location.search : '')); }
    else { stack = stack.slice(0, depth + 1); depth++; stack[depth] = v; history.pushState({ v, depth }, '', url); }
    document.title = titleFor(byId[v] ? v : null);
  }
  closeMenu();
  updateBack();
}
// Page brought back from the browser's memory. Back from a View-more page a little later: stay on the place the
// visitor left. Anything else (a phone reopening an old tab): start again on the island.
let leftForPage = false, hiddenAt = 0;
window.addEventListener('pagehide', () => { hiddenAt = Date.now(); });
window.addEventListener('pageshow', (e) => {
  if (!e.persisted) return;
  const keep = leftForPage && Date.now() - hiddenAt < 30 * 60 * 1000;
  leftForPage = false;
  if (!keep && opened && view !== 'island') go('island', { replace: true });
});
window.addEventListener('popstate', (e) => {
  const v = e.state?.v ?? idFromPath() ?? 'home';
  depth = e.state?.depth ?? 0;
  stack[depth] = v;
  view = v;
  apply(v);
  document.title = titleFor(byId[v] ? v : null);
  closeMenu();
  updateBack();
});

const backWrap = $('#backWrap');
const backBtn = $('#backBtn');
const backLabel = $('#backLabel');
const menu = $('#navMenu');
let menuOpen = false;
{
  const item = (v, label, n = '') => `<button type="button" role="menuitem" data-v="${v}"><span>${n}</span>${label}</button>`;
  menu.innerHTML = `<p class="w-menu__h">Go to</p>${item('home', 'Home', '&#8962;')}${item('island', 'Whole island', '&#9675;')}
    <p class="w-menu__h">Places</p>${MAIN_PLACES.map((p) => item(p.id, p.sub, p.n)).join('')}
    <p class="w-menu__h">Treatments</p>${SERVICES.map((p) => item(p.id, p.sub, p.n)).join('')}`;
  menu.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); });
}
function updateBack() {
  // Always "Menu": opens the list of every place (the panel's close button and the browser's Back go back).
  backWrap.classList.add('is-home');
  backLabel.textContent = 'Menu';
  backBtn.setAttribute('aria-label', 'Menu: all places');
  menu.querySelectorAll('[data-v]').forEach((b) => b.setAttribute('aria-current', String(b.dataset.v === view)));
}
function openMenu() {
  if (menuOpen) return;
  menuOpen = true;
  backWrap.classList.add('is-menu');
  backBtn.setAttribute('aria-expanded', 'true');
}
function closeMenu() {
  if (!menuOpen) return;
  menuOpen = false;
  backWrap.classList.remove('is-menu');
  backBtn.setAttribute('aria-expanded', 'false');
}
// Mouse: hover opens the menu. Touch: a long press opens it, a tap goes back.
let hoverT = 0, leaveT = 0, pressT = 0, pressed = false, longPressed = false, pressAt = null;
backWrap.addEventListener('pointerenter', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(leaveT); hoverT = setTimeout(openMenu, 90); });
backWrap.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'mouse') return; clearTimeout(hoverT); leaveT = setTimeout(closeMenu, 220); });
backBtn.addEventListener('pointerdown', (e) => {
  if (e.pointerType === 'mouse') return;
  pressed = true; longPressed = false; pressAt = [e.clientX, e.clientY];
  backBtn.classList.add('is-pressing');
  pressT = setTimeout(() => { longPressed = true; backBtn.classList.remove('is-pressing'); navigator.vibrate?.(12); openMenu(); }, 420);
});
const endPress = () => { pressed = false; clearTimeout(pressT); backBtn.classList.remove('is-pressing'); };
backBtn.addEventListener('pointermove', (e) => { if (pressed && pressAt && Math.hypot(e.clientX - pressAt[0], e.clientY - pressAt[1]) > 10) endPress(); });
backBtn.addEventListener('pointerup', endPress);
backBtn.addEventListener('pointercancel', endPress);
backBtn.addEventListener('contextmenu', (e) => e.preventDefault());
backBtn.addEventListener('click', () => {
  if (longPressed) { longPressed = false; return; }
  menuOpen ? closeMenu() : openMenu();
});
backBtn.addEventListener('keydown', (e) => { if (e.key === 'ArrowDown') { e.preventDefault(); openMenu(); menu.querySelector('[data-v]')?.focus(); } });
menu.addEventListener('keydown', (e) => {
  const items = [...menu.querySelectorAll('[data-v]')], i = items.indexOf(document.activeElement);
  if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
  if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
  if (e.key === 'Escape') { closeMenu(); backBtn.focus(); }
});
document.addEventListener('pointerdown', (e) => { if (menuOpen && !backWrap.contains(e.target)) closeMenu(); });
updateBack();

// ---------- Picking ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!opened) return;
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const hit = pick(e);
  if (hit) go(hit.id);
});
let hoverEvt = null;
let hovered = null, chipHover = null;   // building under the mouse, label under the mouse
canvas.addEventListener('pointermove', (e) => { if (opened && e.buttons === 0 && e.pointerType === 'mouse') hoverEvt = e; }, { passive: true });
canvas.addEventListener('pointerleave', () => { hovered = null; hoverEvt = null; });
function pick(e) {
  ndc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const h = ray.intersectObjects(clickables, false)[0];
  return h ? h.object.userData.place : null;
}

// ---------- Resize ----------
function resize() {
  const w = window.innerWidth, h = window.innerHeight;
  renderer.setSize(w, h);
  camera.aspect = w / h;
  measurePhone();
  viewDirty = true;
  controls.maxDistance = Math.max(controls.maxDistance, homeDist() * 1.4);
  PLACES.forEach((p) => { p.chipW = 0; p.chipH = 0; });
  camera.updateProjectionMatrix();
}
document.fonts?.ready.then(() => { measurePhone(); });
window.addEventListener('resize', resize);

// ---------- Load models, then reveal ----------
Promise.all([buildProps(manager, uniforms), buildBoats(manager)]).then(([props, boats]) => {
  world.add(props);
  routes = makeBoatRoutes(boats);
  routes.forEach((r) => world.add(r.obj));
  // Moored boats beside the pier.
  const pierPlace = PLACES.find((p) => p.id === 'abroad');
  const moor = [[boats.row, 0.13, 0.3, 1.2], [boats.speed, 0.11, -0.32, 1.0]];
  for (const [tpl, s, x, z] of moor) {
    const b = tpl.clone();
    b.scale.setScalar(s);
    b.position.set(x, -pierPlace.ground + 0.03, z);
    b.rotation.y = Math.PI / 2 + (Math.random() - 0.5) * 0.3;
    pierPlace.group.children[0].add(b);
  }
  LOAD.models.done();
  return renderer.compileAsync(scene, camera);
}).catch((err) => { console.error(err); }).then(() => {
  LOAD.compile.done();
  return warmUp();
}).then(() => {
  let fin = false; const finish = () => { if (!fin) { fin = true; LOAD.frame.done(); done(); } };
  requestAnimationFrame(finish); setTimeout(finish, 120);
});

/**
 * While the loading screen is up, draw the island once from all sides and close to the clinic, one view per frame.
 * Anything the GPU only prepares the first time it is seen (textures, shadow shaders, far-side objects) is done
 * now, so nothing has to be prepared while the curtain opens or the camera glides.
 */
function warmUp() {
  const saved = { pos: camera.position.clone(), up: camera.up.clone(), q: camera.quaternion.clone() };
  const views = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    views.push(new THREE.Vector3(Math.sin(a), 0.35 * (i % 2 ? 1 : -1), Math.cos(a)).normalize().multiplyScalar(homeDist()));
  }
  const clinic = PLACES.find((p) => p.id === 'clinic');
  views.push(clinic.dir.clone().multiplyScalar(R + 7));
  let i = 0;
  return new Promise((resolve) => {
    const next = () => {
      if (i >= views.length) {
        camera.position.copy(saved.pos); camera.up.copy(saved.up); camera.quaternion.copy(saved.q);
        renderer.shadowMap.needsUpdate = true;
        renderFrame();
        resolve();
        return;
      }
      camera.position.copy(views[i]);
      camera.lookAt(0, 0, 0);
      renderer.shadowMap.needsUpdate = true;
      renderFrame();
      LOAD.frame.set((i + 1) / (views.length + 1));
      i++;
      requestAnimationFrame(next);
    };
    requestAnimationFrame(next);
  });
}

let ready = false;
function done() {
  ready = true;
  document.body.classList.add('is-ready');
  if (!INTRO && !params.has('island')) setTimeout(() => go(initialView, { replace: true }), initialView === 'home' ? 400 : 0);
}

// ---------- Loop ----------
const timer = new THREE.Timer(); // THREE.Clock is deprecated since r183
timer.connect(document);          // pauses cleanly while the tab is hidden
const camDir = new THREE.Vector3();
const lastShadowDir = new THREE.Vector3();
let frameNo = 0, perfAcc = 0, perfN = 0, perfFrom = 0;
let shown = 0;
const _side = new THREE.Vector3(), _up = new THREE.Vector3();
function frame() {
  timer.update(); // performance.now(): a rAF timestamp can predate the timer and give negative time
  const dt = Math.min(timer.getDelta(), 0.05);
  const t = timer.getElapsed();
  uniforms.uTime.value = t;

  shown += ((ready ? 1 : loaded * 0.95) - shown) * 0.08;
  if (bar) bar.style.transform = `scaleX(${shown.toFixed(3)})`;
  if (pct) pct.textContent = String(Math.round(shown * 100));
  api.progress = shown;

  // Intro dolly: far and small behind the curtain, gliding in as it opens.
  if (!opened) {
    const k = 1 - (1 - introP) ** 3;
    camera.position.setLength(THREE.MathUtils.lerp(introFar(), homeDist(), k));
  }
  // Phones: shift the picture so the island sits below the headline (only on the overview; places use the full screen).
  {
    const goal = phoneFit && !active && !atHome ? phoneFit.offset : 0;
    let next = viewOff + (goal - viewOff) * Math.min(1, dt * 4);
    if (Math.abs(goal - next) < 0.05) next = goal;
    if (viewDirty || next !== viewOff) {
      viewOff = next; viewDirty = false;
      if (Math.abs(viewOff) > 0.05) camera.setViewOffset(window.innerWidth, window.innerHeight, 0, -viewOff, window.innerWidth, window.innerHeight);
      else camera.clearViewOffset();
    }
  }

  stepFly(dt);
  if (!fly) controls.update(dt);
  if (hoverEvt) { hovered = pick(hoverEvt); canvas.style.cursor = hovered ? 'pointer' : 'grab'; hoverEvt = null; }
  // Hover on the overview: the building grows a little from its base and its label lights up.
  const canLift = !active && !atHome && !fly;
  let lifting = false;
  for (const p of PLACES) {
    const goal = canLift && (hovered === p || chipHover === p) ? 1 : 0;
    const was = p.lift ?? 0;
    p.lift = reduced ? goal : was + (goal - was) * Math.min(dt * 10, 1);
    if (Math.abs(p.lift - goal) < 0.002) p.lift = goal;
    if (p.lift !== was) { lifting = true; p.group.scale.setScalar(1 + 0.05 * p.lift); }
    p.chip.classList.toggle('is-hover', goal === 1);
  }

  // Sun follows the camera a little, from the upper left, so the visible side is always lit.
  camDir.copy(camera.position).normalize();
  _side.crossVectors(camDir, camera.up).normalize();
  sun.position.copy(camDir).multiplyScalar(30).add(_side.multiplyScalar(-16)).add(_up.copy(camera.up).multiplyScalar(18));
  // Re-render the shadow map only when the light has moved (at most every other frame), plus a slow refresh for clouds.
  frameNo++;
  const moved = lastShadowDir.angleTo(camDir) > 0.004;
  if (((moved || lifting) && frameNo % 2 === 0) || frameNo % 12 === 0 || frameNo < 3) { renderer.shadowMap.needsUpdate = true; lastShadowDir.copy(camDir); }
  // Adaptive resolution: if frames are slow for a second, render fewer pixels.
  if (ready && opened && !fly && performance.now() > perfFrom) {
    perfAcc += dt; perfN++;
    if (perfAcc > 1.2) {
      const avg = perfAcc / perfN;
      if (avg > 0.036 && dpr > 1) { dpr = Math.max(1, dpr - 0.25); renderer.setPixelRatio(dpr); resize(); }
      perfAcc = 0; perfN = 0;
    }
  }

  if (!reduced) {
    clouds.children.forEach((c) => c.rotateOnAxis(c.userData.axis, c.userData.speed * dt));
    // Clouds that drift right in front of a close-up camera are hidden.
    clouds.children.forEach((h) => { const c = h.children[0]; c.getWorldPosition(tmp); c.visible = tmp.distanceTo(camera.position) > 9; });
    updateBoats(routes, t);
    flags.forEach((f) => { f.rotation.y = Math.sin(t * 3 + f.id) * 0.25; });
    spinners.forEach((o) => { o.rotation.y = t * 0.35; });
    updaters.forEach((fn) => fn(t));
    sparkles.rotation.y += dt * 0.01;
  } else if (routes.length && !routes.placed) { updateBoats(routes, 0); routes.placed = true; }

  // Labels: project, hide on the far side.
  const near = camera.position.length() < homeDist() * 0.72;
  const phone = innerWidth <= 900;
  const onLabels = [];
  for (const p of PLACES) {
    tmp.copy(p.dir).multiplyScalar(R + p.ground + 1.15).applyMatrix4(world.matrixWorld);
    const facing = p.dir.dot(camDir);
    tmp.project(camera);
    const x = (tmp.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-tmp.y * 0.5 + 0.5) * window.innerHeight;
    const cw = p.chipW || (p.chipW = p.chip.offsetWidth);
    const xc = Math.min(Math.max(x, cw / 2 + 8), window.innerWidth - cw / 2 - 8);   // keep the whole label on screen
    // Treatment houses are labelled once you are closer in (or browsing treatments), so the overview stays calm.
    const svcOk = !p.service || near || active?.hub || active?.service;
    const neighbour = active && active !== p && !(active.hub && p.service) && groupFor(active).includes(p);
    const free = (!active || (phone ? y < innerHeight * 0.42 : x < innerWidth - 470)) && y < barTop - 6;   // not under the panel or the places bar
    const vis = svcOk && facing > (p.service ? 0.42 : 0.25) && ready && opened && (!active || active === p || (active.hub && p.service) || neighbour) && (!atHome || p.id === 'clinic') && y > 76 && free;
    if (vis) onLabels.push({ p, xc, y, cw, rank: (active === p ? 2 : 0) + (p.service ? 0 : 1) + facing });
    else { p.chip.classList.add('is-hidden'); p.chip.classList.remove('is-near'); p.chip.style.transform = `translate3d(${xc.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`; }
    p.neighbour = !!neighbour;
  }
  // Labels must not sit on top of each other: the more important one keeps its spot, the other moves up a row
  // if that is free, else it hides until the view changes.
  onLabels.sort((a, b) => b.rank - a.rank);
  const placed = [];
  const hits = (x, y, w, h) => placed.some((q) => Math.abs(q.x - x) < (q.w + w) / 2 + 4 && Math.abs(q.y - y) < (q.h + h) / 2 + 3);
  for (const s of onLabels) {
    const h = s.p.chipH || (s.p.chipH = s.p.chip.offsetHeight || 30);
    let y = s.y;
    if (hits(s.xc, y - h / 2, s.cw, h)) y = hits(s.xc, y - h * 1.5 - 4, s.cw, h) || y - h - 4 < 76 + h ? null : y - h - 4;
    s.p.chip.classList.toggle('is-hidden', y === null);
    s.p.chip.classList.toggle('is-near', s.p.neighbour && y !== null);
    if (y === null) { s.p.chip.style.transform = `translate3d(${s.xc.toFixed(1)}px, ${s.y.toFixed(1)}px, 0) translate(-50%, -100%)`; continue; }
    placed.push({ x: s.xc, y: y - h / 2, w: s.cw, h });
    s.p.chip.style.transform = `translate3d(${s.xc.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
  }

  renderFrame();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug hook for screenshots.
// First visit only: the six place labels glow softly one after another, so it is clear they can be clicked.
// Stops at the first click, drag, wheel or key. Reduced motion: no animation.
function hintOnce() {
  try { if (reduced || localStorage.getItem('duval-hinted')) return; localStorage.setItem('duval-hinted', '1'); } catch (e) { return; }
  const ac = new AbortController();
  const stop = () => { labelsEl.classList.remove('is-hint'); ac.abort(); controls.removeEventListener('start', stop); };   // three's dispatcher has no { signal }
  setTimeout(() => labelsEl.classList.add('is-hint'), 900);
  setTimeout(stop, 9000);
  for (const type of ['pointerdown', 'wheel', 'keydown']) window.addEventListener(type, stop, { signal: ac.signal, passive: true });
  controls.addEventListener('start', stop);
}

const api = {
  camera, controls, focusPlace, PLACES, get view() { return view; }, elevation, renderer, scene,
  /** Debug: ms per frame with the GPU forced to finish (n frames). */
  bench(n = 40) {
    const gl = renderer.getContext(); const px = new Uint8Array(4);
    const t = performance.now();
    for (let i = 0; i < n; i++) { renderFrame(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); }
    return +((performance.now() - t) / n).toFixed(2);
  },
  progress: 0,
  get ready() { return ready; },
  /** 0..1 while the curtain opens. */
  setIntro(p) { introP = Math.min(1, Math.max(0, p)); },
  /** Curtain fully open: hand the island to the visitor. */
  open() {
    if (opened) return;
    opened = true;
    try { localStorage.setItem('duval-seen', '1'); } catch (e) {}   // next visit opens straight on the island
    camera.position.setLength(homeDist());
    controls.enabled = true;
    document.documentElement.classList.add('is-open');
    // Stay on the whole island (labels and headline in view). A shared link (/ceramic-veneers/ ...) still flies to its place.
    const first = initialView === 'home' ? 'island' : initialView;
    setTimeout(() => { if (!active && !fly) go(first, { replace: true }); }, 120);
    perfFrom = performance.now() + 3500;   // judge the frame rate only once things have settled
    hintOnce();
  },
  focusHome,
  go,
};
window.duvalWorld = api;
