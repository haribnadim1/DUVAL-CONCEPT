// Shared pieces for step stories: a row of front teeth, a molar with roots, gum, light effects and timing helpers.

import * as THREE from 'three';
import { crownGeometry, materials, ENAMEL, floorShadow, glowSprite } from '../tooth-parts.js';
import { molarGeometry, molarRoots, gumArch, tintY } from '../anatomy.js';

export const smooth = THREE.MathUtils.smoothstep;
/** 0 -> 1 as s goes from a to b. */
export const ramp = (s, a, b) => smooth(s, a, b);
/** 0 -> 1 -> 0: rises over a..b, falls over c..d. */
export const bump = (s, a, b, c, d) => smooth(s, a, b) * (1 - smooth(s, c, d));

export const MOLAR_ENAMEL = [[0, '#ead6ae'], [0.7, '#f3ead8'], [1.4, '#f8f3ea']];

// Six upper front teeth, from the middle out: central, lateral, canine (mirrored).
// w = width, h = ideal length, natural = how the tooth is before treatment.
export const FRONT = [
  { w: 1, h: 2.1, natural: { h: 1.92, tilt: 0.05, shift: 0.07 } },
  { w: 0.78, h: 1.78, natural: { h: 1.6, tilt: -0.08, shift: 0.02 } },
  { w: 0.86, h: 1.95, natural: { h: 1.88, tilt: 0.04, shift: 0 } },
];

/** Slots for six front teeth along the arch: { x, z, turn, side, k (0 central .. 2 canine), spec }. */
export function arch({ natural = true } = {}) {
  const slots = [];
  let x = 0;
  FRONT.forEach((t, k) => {
    for (const side of [1, -1]) {
      const cx = side * (x + t.w * 0.86 + (natural && k === 0 ? t.natural.shift : 0));
      slots.push({ x: cx, z: -0.32 * cx * cx, turn: -side * Math.atan(0.64 * Math.abs(cx)) * 1.05, side, k, spec: t });
    }
    x += t.w * 1.72;
  });
  return slots;
}

/** A row of six natural front teeth. Returns the group, the per-tooth groups and their crowns. */
export function frontRow({ material = materials.enamel(), natural = true, colors = ENAMEL } = {}) {
  const group = new THREE.Group();
  const teeth = arch({ natural }).map((slot) => {
    const g = new THREE.Group();
    g.position.set(slot.x, 0, slot.z);
    g.rotation.y = slot.turn;
    const h = natural ? slot.spec.natural.h : slot.spec.h;
    const crown = new THREE.Mesh(crownGeometry({ w: slot.spec.w, h, colors }), material);
    if (natural) crown.rotation.z = slot.side * slot.spec.natural.tilt * 0.5;
    g.add(crown);
    group.add(g);
    return { ...slot, g, crown };
  });
  return { group, teeth };
}

/** Gum along the base of a front row. */
export function frontGum(material) {
  const pts = [];
  for (let x = -4.4; x <= 4.4; x += 0.4) pts.push(new THREE.Vector3(x, 0.02, -0.32 * x * x + 0.05));
  return new THREE.Mesh(gumArch(pts, { r: 0.42, squash: 0.62 }), material);
}

/** A molar with roots as one group: { group, crown, roots }. */
export function molar({ crownMat = materials.enamel(), rootMat = materials.root(), opts = {} } = {}) {
  const crown = new THREE.Mesh(tintY(molarGeometry(opts), MOLAR_ENAMEL), crownMat);
  const roots = new THREE.Mesh(molarRoots(), rootMat);
  const group = new THREE.Group();
  group.add(crown, roots);
  return { group, crown, roots };
}

/** Soft floor shadow at height y. */
export function floor(scene, y = 0, w = 8, d = 2.6, a = 0.15) {
  const m = floorShadow(w, d, a);
  m.position.y = y;
  scene.add(m);
  return m;
}

/** A glow in the accent colour; set .material.opacity to show it. */
export function halo(scene, color, size = 3, at = [0, 0, 0]) {
  const s = glowSprite(`#${color.getHexString()}`);
  s.scale.set(size, size, 1);
  s.position.set(...at);
  scene.add(s);
  return s;
}

/** A thin ring of light (scanner), lying flat; move it along y or x to sweep. */
export function scanRing(color, radius = 1.6) {
  const m = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.025, 8, 96), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, toneMapped: false }));
  m.rotation.x = Math.PI / 2;
  return m;
}

/** A cone of light from a point downwards (curing light, X-ray beam). */
export function lightCone(color, { r = 0.9, h = 2.2 } = {}) {
  const geo = new THREE.ConeGeometry(r, h, 48, 1, true);
  geo.translate(0, -h / 2, 0);
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  return new THREE.Mesh(geo, mat);
}

/** Little sparkles that twinkle over a surface (polish, whitening). Call .update(t, amount). */
export function sparkles(scene, color, points) {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.25, 'rgba(255,255,255,0.6)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(31, 4, 2, 56); g.fillRect(4, 31, 56, 2);
  const tex = new THREE.CanvasTexture(c);
  const list = points.map((p, i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
    s.position.copy(p);
    scene.add(s);
    return { s, phase: i * 1.37 };
  });
  return {
    update(t, amount) {
      for (const { s, phase } of list) {
        const tw = Math.max(0, Math.sin(t * 2.1 + phase)) ** 3;
        s.material.opacity = amount * tw;
        const k = 0.25 + 0.35 * tw;
        s.scale.set(k, k, 1);
      }
    },
  };
}
