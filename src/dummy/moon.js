// Dummy page only (/dummy/): a small moon in the island's sky that opens WhatsApp.
// The moon is pinned to the top-right of the screen (it never turns away or slides under the bottom bar),
// has real craters in its geometry, and a chat bubble with a handset carved into its face in the shader,
// glowing green from inside. Tap or click it: a small card with the WhatsApp button opens.
import * as THREE from 'three';
import { CLINIC, waLink } from '../config.js';
import './moon.css';

const GREEN = new THREE.Color('#25d366');
const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Seeded random, so the craters are the same on every visit. */
function rand(seed) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Unit sphere with craters (bowl plus raised rim) and soft darker plains in the vertex colours. */
function moonGeometry() {
  const geo = new THREE.SphereGeometry(1, 160, 112);
  const r = rand(7);
  const craters = [];
  while (craters.length < 22) {
    const c = new THREE.Vector3(r() * 2 - 1, r() * 2 - 1, r() * 2 - 1);
    if (c.lengthSq() > 1 || c.lengthSq() < 0.05) continue;
    c.normalize();
    // Keep the carved face clear: only small craters near the front centre.
    const size = 0.06 + r() * r() * 0.22;
    if (c.z > 0.45 && Math.hypot(c.x, c.y) < 0.75) continue;
    craters.push({ c, size, depth: size * (0.12 + r() * 0.06) });
  }
  const pos = geo.attributes.position;
  const col = new Float32Array(pos.count * 3);
  const p = new THREE.Vector3();
  const base = new THREE.Color('#f1ede4'), plain = new THREE.Color('#c2bdb3'), floor = new THREE.Color('#d6d1c7');
  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i).normalize();
    let h = 0, inFloor = 0;
    for (const k of craters) {
      const x = Math.acos(Math.min(1, p.dot(k.c))) / k.size;
      if (x > 1.6) continue;
      const bowl = x < 1 ? k.depth * (x * x - 1) : 0;
      const rim = k.depth * 0.38 * Math.exp(-((x - 1) ** 2) / 0.03);
      h += bowl + rim;
      if (x < 0.9) inFloor = Math.max(inFloor, 1 - x / 0.9);
    }
    // Large soft plains (like the dark "seas") from a few low-frequency waves.
    const n = Math.sin(p.x * 3.1 + 1.3) * Math.sin(p.y * 2.7 - 0.4) + 0.6 * Math.sin(p.z * 3.7 + p.x * 1.9);
    const sea = THREE.MathUtils.smoothstep(n, 0.25, 0.9);
    h += Math.sin(p.x * 11 + p.y * 7) * Math.sin(p.z * 9 - p.y * 5) * 0.004 - sea * 0.006;
    p.multiplyScalar(1 + h);
    pos.setXYZ(i, p.x, p.y, p.z);
    tmp.copy(base).lerp(plain, sea * 0.7).lerp(floor, inFloor * 0.5);
    col.set([tmp.r, tmp.g, tmp.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  geo.computeVertexNormals();
  return geo;
}

/** Shader: carve the bubble and handset into the face (bump from a 2D shape), glow green in the groove. */
function moonMaterial(u) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.92, metalness: 0 });
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vMoon;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMoon = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
varying vec3 vMoon;
uniform float uGlow, uScale, uTime;
uniform vec3 uGreen;
float sdTri(vec2 p, vec2 a, vec2 b, vec2 c) {
  vec2 e0 = b - a, e1 = c - b, e2 = a - c, v0 = p - a, v1 = p - b, v2 = p - c;
  vec2 q0 = v0 - e0 * clamp(dot(v0, e0) / dot(e0, e0), 0.0, 1.0);
  vec2 q1 = v1 - e1 * clamp(dot(v1, e1) / dot(e1, e1), 0.0, 1.0);
  vec2 q2 = v2 - e2 * clamp(dot(v2, e2) / dot(e2, e2), 0.0, 1.0);
  float s = sign(e0.x * e2.y - e0.y * e2.x);
  vec2 d = min(min(vec2(dot(q0, q0), s * (v0.x * e0.y - v0.y * e0.x)), vec2(dot(q1, q1), s * (v1.x * e1.y - v1.y * e1.x))), vec2(dot(q2, q2), s * (v2.x * e2.y - v2.y * e2.x)));
  return -sqrt(d.x) * sign(d.y);
}
// Signed distance to the carved shape, in face units (the bubble is about 1.6 wide).
// Bubble outline: a circle with a tail at the lower left, as a stroke. Handset: a thick arc with round ends, filled.
float moonGlyph(vec2 p) {
  vec2 c = vec2(0.03, 0.04);
  float disk = length(p - c) - 0.74;
  float tail = sdTri(p, vec2(-0.6, -0.3), vec2(-0.8, -0.8), vec2(-0.3, -0.62));
  float bubble = min(disk, tail);
  float ring = abs(bubble) - 0.075;
  // Handset: arc around the lower left, opening to the upper right, ends as round pads.
  vec2 q = p - c - vec2(0.02, 0.0);
  q = vec2(-0.7071 * q.x + 0.7071 * q.y, -0.7071 * q.x - 0.7071 * q.y);   // turn so the arc's middle points along +y
  vec2 sc = vec2(sin(1.05), cos(1.05));
  vec2 qa = vec2(abs(q.x), q.y);
  float arc = ((sc.y * qa.x > sc.x * qa.y) ? length(qa - sc * 0.36) : abs(length(qa) - 0.36)) - 0.085;
  float pads = length(qa - sc * 0.36) - 0.14;
  float hand = min(arc, pads);
  return min(ring, hand);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 mp = normalize(vMoon);
float face = smoothstep(0.35, 0.62, mp.z);
float gd = moonGlyph(mp.xy / 0.6);
float bevel = 0.07;
float carve = face * (1.0 - smoothstep(-bevel, 0.0, gd));     // 1 in the groove, soft bevel at the edge
float lineAA = fwidth(gd) * 1.2;
float inside = face * (1.0 - smoothstep(-lineAA - 0.035, lineAA - 0.035, gd));   // glow only at the groove floor, the bevel stays stone
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.1, 0.3, 0.19), 0.75 * carve);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{
  float H = -carve * 0.04 * uScale;
  vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
  vec2 dH = vec2(dFdx(H) / max(length(sx), 1e-6), dFdy(H) / max(length(sy), 1e-6));
  vec3 vSX = normalize(sx), vSY = normalize(sy);
  vec3 R1 = cross(vSY, normal), R2 = cross(normal, vSX);
  float det = dot(vSX, R1) * faceDirection;
  vec3 grad = sign(det) * (dH.x * R1 + dH.y * R2) * 0.6;
  normal = normalize(abs(det) * normal - grad);
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float pulse = 0.88 + 0.12 * sin(uTime * 1.6);
totalEmissiveRadiance += uGreen * inside * uGlow * pulse;`);
  };
  return mat;
}

/** Soft green halo behind the moon. */
function haloSprite() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, 'rgba(37,211,102,0.55)'); gr.addColorStop(0.42, 'rgba(37,211,102,0.22)'); gr.addColorStop(1, 'rgba(37,211,102,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.frustumCulled = false;
  return s;
}

const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.2a8.6 8.6 0 0 0-7.4 13l-1.2 4.6 4.7-1.2A8.6 8.6 0 1 0 12 3.2Z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><path d="M9.2 7.8c.3 0 .6 0 .8.5l.7 1.6c.1.3 0 .5-.1.7l-.5.6c-.1.2-.2.4 0 .6a6.6 6.6 0 0 0 3.1 2.7c.2.1.4.1.6-.1l.7-.8c.2-.2.4-.2.6-.1l1.6.8c.3.1.4.3.4.5 0 .9-.6 1.8-1.6 2-.9.2-2.2 0-4-.9a9.6 9.6 0 0 1-3.9-4.3c-.6-1.2-.6-2.3-.1-3 .4-.6.9-.8 1.2-.8Z" fill="currentColor"/></svg>';

async function main() {
  while (!window.duvalWorld) await new Promise((r) => requestAnimationFrame(r));
  const W = window.duvalWorld;
  const { scene, camera, renderer } = W;
  const canvas = renderer.domElement;
  const root = document.documentElement, body = document.body;

  const u = { uGlow: { value: 1.1 }, uScale: { value: 1 }, uTime: { value: 0 }, uGreen: { value: GREEN.clone() } };
  const moon = new THREE.Mesh(moonGeometry(), moonMaterial(u));
  moon.frustumCulled = false;
  const halo = haloSprite();
  scene.add(halo, moon);

  // Label under the moon, in the island's label style (it joins the first-visit glow, last in line).
  const labels = document.getElementById('labels');
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'chip moon-chip is-hidden';
  chip.style.setProperty('--i', '6');
  chip.innerHTML = '<span class="chip__dot moon-chip__dot"></span><span class="chip__name">Book on WhatsApp</span>';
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
    moon.visible = halo.visible = shownK > 0.01;
    // Face the camera, with a slow sway so it reads as a ball, not a sticker.
    e.set(reduced ? 0 : Math.sin(t * 0.37) * 0.1, reduced ? 0 : Math.sin(t * 0.23) * 0.2, 0);
    moon.up.copy(camera.up);
    moon.lookAt(camera.position);   // face the camera itself (it sits off-axis, top right)
    moon.quaternion.multiply(q.setFromEuler(e));
    moon.updateMatrixWorld();
    halo.position.copy(moon.position).addScaledVector(v, size * 1.6);   // just behind the moon
    halo.scale.setScalar(size * (2.5 + 0.5 * hoverK));
    halo.material.opacity = 0.55 + 0.45 * hoverK;
    halo.updateMatrixWorld();
    u.uGlow.value = 0.75 + 1.1 * hoverK;
    u.uScale.value = size;
    u.uTime.value = t;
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

main();
