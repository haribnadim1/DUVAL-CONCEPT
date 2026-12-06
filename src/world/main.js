import '@fontsource/cormorant-garamond/400.css';
import '@fontsource/cormorant-garamond/500.css';
import '@fontsource/cormorant-garamond/400-italic.css';
import '@fontsource-variable/albert-sans/index.css';
import './world.css';

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { CLINIC, waLink, telLink } from '../config.js';
import { R, buildTerrain, buildWater, elevation, placeOnSurface } from './planet.js';
import { PLACES } from './places.js';
import { buildProps, buildBoats, makeBoatRoutes, updateBoats } from './props.js';
import { BUILDERS, BUILDING_SCALE } from './buildings.js';
import { LOAD } from '../loading.js';

LOAD.code.done();
document.fonts.ready.then(() => LOAD.fonts.done());

const $ = (s) => document.querySelector(s);
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const params = new URLSearchParams(location.search);
// Intro mode: the page opens behind the curtain (index.html). The island waits, then glides in.
const INTRO = document.body.hasAttribute('data-intro');
let opened = !INTRO;
let introP = INTRO ? 0 : 1;
const INTRO_FAR = 92, HOME_DIST = 42;

document.querySelectorAll('[data-wa]').forEach((a) => { a.href = waLink(); a.target = '_blank'; a.rel = 'noopener'; });

// ---------- Renderer ----------
const canvas = $('#world');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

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
camera.position.set(0, 9, 44).setLength(INTRO ? INTRO_FAR : 44);

const uniforms = { uTime: { value: 0 } };

// ---------- Light ----------
scene.add(new THREE.HemisphereLight('#f4f7ff', '#d9c7a2', 0.85));
const sun = new THREE.DirectionalLight('#fff1d8', 3.1);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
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
await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0)));

world.add(buildTerrain());
world.add(buildWater(uniforms));
LOAD.terrain.done();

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
for (const p of PLACES) {
  const b = BUILDERS[p.building]();
  b.scale.setScalar(BUILDING_SCALE[p.building]);
  const g = new THREE.Group();
  g.add(b);
  if (p.building === 'pier') p.heading = seawardHeading(p.dir);
  placeOnSurface(g, p.dir, p.ground, p.heading);
  g.userData.place = p;
  b.traverse((o) => { if (o.isMesh) { o.userData.place = p; clickables.push(o); } });
  p.group = g;
  world.add(g);
}

// Pier moored boats are placed after models load.
let routes = [];
const flags = [];
const spinners = [];
world.traverse((o) => { if (o.name === 'flag') flags.push(o); if (o.name === 'smileArc') spinners.push(o); });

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
  const pts = new THREE.Points(g, m);
  pts.name = 'sparkles';
  world.add(pts);
}

// ---------- Post ----------
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.4, 0.5, 2.2);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ---------- Controls ----------
const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = false;
controls.minDistance = 17;
controls.maxDistance = 60;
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
  b.className = 'chip';
  b.type = 'button';
  b.innerHTML = `<span class="chip__dot"></span><span class="chip__n">${p.n}</span><span class="chip__name">${p.name}</span><span class="chip__sub">${p.sub}</span>`;
  b.addEventListener('click', () => focusPlace(p));
  labelsEl.appendChild(b);
  p.chip = b;
}
const navEl = $('#placeNav');
for (const p of PLACES) {
  const a = document.createElement('button');
  a.type = 'button';
  a.innerHTML = `<span>${p.n}</span> ${p.sub}`;
  a.addEventListener('click', () => focusPlace(p));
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
  const up = p.dir.clone();
  const site = up.clone().multiplyScalar(R + p.ground + 0.35);
  // Three-quarter view from the "south" of the building.
  const south = new THREE.Vector3(0, -1, 0).projectOnPlane(up);
  if (south.lengthSq() < 1e-4) south.set(0, 0, 1).projectOnPlane(up);
  south.normalize();
  const camEnd = site.clone().add(up.clone().multiplyScalar(5.6)).add(south.clone().multiplyScalar(6.6));
  // Shift the look-at point to the right so the building sits left of the panel (desktop only).
  const fwd = site.clone().sub(camEnd).normalize();
  const right = new THREE.Vector3().crossVectors(fwd, up).normalize();
  const panelShift = window.innerWidth > 900 ? 2.1 : 0;
  const mobileDrop = window.innerWidth > 900 ? 0 : 1.2;
  const targetEnd = site.clone().add(right.multiplyScalar(panelShift)).add(south.clone().multiplyScalar(-mobileDrop));
  startFly(camEnd, targetEnd, reduced ? 0.01 : 2.4);
  controls.minDistance = 3.5;
  controls.maxDistance = 14;
  openPanel(p);
}

