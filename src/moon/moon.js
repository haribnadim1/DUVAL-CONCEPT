// The WhatsApp moon: a small moon in the island's sky that opens WhatsApp.
// Self-contained add-on. It only reads window.duvalWorld and adds its own mesh, label and card; nothing else
// depends on it. To remove it: delete the <script src="/src/moon/moon.js"> line in index.html (and this folder).
// The moon is pinned to the top-right of the screen (it never turns away or slides under the bottom bar).
// Its surface is drawn per pixel in the shader, like the real one: dark basalt seas, bright highlands, craters at
// four sizes (bowl, raised rim, central peak on the big ones, bright ejecta around fresh ones) and fine dusty grain.
// The WhatsApp sign (a chat bubble with a handset) is dug into the face as a rough trench: darker soil at the
// bottom, a raised lip of thrown-out dirt around it. Same brown-grey stone, no glow. Tap it: a card with the WhatsApp link.
import * as THREE from 'three';
import { CLINIC, waLink } from '../config.js';
import './moon.css';

const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Shader moon: surface colour and relief are computed per pixel from the sphere direction. */
function moonMaterial(u) {
  const mat = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMoon;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMoon = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vMoon;
uniform mat3 uNormalMat;

float mHash(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 mHash3(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float mNoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(mHash(i), mHash(i + vec3(1, 0, 0)), f.x), mix(mHash(i + vec3(0, 1, 0)), mHash(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(mHash(i + vec3(0, 0, 1)), mHash(i + vec3(1, 0, 1)), f.x), mix(mHash(i + vec3(0, 1, 1)), mHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float mFbm(vec3 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * mNoise(p); p = p * 2.03 + 1.7; a *= 0.5; } return s; }

// One size of craters: a few random cells hold one crater each. Height in moon radii; 'fresh' marks bright young ones.
float mCraters(vec3 p, float freq, float density, float seed, inout float fresh, inout float floorK) {
  vec3 q = p * freq + seed, i = floor(q), f = fract(q);
  float h = 0.0;
  for (int x = -1; x <= 1; x++) for (int y = -1; y <= 1; y++) for (int z = -1; z <= 1; z++) {
    vec3 g = vec3(float(x), float(y), float(z)), cell = i + g;
    vec3 rnd = mHash3(cell);
    if (rnd.z > density) continue;
    vec3 c = g + 0.2 + 0.6 * mHash3(cell + 17.13);
    float r = 0.22 + 0.3 * rnd.x;
    float d = length(f - c) / r;
    if (d > 1.7) continue;
    float bowl = d < 1.0 ? d * d - 1.0 : 0.0;
    float rim = 0.3 * exp(-(d - 1.0) * (d - 1.0) / 0.04);
    float peak = rnd.x > 0.75 ? 0.3 * exp(-d * d / 0.015) : 0.0;
    h += (bowl + rim + peak) * 0.22 * r / freq;
    if (rnd.y > 0.86) fresh = max(fresh, 1.0 - smoothstep(0.6, 1.7, d));
    floorK = max(floorK, 1.0 - smoothstep(0.7, 1.0, d));
  }
  return h;
}

float sdTri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c, v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
// Signed distance to the dug sign, in face units: bubble outline (circle plus tail) as a line, handset filled.
float moonGlyph(vec2 p) {
  vec2 c = vec2(0.03, 0.04);
  float disk = length(p - c) - 0.74;
  float tail = sdTri(p, vec2(-0.6, -0.3), vec2(-0.8, -0.8), vec2(-0.3, -0.62));
  float ring = abs(min(disk, tail)) - 0.08;
  vec2 q = p - c - vec2(0.02, 0.0);
  q = vec2(-0.7071 * q.x + 0.7071 * q.y, -0.7071 * q.x - 0.7071 * q.y);
  vec2 sc = vec2(sin(1.05), cos(1.05));
  vec2 qa = vec2(abs(q.x), q.y);
  float arc = ((sc.y * qa.x > sc.x * qa.y) ? length(qa - sc * 0.36) : abs(length(qa) - 0.36)) - 0.09;
  float pads = length(qa - sc * 0.36) - 0.145;
  return min(ring, min(arc, pads));
}
// Height of the surface (in moon radii) at direction p, plus what the colour needs.
float moonH(vec3 p, out float sea, out float fresh, out float floorK, out float dug, out float spoil) {
  sea = smoothstep(0.5, 0.6, mFbm(p * 1.7 + vec3(3.1, -1.2, 0.4)) + 0.12 * mFbm(p * 7.0));
  fresh = 0.0; floorK = 0.0;
  float h = mCraters(p, 2.6, 0.3, 1.0, fresh, floorK);
  h += mCraters(p, 6.0, 0.42, 7.0, fresh, floorK) * (1.0 - 0.4 * sea);
  h += mCraters(p, 14.0, 0.5, 13.0, fresh, floorK) * (1.0 - 0.5 * sea);
  h += mCraters(p, 34.0, 0.55, 29.0, fresh, floorK) * (1.0 - 0.6 * sea);
  h += (mNoise(p * 70.0) - 0.5) * 0.002;   // dusty grain
  // The sign, dug in: ragged edge, steep wall, flat dark floor, raised lip of loose dirt outside.
  float face = smoothstep(0.38, 0.62, p.z);
  float gd = moonGlyph(p.xy / 0.6) + (mNoise(p * 30.0) - 0.5) * 0.04;
  dug = face * (1.0 - smoothstep(-0.05, 0.0, gd));
  float lip = face * exp(-(gd - 0.03) * (gd - 0.03) / 0.0012);
  spoil = face * (gd > 0.0 ? exp(-gd / 0.09) : 0.0) * (0.55 + 0.45 * mNoise(p * 90.0));
  return h - dug * 0.03 + lip * 0.008;
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 mp = normalize(vMoon);
float sea, fresh, floorK, dug, spoil;
float H0 = moonH(mp, sea, fresh, floorK, dug, spoil);
// Colour: warm brown-grey highlands, darker seas, bright young craters, darker soil at the bottom of the trench.
float grain = mFbm(mp * 22.0);
vec3 high = mix(vec3(0.56, 0.5, 0.43), vec3(0.68, 0.62, 0.54), grain);
vec3 seaC = mix(vec3(0.27, 0.24, 0.21), vec3(0.34, 0.3, 0.26), grain);
vec3 alb = mix(high, seaC, sea);
alb *= 1.0 - 0.06 * floorK;
alb = mix(alb, vec3(0.8, 0.75, 0.68), fresh * 0.55);
alb = mix(alb, vec3(0.74, 0.68, 0.6), spoil * 0.45);
alb = mix(alb, vec3(0.24, 0.19, 0.15) * (0.85 + 0.3 * grain), dug);
diffuseColor.rgb = alb;`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  // Relief from the height field by finite differences along the surface (smooth at any size, no pixel steps).
  float e = max(0.0035, length(fwidth(mp)) * 0.75);
  vec3 T = normalize(abs(mp.y) < 0.99 ? cross(vec3(0.0, 1.0, 0.0), mp) : cross(vec3(1.0, 0.0, 0.0), mp));
  vec3 B = cross(mp, T);
  float a1, a2, a3, a4, a5;
  float gT = (moonH(normalize(mp + e * T), a1, a2, a3, a4, a5) - H0) / e;
  float gB = (moonH(normalize(mp + e * B), a1, a2, a3, a4, a5) - H0) / e;
  vec3 nObj = normalize(mp - gT * T - gB * B);
  normal = normalize(uNormalMat * nObj) * faceDirection;
}`)
      // Less sky fill than the island gets, so the relief reads like sunlit stone.
      .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectDiffuse *= 0.45;');
  };
  return mat;
}

const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a8.6 8.6 0 0 0-7.4 13l-1.2 4.6 4.7-1.2A8.6 8.6 0 1 0 12 3.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.2 7.8c.3 0 .6 0 .8.5l.7 1.6c.1.3 0 .5-.1.7l-.5.6c-.1.2-.2.4 0 .6a6.6 6.6 0 0 0 3.1 2.7c.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .9-.6 1.8-1.6 2-.9.2-2.2 0-4-.9a9.6 9.6 0 0 1-3.9-4.3c-.6-1.2-.6-2.3-.1-3 .4-.6.9-.8 1.2-.8Z" fill="currentColor"/></svg>';

async function main() {
  while (!window.duvalWorld) await new Promise((r) => requestAnimationFrame(r));
  const W = window.duvalWorld;
  const { scene, camera, renderer } = W;
  const canvas = renderer.domElement;
  const root = document.documentElement, body = document.body;

  const u = { uNormalMat: { value: new THREE.Matrix3() } };
  const mv = new THREE.Matrix4();
  const moon = new THREE.Mesh(new THREE.SphereGeometry(1, 96, 64), moonMaterial(u));
  moon.frustumCulled = false;
  scene.add(moon);

  // Label under the moon, in the island's label style (it joins the first-visit glow, last in line).
  const labels = document.getElementById('labels');
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'chip moon-chip is-hidden';
  chip.style.setProperty('--i', '6');
  chip.innerHTML = '<span class="chip__dot"></span><span class="chip__name">Book on WhatsApp</span>';
  labels.appendChild(chip);

  const card = document.createElement('div');
  card.className = 'moon-card';
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-label', 'Message Duval on WhatsApp');
  card.innerHTML = `
    <button class="moon-card__x" type="button" aria-label="Close">&times;</button>
    <p class="moon-card__title">Message Duval on WhatsApp</p>
    <p class="moon-card__text">Ask a question or book a visit. Prefer to call? ${CLINIC.phoneDisplay}</p>
    <a class="moon-card__btn" href="${waLink()}" target="_blank" rel="noopener">${ICON}<span>Open WhatsApp</span></a>`;
  card.inert = true;   // closed: out of tab order and screen readers
  document.body.appendChild(card);

  let cardOpen = false, hover = false, chipHover = false, shownK = 0, hoverK = 0;
  const screen = { x: 0, y: 0, r: 40 };
  const visible = () => root.classList.contains('is-open') && !body.classList.contains('has-panel') && !body.classList.contains('at-home');

  function openCard() {
    cardOpen = true;
    card.inert = false;
    card.classList.add('is-open');
    card.querySelector('.moon-card__btn').focus({ preventScroll: true });
  }
  function closeCard() { cardOpen = false; card.inert = true; card.classList.remove('is-open'); }
  card.querySelector('.moon-card__x').addEventListener('click', closeCard);
  card.querySelector('.moon-card__btn').addEventListener('click', () => setTimeout(closeCard, 300));
  chip.addEventListener('click', openCard);
  chip.addEventListener('pointerenter', () => { chipHover = true; });
  chip.addEventListener('pointerleave', () => { chipHover = false; });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && cardOpen) { closeCard(); chip.focus(); } });
  document.addEventListener('pointerdown', (e) => { if (cardOpen && !card.contains(e.target) && e.target !== chip && !overMoon(e)) closeCard(); });

  const overMoon = (e) => shownK > 0.5 && Math.hypot(e.clientX - screen.x, e.clientY - screen.y) < screen.r * 1.08;
  // Capture phase: a press on the moon never reaches the island (no drag, no building picked behind it).
  let downOn = null;
  window.addEventListener('pointerdown', (e) => {
    if (e.target !== canvas || !overMoon(e)) return;
    downOn = [e.clientX, e.clientY];
    e.stopPropagation();
  }, { capture: true });
  window.addEventListener('pointerup', (e) => {
    if (!downOn) return;
    const tap = Math.hypot(e.clientX - downOn[0], e.clientY - downOn[1]) < 10 && overMoon(e);
    downOn = null;
    e.stopPropagation();
    if (tap) cardOpen ? closeCard() : openCard();
  }, { capture: true });
  // Hovering the moon must not light up a building behind it (only when no button is held, so drags still work).
  window.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || e.target !== canvas) return;
    hover = overMoon(e);
    if (hover && e.buttons === 0) e.stopPropagation();
  }, { capture: true, passive: true });
  canvas.addEventListener('pointerleave', () => { hover = false; });

  const nav = document.querySelector('.w-nav');
  const clock = new THREE.Timer();
  const v = new THREE.Vector3(), q = new THREE.Quaternion(), e = new THREE.Euler();
  const prev = scene.onBeforeRender;
  scene.onBeforeRender = function (...args) {
    prev?.apply(this, args);
    clock.update();
    const dt = Math.min(clock.getDelta(), 0.05), t = clock.getElapsed();
    const w = innerWidth, h = innerHeight, phone = w <= 900;

    // Where on screen: top right, under the top bar.
    const r = Math.round(Math.min(Math.max(w * 0.034, 30), 50));
    const top = (nav?.getBoundingClientRect().bottom ?? 70) + (phone ? 10 : 18);
    const x = w - (phone ? 26 : 56) - r, y = top + r;
    const want = visible() ? 1 : 0;
    shownK = reduced ? want : shownK + (want - shownK) * Math.min(1, dt * 6);
    const lift = hover || chipHover || cardOpen ? 1 : 0;
    hoverK = reduced ? lift : hoverK + (lift - hoverK) * Math.min(1, dt * 9);
    const bob = reduced ? 0 : Math.sin(t * 0.9) * 3;
    Object.assign(screen, { x, y: y + bob, r: r * (1 + 0.08 * hoverK) });

    // Screen point to a point in the sky, in front of the island, at a fixed size in pixels.
    const D = Math.min(12, camera.position.length() * 0.4);
    v.set((screen.x / w) * 2 - 1, -(screen.y / h) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
    moon.position.copy(camera.position).addScaledVector(v, D);
    const worldPerPx = (2 * D * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / h;
    const size = screen.r * worldPerPx * Math.max(shownK, 0.0001);
    moon.scale.setScalar(size);
    moon.visible = shownK > 0.01;
    // Face the camera, with a slow sway so it reads as a ball, not a sticker.
    e.set(reduced ? 0 : Math.sin(t * 0.37) * 0.1, reduced ? 0 : Math.sin(t * 0.23) * 0.2, 0);
    moon.up.copy(camera.up);
    moon.lookAt(camera.position);   // face the camera itself (it sits off-axis, top right)
    moon.quaternion.multiply(q.setFromEuler(e));
    moon.updateMatrixWorld();
    u.uNormalMat.value.getNormalMatrix(mv.multiplyMatrices(camera.matrixWorldInverse, moon.matrixWorld));
    if (hover) canvas.style.cursor = 'pointer';

    // Label and card follow the moon.
    chip.classList.toggle('is-hidden', shownK < 0.6 || cardOpen);
    chip.classList.toggle('is-hover', hoverK > 0.5);
    const cw = chip.offsetWidth || 150, cx = Math.min(x, w - cw / 2 - 10);
    chip.style.transform = `translate3d(${cx.toFixed(1)}px, ${(screen.y + r + 10).toFixed(1)}px, 0) translate(-50%, 0)`;
    card.style.setProperty('--x', `${Math.max(12, w - x - r - 12).toFixed(1)}px`);
    card.style.setProperty('--y', `${(screen.y + r + 14).toFixed(1)}px`);
    if (cardOpen && shownK < 0.5) closeCard();
  };
}

main().catch((err) => console.warn('moon skipped:', err));   // a moon failure never breaks the island