function startFly(camEnd, targetEnd, dur) {
  fly = {
    t: 0, dur,
    fromPos: camera.position.clone(), toPos: camEnd,
    fromTarget: controls.target.clone(), toTarget: targetEnd,
  };
  controls.enabled = false;
}

function stepFly(dt) {
  if (!fly) return;
  fly.t = Math.min(1, fly.t + dt / fly.dur);
  const k = fly.t < 0.5 ? 4 * fly.t ** 3 : 1 - (-2 * fly.t + 2) ** 3 / 2;
  // Travel around the planet (never through it): slerp direction, lerp radius, lift in the middle.
  const a = fly.fromPos.clone().normalize(), b = fly.toPos.clone().normalize();
  const dir = slerpDir(a, b, k);
  const lift = Math.sin(Math.PI * k) * Math.min(12, a.angleTo(b) * 8);
  const dist = THREE.MathUtils.lerp(fly.fromPos.length(), fly.toPos.length(), k) + lift;
  camera.position.copy(dir).multiplyScalar(dist);
  controls.target.lerpVectors(fly.fromTarget, fly.toTarget, k);
  camera.lookAt(controls.target);
  if (fly.t >= 1) { fly = null; controls.enabled = true; }
}

function slerpDir(a, b, t) {
  const ang = a.angleTo(b);
  if (ang < 1e-4) return b.clone();
  const s = Math.sin(ang);
  return a.clone().multiplyScalar(Math.sin((1 - t) * ang) / s).add(b.clone().multiplyScalar(Math.sin(t * ang) / s)).normalize();
}

// ---------- Panel ----------
const panel = $('#panel');
function openPanel(p) {
  active = p;
  PLACES.forEach((q) => { q.chip.classList.toggle('is-active', q === p); q.navBtn.classList.toggle('is-active', q === p); });
  let html = `<p class="panel__eyebrow">${p.n} &mdash; ${p.sub}</p><h2>${p.title}</h2>`;
  if (p.body) html += p.body.map((t) => `<p>${t}</p>`).join('');
  if (p.list) html += `<ol class="panel__list">${p.list.map((t) => `<li>${t}</li>`).join('')}</ol>`;
  if (p.contact) {
    html += `<dl class="panel__facts">
      <dt>Visit</dt><dd>${CLINIC.address}</dd>
      <dt>Call</dt><dd><a href="${telLink()}">${CLINIC.phoneDisplay}</a></dd>
      <dt>Email</dt><dd><a href="mailto:${CLINIC.email}">${CLINIC.email}</a></dd>
      <dt>Hours</dt><dd>${CLINIC.hours}</dd>
    </dl>`;
  }
  html += `<div class="panel__actions"><a class="btn btn--gold" href="${waLink()}" target="_blank" rel="noopener">Book on WhatsApp</a><a class="link" href="${telLink()}">or call ${CLINIC.phoneDisplay}</a></div>`;
  $('#panelBody').innerHTML = html;
  panel.classList.add('is-open');
  document.body.classList.add('has-panel');
}
function closePanel() {
  active = null;
  panel.classList.remove('is-open');
  document.body.classList.remove('has-panel');
  PLACES.forEach((q) => { q.chip.classList.remove('is-active'); q.navBtn.classList.remove('is-active'); });
  controls.minDistance = 17;
  controls.maxDistance = 60;
  startFly(camera.position.clone().normalize().multiplyScalar(40), new THREE.Vector3(), reduced ? 0.01 : 1.8);
}
$('#panelClose').addEventListener('click', closePanel);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && active) closePanel(); });

// ---------- Picking ----------
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let downAt = null;
canvas.addEventListener('pointerdown', (e) => { downAt = [e.clientX, e.clientY]; });
canvas.addEventListener('pointerup', (e) => {
  if (!opened) return;
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 6) return;
  const hit = pick(e);
  if (hit) focusPlace(hit);
});
canvas.addEventListener('pointermove', (e) => { if (!opened) return; canvas.style.cursor = pick(e) ? 'pointer' : 'grab'; });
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
  composer.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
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
  composer.render();
  requestAnimationFrame(() => { LOAD.frame.done(); done(); });
});

let ready = false;
function done() {
  ready = true;
  document.body.classList.add('is-ready');
  if (params.has('place')) {
    const p = PLACES.find((q) => q.id === params.get('place'));
    if (p) focusPlace(p);
  }
}

// ---------- Loop ----------
const clock = new THREE.Clock();
const camDir = new THREE.Vector3();
let shown = 0;
function frame() {
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime;
  uniforms.uTime.value = t;

  shown += ((ready ? 1 : loaded * 0.95) - shown) * 0.08;
  if (bar) bar.style.transform = `scaleX(${shown.toFixed(3)})`;
  if (pct) pct.textContent = String(Math.round(shown * 100));
  api.progress = shown;

  // Intro dolly: far and small behind the curtain, gliding in as it opens.
  if (!opened) {
    const k = 1 - (1 - introP) ** 3;
    camera.position.setLength(THREE.MathUtils.lerp(INTRO_FAR, HOME_DIST, k));
  }

  stepFly(dt);
  if (!fly) controls.update(dt);

  // Sun follows the camera a little, from the upper left, so the visible side is always lit.
  camDir.copy(camera.position).normalize();
  const side = new THREE.Vector3().crossVectors(camDir, camera.up).normalize();
  sun.position.copy(camDir).multiplyScalar(30).add(side.multiplyScalar(-16)).add(camera.up.clone().multiplyScalar(18));

  if (!reduced) {
    clouds.children.forEach((c) => c.rotateOnAxis(c.userData.axis, c.userData.speed * dt));
    updateBoats(routes, t);
    flags.forEach((f) => { f.rotation.y = Math.sin(t * 3 + f.id) * 0.25; });
    spinners.forEach((o) => { o.rotation.y = t * 0.35; });
    const sp = world.getObjectByName('sparkles');
    if (sp) sp.rotation.y += dt * 0.01;
  } else if (routes.length && !routes.placed) { updateBoats(routes, 0); routes.placed = true; }

  // Labels: project, hide on the far side.
  for (const p of PLACES) {
    tmp.copy(p.dir).multiplyScalar(R + p.ground + 1.15).applyMatrix4(world.matrixWorld);
    const facing = p.dir.dot(camDir);
    tmp.project(camera);
    const x = (tmp.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-tmp.y * 0.5 + 0.5) * window.innerHeight;
    p.chip.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -100%)`;
    const vis = facing > 0.25 && ready && opened && (!active || active === p) && y > 76;
    p.chip.classList.toggle('is-hidden', !vis);
  }

  composer.render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Debug hook for screenshots.
const api = {
  camera, controls, focusPlace, PLACES, elevation,
  progress: 0,
  get ready() { return ready; },
  /** 0..1 while the curtain opens. */
  setIntro(p) { introP = Math.min(1, Math.max(0, p)); },
  /** Curtain fully open: hand the island to the visitor. */
  open() {
    if (opened) return;
    opened = true;
    camera.position.setLength(HOME_DIST);
    controls.enabled = true;
    document.documentElement.classList.add('is-open');
  },
};
window.duvalWorld = api;
