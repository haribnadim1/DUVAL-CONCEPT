import * as THREE from 'three';
import { M, box, cyl } from './buildings.js';
import { bake } from './bake.js';

// One house per service the clinic offers. Same family as the other buildings (white plaster, navy,
// gold, warm wood), each with a shape that hints at the treatment. Built facing +Z, ground at y = 0,
// about 1.4 units across. Static parts are baked into a few meshes; animated parts stay separate.

const H = {
  white: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.62, emissive: '#ffffff', emissiveIntensity: 0.05 }),
  sand: new THREE.MeshStandardMaterial({ color: '#efe4cf', roughness: 0.9 }),
  porcelain: new THREE.MeshStandardMaterial({ color: '#fbfaf6', roughness: 0.22, metalness: 0.05 }),
  leaf: new THREE.MeshStandardMaterial({ color: '#5e9b4c', roughness: 0.9, flatShading: true }),
  leafDark: new THREE.MeshStandardMaterial({ color: '#467f3e', roughness: 0.9, flatShading: true }),
  bark: new THREE.MeshStandardMaterial({ color: '#8f6440', roughness: 0.95, flatShading: true }),
  blue: new THREE.MeshStandardMaterial({ color: '#2b5d86', roughness: 0.45 }),
  pot: new THREE.MeshStandardMaterial({ color: '#c98f6b', roughness: 0.85 }),
  water: new THREE.MeshStandardMaterial({ color: '#7fd8e0', roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.85 }),
  spray: new THREE.MeshStandardMaterial({ color: '#dff7fa', roughness: 0.1, transparent: true, opacity: 0.7, emissive: '#bff0f5', emissiveIntensity: 0.4 }),
  bubble: new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.05, transparent: true, opacity: 0.55, emissive: '#e6fbff', emissiveIntensity: 0.3 }),
  sparkle: new THREE.MeshStandardMaterial({ color: '#f6e4b8', roughness: 0.25, metalness: 0.6, emissive: '#ffe3a1', emissiveIntensity: 1.2 }),
};

const sphere = (r, mat, x, y, z, ws = 16, hs = 12) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, ws, hs), mat); m.position.set(x, y, z); return m; };
const dome = (r, mat, x, y, z, seg = 24) => { const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.ceil(seg / 2), 0, Math.PI * 2, 0, Math.PI / 2), mat); m.position.set(x, y, z); return m; };

/** Navy board with gold serif lettering (redrawn once the brand font has loaded). */
function signTex(text) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 144;
  const g = c.getContext('2d');
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  const draw = () => {
    g.fillStyle = '#0b2236'; g.fillRect(0, 0, 512, 144);
    g.strokeStyle = 'rgba(217,196,160,.6)'; g.lineWidth = 3; g.strokeRect(10, 10, 492, 124);
    g.fillStyle = '#ecd9b3'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 70;
    do { g.font = `500 ${size}px "Cormorant Garamond", Georgia, serif`; size -= 4; } while (g.measureText(text).width > 440 && size > 30);
    g.fillText(text, 256, 78);
    t.needsUpdate = true;
  };
  draw();
  document.fonts?.ready.then(draw);
  return t;
}
function sign(g, text, x, z, rot = 0) {
  const s = new THREE.Group();
  s.position.set(x, 0.08, z);
  s.rotation.y = rot;
  s.add(cyl(0.012, 0.012, 0.22, M.woodDark, -0.17, 0, 0, 6), cyl(0.012, 0.012, 0.22, M.woodDark, 0.17, 0, 0, 6));
  s.add(box(0.42, 0.13, 0.02, M.navy, 0, 0.12, 0, 0.006));
  const tex = signTex(text);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.112), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.6, emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 0.25 }));
  face.position.set(0, 0.185, 0.011);
  s.add(face);
  g.add(s);
}
function lamp(g, x, z, h = 0.42) {
  g.add(cyl(0.01, 0.014, h, M.navy, x, 0.08, z, 6));
  g.add(cyl(0.035, 0.03, 0.012, M.gold, x, 0.08 + h, z, 10));
  const l = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 8), M.lamp);
  l.position.set(x, 0.12 + h, z);
  g.add(l);
}
function shrub(g, x, z, s = 1, y = 0.08) {
  const k = new THREE.IcosahedronGeometry(1, 0);
  const a = new THREE.Mesh(k, H.leaf); a.scale.setScalar(0.09 * s); a.position.set(x, y + 0.07 * s, z);
  const b = new THREE.Mesh(k, H.leafDark); b.scale.setScalar(0.065 * s); b.position.set(x + 0.07 * s, y + 0.05 * s, z + 0.03 * s); b.rotation.y = 1;
  g.add(a, b);
}
function planter(g, x, z) {
  g.add(cyl(0.07, 0.055, 0.09, H.pot, x, 0.08, z, 10));
  shrub(g, x, z, 0.9, 0.15);
}
function plinth(g, w, d, mat = M.stone) {
  g.add(box(w, 0.08, d, mat, 0, 0, 0, 0.03));
  // a short path of stepping stones to the front edge
  for (let i = 0; i < 3; i++) g.add(box(0.2, 0.02, 0.1, M.plasterWarm, 0, 0.08, d / 2 - 0.07 - i * 0.16, 0.01));
}
/** Pitched roof: white gable wall plus two navy roof slabs and a gold ridge, centred on (x, y, z). */
function gable(g, w, d, rise, x, y, z, roofMat = M.navy, wallMat = M.plaster) {
  const shape = new THREE.Shape();
  shape.moveTo(-w / 2, 0); shape.lineTo(w / 2, 0); shape.lineTo(0, rise); shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false });
  geo.translate(0, 0, -d / 2);
  const wall = new THREE.Mesh(geo, wallMat);
  wall.position.set(x, y, z);
  g.add(wall);
  const half = Math.hypot(w / 2, rise) + 0.07;
  const ang = Math.atan2(rise, w / 2);
  for (const sx of [-1, 1]) {
    const slab = new THREE.Mesh(new THREE.BoxGeometry(half, 0.04, d + 0.12), roofMat);
    slab.position.set(x + sx * (w / 4 + 0.012), y + rise / 2 + 0.03, z);
    slab.rotation.z = -sx * ang;
    g.add(slab);
  }
  const ridge = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, d + 0.14, 8), M.gold);
  ridge.rotation.x = Math.PI / 2;
  ridge.position.set(x, y + rise + 0.045, z);
  g.add(ridge);
}
/** Arched opening: a slab with a round top, flush against a wall facing +Z. */
function arch(g, w, h, mat, x, y, z) {
  g.add(box(w, h - w / 2, 0.025, mat, x, y, z, 0));
  const top = new THREE.Mesh(new THREE.CylinderGeometry(w / 2, w / 2, 0.025, 20, 1, false, 0, Math.PI), mat);
  top.rotation.set(Math.PI / 2, 0, Math.PI / 2);
  top.rotation.order = 'ZXY';
  top.position.set(x, y + h - w / 2, z);
  g.add(top);
}

/* ------------------------------------------------------------------ 01 consultation */
function consultation() {
  const g = new THREE.Group();
  plinth(g, 1.5, 1.3);
  g.add(box(1.0, 0.6, 0.66, M.plaster, 0, 0.08, -0.26, 0.03));
  g.add(box(1.06, 0.06, 0.72, M.plasterWarm, 0, 0.68, -0.26, 0.015));
  arch(g, 0.22, 0.36, M.navy, 0, 0.08, 0.075);
  for (const sx of [-1, 1]) {
    arch(g, 0.18, 0.26, M.glass, sx * 0.3, 0.24, 0.075);
    g.add(box(0.24, 0.02, 0.05, M.gold, sx * 0.3, 0.22, 0.09, 0));
  }
  // pergola over the terrace
  for (const sx of [-1, 1]) for (const z of [0.14, 0.56]) g.add(cyl(0.022, 0.022, 0.5, M.wood, sx * 0.58, 0.08, z, 8));
  for (const z of [0.14, 0.56]) g.add(box(1.26, 0.035, 0.05, M.woodDark, 0, 0.58, z, 0.008));
  for (let i = 0; i < 7; i++) g.add(box(0.035, 0.03, 0.54, M.wood, -0.54 + i * 0.18, 0.615, 0.35, 0.006));
  // two armchairs turned towards each other, a low table with two cups
  for (const sx of [-1, 1]) {
    const c = new THREE.Group();
    c.position.set(sx * 0.24, 0.08, 0.36);
    c.rotation.y = sx * -1.1;
    c.add(box(0.17, 0.07, 0.16, M.plaster, 0, 0, 0, 0.02));
    c.add(box(0.15, 0.025, 0.14, M.navy, 0, 0.07, 0.005, 0.01));
    c.add(box(0.17, 0.14, 0.035, M.plaster, 0, 0.07, -0.07, 0.015));
    for (const ax of [-1, 1]) c.add(box(0.025, 0.05, 0.15, M.plaster, ax * 0.085, 0.07, 0, 0.008));
    g.add(c);
  }
  g.add(cyl(0.012, 0.02, 0.11, M.navy, 0, 0.08, 0.36, 8));
  g.add(cyl(0.08, 0.08, 0.018, M.gold, 0, 0.19, 0.36, 20));
  g.add(cyl(0.014, 0.012, 0.022, M.plaster, -0.03, 0.208, 0.35, 10), cyl(0.014, 0.012, 0.022, M.plaster, 0.035, 0.208, 0.38, 10));
  shrub(g, -0.62, -0.05, 1.2); shrub(g, 0.64, -0.1, 1);
  lamp(g, 0.64, 0.6);
  sign(g, 'Consultation', -0.42, 0.66, 0.15);
  return bake(g);
}

/* ------------------------------------------------------------------ 02 x-ray */
function xrayTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 352;
  const x = c.getContext('2d');
  const bg = x.createRadialGradient(256, 170, 20, 256, 176, 320);
  bg.addColorStop(0, '#16344a'); bg.addColorStop(1, '#050f19');
  x.fillStyle = bg; x.fillRect(0, 0, 512, 352);
  x.strokeStyle = 'rgba(143,227,242,0.08)'; x.lineWidth = 1;
  for (let i = 16; i < 512; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 352); x.stroke(); }
  for (let i = 16; i < 352; i += 32) { x.beginPath(); x.moveTo(0, i); x.lineTo(512, i); x.stroke(); }
  // a molar: crown, two roots, the pulp inside
  const tooth = new Path2D('M196 70 C 170 70 156 96 160 130 C 163 158 172 176 178 196 C 186 226 182 268 196 296 C 204 312 220 306 222 284 C 226 252 232 228 256 226 C 280 228 286 252 290 284 C 292 306 308 312 316 296 C 330 268 326 226 334 196 C 340 176 349 158 352 130 C 356 96 342 70 316 70 C 296 70 284 84 256 84 C 228 84 216 70 196 70 Z');
  x.save();
  x.shadowColor = 'rgba(200,245,255,0.8)'; x.shadowBlur = 26;
  const tg = x.createLinearGradient(0, 70, 0, 300);
  tg.addColorStop(0, 'rgba(240,252,255,0.95)'); tg.addColorStop(0.5, 'rgba(190,232,242,0.75)'); tg.addColorStop(1, 'rgba(150,210,226,0.45)');
  x.fillStyle = tg; x.fill(tooth);
  x.restore();
  x.fillStyle = 'rgba(20,52,72,0.7)';
  x.fill(new Path2D('M226 120 C 226 104 286 104 286 120 C 286 150 276 170 270 196 C 266 216 262 250 258 270 L 254 270 C 250 250 246 216 242 196 C 236 170 226 150 226 120 Z'));
  x.fillStyle = 'rgba(143,227,242,0.75)'; x.font = '600 20px Arial, sans-serif'; x.textAlign = 'left';
  x.fillText('X-RAY', 24, 36);
  x.fillText('L 36', 440, 330);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function xray() {
  const g = new THREE.Group();
  plinth(g, 1.4, 1.25);
  g.add(box(1.1, 0.68, 0.74, M.plaster, 0, 0.08, -0.2, 0.04));
  g.add(box(1.14, 0.05, 0.78, M.navy, 0, 0.76, -0.2, 0.015));
  // the lightbox window with a glowing X-ray
  g.add(box(0.66, 0.46, 0.04, M.navy, 0.13, 0.2, 0.17, 0.01));
  const tex = xrayTexture();
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.41), new THREE.MeshStandardMaterial({ color: '#000000', emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: 1.1, roughness: 0.4 }));
  screen.position.set(0.13, 0.43, 0.193);
  g.add(screen);
  g.add(box(0.7, 0.025, 0.07, M.gold, 0.13, 0.18, 0.18, 0));
  arch(g, 0.2, 0.36, M.navy, -0.36, 0.08, 0.175);
  // vertical fins on the side, a small roof room and a dish
  for (let i = 0; i < 4; i++) g.add(box(0.03, 0.6, 0.08, M.navy, 0.57, 0.1, -0.5 + i * 0.18, 0.006));
  g.add(box(0.32, 0.16, 0.3, M.plasterWarm, -0.25, 0.81, -0.32, 0.02));
  g.add(cyl(0.012, 0.012, 0.12, M.navy, 0.27, 0.81, -0.32, 6));
  const dish = dome(0.11, M.gold, 0.27, 0.95, -0.32, 20);
  dish.rotation.set(Math.PI * 0.8, 0, 0.2);
  g.add(dish);
  planter(g, -0.6, 0.25); planter(g, 0.6, 0.3);
  lamp(g, -0.62, 0.55);
  sign(g, 'X-ray', 0.42, 0.62, -0.12);
  return bake(g);
}

/* ------------------------------------------------------------------ 03 ceramic veneers */
function veneers() {
  const g = new THREE.Group();
  plinth(g, 1.5, 1.3);
  g.add(box(1.05, 0.56, 0.68, M.plaster, 0, 0.08, -0.22, 0.02));
  gable(g, 1.05, 0.68, 0.3, 0, 0.64, -0.22);
  // three tall arched windows, the middle one a door
  arch(g, 0.18, 0.4, M.glass, -0.3, 0.16, 0.125);
  arch(g, 0.18, 0.4, M.glass, 0.3, 0.16, 0.125);
  arch(g, 0.2, 0.46, M.navy, 0, 0.08, 0.125);
  g.add(box(1.07, 0.03, 0.05, M.gold, 0, 0.58, 0.13, 0));
  // the kiln chimney
  g.add(cyl(0.085, 0.12, 0.62, M.stone, 0.36, 0.56, -0.4, 14));
  g.add(cyl(0.1, 0.1, 0.035, M.gold, 0.36, 1.17, -0.4, 14));
  // a display table of porcelain veneers by the door
  g.add(box(0.46, 0.03, 0.15, M.wood, -0.38, 0.2, 0.42, 0.006));
  for (const sx of [-1, 1]) g.add(box(0.025, 0.12, 0.12, M.woodDark, -0.38 + sx * 0.2, 0.08, 0.42, 0));
  for (let i = 0; i < 5; i++) {
    const v = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.03, 4, 10), H.porcelain);
    v.scale.set(1, 1, 0.45);
    v.position.set(-0.54 + i * 0.08, 0.27, 0.42);
    v.rotation.x = -0.25;
    g.add(v);
  }
  planter(g, 0.6, 0.2);
  shrub(g, -0.66, -0.3, 1.1);
  lamp(g, 0.62, 0.58);
  sign(g, 'Ceramic veneers', 0.22, 0.66, -0.08);
  return bake(g);
}

/* ------------------------------------------------------------------ 04 root canal */
function rootcanal() {
  const g = new THREE.Group();
  g.add(cyl(0.74, 0.8, 0.08, M.stone, 0, 0, 0, 36));
  for (let i = 0; i < 3; i++) g.add(box(0.2, 0.02, 0.1, M.plasterWarm, 0.18, 0.08, 0.72 - i * 0.16, 0.01));
  // an old tree whose roots spread over the plinth into the ground
  const tx = -0.3, tz = -0.22;
  g.add(cyl(0.1, 0.16, 0.95, H.bark, tx, 0.06, tz, 9));
  const canopy = [[0, 1.12, 0, 0.36], [0.24, 1.0, 0.08, 0.26], [-0.22, 1.02, -0.06, 0.27], [0.04, 1.32, -0.04, 0.24]];
  canopy.forEach(([x, y, z, r], i) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), i % 2 ? H.leafDark : H.leaf); c.position.set(tx + x, y, tz + z); g.add(c); });
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.4;
    const len = 0.42 + (i % 3) * 0.1;
    const pts = [
      new THREE.Vector3(tx + Math.cos(a) * 0.08, 0.3, tz + Math.sin(a) * 0.08),
      new THREE.Vector3(tx + Math.cos(a) * 0.2, 0.13, tz + Math.sin(a) * 0.2),
      new THREE.Vector3(tx + Math.cos(a) * len * 0.75, 0.09, tz + Math.sin(a + 0.15) * len * 0.75),
      new THREE.Vector3(tx + Math.cos(a) * len, -0.03, tz + Math.sin(a + 0.25) * len),
    ];
    g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.03 - (i % 2) * 0.006, 6), H.bark));
  }
  // a round cottage beside the tree
  const cx = 0.24, cz = 0.12;
  g.add(cyl(0.3, 0.32, 0.4, M.plaster, cx, 0.08, cz, 28));
  g.add(cyl(0.33, 0.33, 0.03, M.gold, cx, 0.48, cz, 28));
  g.add(cyl(0.0, 0.42, 0.34, M.navy, cx, 0.51, cz, 28));
  g.add(sphere(0.03, M.gold, cx, 0.88, cz));
  arch(g, 0.14, 0.26, M.navy, cx, 0.08, cz + 0.315);
  const win = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 16), M.glass);
  win.rotation.z = Math.PI / 2;
  win.position.set(cx + 0.3, 0.32, cz);
  g.add(win);
  shrub(g, 0.55, -0.3, 1.1); shrub(g, -0.62, 0.3, 0.9);
  lamp(g, -0.05, 0.52);
  sign(g, 'Root canal', 0.42, 0.62, -0.2);
  return bake(g);
}

/* ------------------------------------------------------------------ 05 fillings */
function fillings() {
  const g = new THREE.Group();
  plinth(g, 1.5, 1.3);
  g.add(box(0.92, 0.5, 0.66, H.sand, -0.12, 0.08, -0.24, 0.02));
  gable(g, 0.92, 0.66, 0.28, -0.12, 0.58, -0.24, M.navy, H.sand);
  g.add(box(0.12, 0.24, 0.12, M.stone, -0.36, 0.75, -0.38, 0.01));
  // big workshop doors with gold handles, one small window
  g.add(box(0.38, 0.34, 0.03, M.wood, -0.12, 0.08, 0.09, 0.008));
  g.add(box(0.012, 0.34, 0.035, M.woodDark, -0.12, 0.08, 0.095, 0));
  for (const sx of [-1, 1]) g.add(cyl(0.008, 0.008, 0.06, M.gold, -0.12 + sx * 0.03, 0.24, 0.115, 6));
  g.add(box(0.16, 0.14, 0.025, M.glass, 0.24, 0.28, 0.09, 0.005));
  // awning over the workbench
  const aw = box(0.46, 0.025, 0.34, M.navy, 0.56, 0.5, -0.02, 0.008);
  aw.rotation.x = 0.25;
  g.add(aw);
  for (const sx of [-1, 1]) g.add(cyl(0.012, 0.012, 0.42, M.woodDark, 0.56 + sx * 0.2, 0.08, 0.14, 6));
  g.add(box(0.42, 0.03, 0.16, M.wood, 0.56, 0.22, 0.02, 0.006));
  for (const sx of [-1, 1]) g.add(box(0.025, 0.14, 0.13, M.woodDark, 0.56 + sx * 0.18, 0.08, 0.02, 0));
  // on the bench: a tooth model with a gold filling, and a small toolbox
  g.add(sphere(0.045, H.porcelain, 0.5, 0.29, 0.02, 12, 10));
  g.add(sphere(0.016, M.gold, 0.5, 0.33, 0.03, 8, 6));
  g.add(box(0.1, 0.05, 0.06, M.navy, 0.64, 0.25, 0.0, 0.006));
  // crates
  g.add(box(0.15, 0.15, 0.15, M.wood, -0.6, 0.08, 0.32, 0.01));
  g.add(box(0.11, 0.11, 0.11, M.woodDark, -0.6, 0.23, 0.32, 0.008));
  planter(g, 0.62, 0.48);
  lamp(g, -0.62, 0.58);
  sign(g, 'Fillings', -0.3, 0.66, 0.1);
  return bake(g);
}

/* ------------------------------------------------------------------ 06 cleaning */
function cleaning() {
  const g = new THREE.Group();
  g.add(box(1.45, 0.08, 1.45, M.stone, 0, 0, 0, 0.03));
  // a small domed bath pavilion behind a fountain courtyard
  const pz = -0.32;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) g.add(box(0.12, 0.46, 0.12, M.plaster, sx * 0.34, 0.08, pz + sz * 0.26, 0.015));
  g.add(box(0.84, 0.07, 0.66, M.plaster, 0, 0.54, pz, 0.015));
  g.add(box(0.6, 0.32, 0.42, M.plasterWarm, 0, 0.08, pz - 0.02, 0.01));
  arch(g, 0.16, 0.28, M.navy, 0, 0.08, pz + 0.195);
  g.add(cyl(0.3, 0.31, 0.06, M.plaster, 0, 0.61, pz, 28));
  g.add(dome(0.29, M.plaster, 0, 0.67, pz, 28));
  g.add(cyl(0.012, 0.012, 0.1, M.gold, 0, 0.95, pz, 6), sphere(0.025, M.gold, 0, 1.06, pz));
  // fountain
  const fz = 0.34;
  g.add(cyl(0.3, 0.33, 0.12, M.plaster, 0, 0.08, fz, 32));
  const water = cyl(0.27, 0.27, 0.02, H.water, 0, 0.18, fz, 32);
  g.add(water);
  g.add(cyl(0.035, 0.05, 0.2, M.gold, 0, 0.18, fz, 10));
  g.add(cyl(0.11, 0.05, 0.04, M.plaster, 0, 0.36, fz, 16));
  planter(g, -0.6, 0.6); planter(g, 0.6, 0.6);
  lamp(g, 0.6, 0.1);
  sign(g, 'Cleaning', -0.44, 0.1, 0.5);
  bake(g);

  // animated: the jet and rising bubbles (kept out of the bake)
  const jet = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.22, 12, 1, true), H.spray);
  jet.position.set(0, 0.5, fz);
  jet.userData.keep = true;
  g.add(jet);
  const bubbles = [];
  for (let i = 0; i < 9; i++) {
    const b = sphere(0.018 + (i % 3) * 0.006, H.bubble, 0, 0, 0, 10, 8);
    b.userData.keep = true;
    b.castShadow = false;
    b.userData.a = (i / 9) * Math.PI * 2;
    b.userData.p = i / 9;
    g.add(b);
    bubbles.push(b);
  }
  g.userData.update = (t) => {
    const s = 1 + Math.sin(t * 5) * 0.08;
    jet.scale.set(1, s, 1);
    for (const b of bubbles) {
      const k = (t * 0.22 + b.userData.p) % 1;
      const r = 0.12 + k * 0.08;
      b.position.set(Math.cos(b.userData.a + k) * r, 0.22 + k * 0.7, fz + Math.sin(b.userData.a + k) * r);
      b.scale.setScalar(Math.sin(k * Math.PI));
    }
  };
  return g;
}

/* ------------------------------------------------------------------ 07 whitening */
function starGeometry() {
  const s = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const r = i % 2 ? 0.035 : 0.12;
    const a = (i / 8) * Math.PI * 2 + Math.PI / 2;
    if (i) s.lineTo(Math.cos(a) * r, Math.sin(a) * r); else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  s.closePath();
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.025, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2 });
  geo.center();
  return geo;
}
function whitening() {
  const g = new THREE.Group();
  plinth(g, 1.4, 1.25, H.sand);
  // stacked white cubes with a blue dome, like a sunny island villa
  g.add(box(0.92, 0.42, 0.62, H.white, -0.08, 0.08, -0.2, 0.05));
  g.add(box(0.5, 0.3, 0.46, H.white, -0.28, 0.5, -0.28, 0.05));
  g.add(cyl(0.17, 0.17, 0.08, H.white, 0.2, 0.5, -0.24, 24));
  g.add(dome(0.17, H.blue, 0.2, 0.58, -0.24, 24));
  g.add(cyl(0.008, 0.008, 0.08, M.gold, 0.2, 0.75, -0.24, 6));
  arch(g, 0.16, 0.3, H.blue, 0.06, 0.08, 0.115);
  for (const x of [-0.3, 0.3]) g.add(box(0.13, 0.14, 0.02, H.blue, x, 0.24, 0.112, 0.004));
  g.add(box(0.12, 0.12, 0.02, H.blue, -0.28, 0.6, -0.04, 0.004));
  // rooftop terrace rail
  for (let i = 0; i < 5; i++) g.add(cyl(0.008, 0.008, 0.08, H.white, -0.02 + i * 0.07, 0.5, 0.05, 6));
  g.add(box(0.32, 0.015, 0.015, H.white, 0.12, 0.58, 0.05, 0));
  planter(g, -0.6, 0.3); planter(g, 0.58, 0.32);
  shrub(g, 0.6, -0.45, 1.1);
  lamp(g, 0.62, 0.58);
  sign(g, 'Whitening', -0.36, 0.62, 0.12);
  bake(g);

  // animated: a gold star turning above the dome, and a few twinkles
  const star = new THREE.Mesh(starGeometry(), H.sparkle);
  star.position.set(0.2, 1.0, -0.24);
  star.userData.keep = true;
  g.add(star);
  const twinkles = [[-0.35, 0.95, -0.2], [0.42, 0.85, -0.05], [-0.05, 1.12, -0.35]].map(([x, y, z], i) => {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.03), H.sparkle);
    m.position.set(x, y, z);
    m.userData.keep = true;
    m.userData.ph = i * 2.1;
    g.add(m);
    return m;
  });
  g.userData.update = (t) => {
    star.rotation.y = t * 0.9;
    star.position.y = 1.0 + Math.sin(t * 1.4) * 0.03;
    for (const m of twinkles) { const k = Math.max(0, Math.sin(t * 2 + m.userData.ph)); m.scale.setScalar(0.2 + k); m.rotation.y = t; }
  };
  return g;
}

/* ------------------------------------------------------------------ 08 implants */
function implants() {
  const g = new THREE.Group();
  g.add(cyl(0.62, 0.68, 0.08, M.stone, 0, 0, 0, 36));
  for (let i = 0; i < 3; i++) g.add(box(0.2, 0.02, 0.1, M.plasterWarm, 0, 0.08, 0.62 - i * 0.16, 0.01));
  // a slim tower wrapped in a gold thread, crowned with a white tooth: an implant, post and crown
  g.add(cyl(0.15, 0.2, 1.2, M.plaster, 0, 0.08, -0.08, 24));
  const turns = 4, h0 = 0.14, h1 = 1.18, r = 0.205;
  const pts = [];
  for (let i = 0; i <= 160; i++) {
    const k = i / 160, a = k * turns * Math.PI * 2;
    const rr = r - k * 0.045;
    pts.push(new THREE.Vector3(Math.cos(a) * rr, h0 + (h1 - h0) * k, -0.08 + Math.sin(a) * rr));
  }
  g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 220, 0.028, 6), M.gold));
  g.add(cyl(0.2, 0.17, 0.05, M.gold, 0, 1.28, -0.08, 24));
  // the crown on top
  g.add(cyl(0.23, 0.2, 0.16, H.porcelain, 0, 1.33, -0.08, 28));
  const top = dome(0.23, H.porcelain, 0, 1.49, -0.08, 28);
  top.scale.y = 0.45;
  g.add(top);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    g.add(sphere(0.075, H.porcelain, Math.cos(a) * 0.11, 1.54, -0.08 + Math.sin(a) * 0.11, 14, 10));
  }
  arch(g, 0.14, 0.26, M.navy, 0, 0.08, 0.115);
  for (let i = 0; i < 3; i++) g.add(box(0.035, 0.12, 0.02, M.glass, 0, 0.42 + i * 0.24, 0.105, 0.004));
  // a low annexe
  g.add(box(0.36, 0.26, 0.3, M.plaster, 0.42, 0.08, -0.12, 0.02));
  g.add(box(0.4, 0.035, 0.34, M.navy, 0.42, 0.34, -0.12, 0.008));
  g.add(box(0.12, 0.1, 0.02, M.glass, 0.42, 0.18, 0.035, 0.004));
  shrub(g, -0.48, -0.25, 1.2); planter(g, -0.48, 0.34);
  lamp(g, 0.46, 0.46);
  sign(g, 'Implants', -0.3, 0.6, 0.2);
  return bake(g);
}

/* ------------------------------------------------------------------ 09 crowns */
function crowns() {
  const g = new THREE.Group();
  g.add(cyl(0.72, 0.78, 0.08, M.stone, 0, 0, 0, 40));
  for (let i = 0; i < 3; i++) g.add(box(0.3 - i * 0.03, 0.03, 0.1, M.plasterWarm, 0, 0.08 - i * 0.03, 0.74 + i * 0.07, 0.008));
  // a round pavilion of eight columns under a gold crown roof
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    g.add(cyl(0.03, 0.036, 0.48, M.plaster, Math.cos(a) * 0.48, 0.08, Math.sin(a) * 0.48, 12));
    g.add(box(0.08, 0.03, 0.08, M.plasterWarm, Math.cos(a) * 0.48, 0.08, Math.sin(a) * 0.48, 0.006));
  }
  g.add(cyl(0.56, 0.56, 0.07, M.plaster, 0, 0.56, 0, 40));
  g.add(cyl(0.44, 0.48, 0.14, M.gold, 0, 0.63, 0, 40));
  g.add(dome(0.42, M.navy, 0, 0.7, 0, 32));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = Math.cos(a) * 0.46, z = Math.sin(a) * 0.46;
    const spike = cyl(0.0, 0.07, 0.2, M.gold, x, 0.77, z, 4);
    spike.rotation.y = a;
    g.add(spike);
    g.add(sphere(0.026, H.porcelain, x, 0.99, z, 10, 8));
  }
  g.add(cyl(0.02, 0.04, 0.12, M.gold, 0, 1.1, 0, 8));
  g.add(sphere(0.04, H.porcelain, 0, 1.25, 0, 12, 10));
  // a white tooth on a plinth in the middle
  g.add(cyl(0.09, 0.11, 0.2, M.plaster, 0, 0.08, 0, 16));
  const t = sphere(0.075, H.porcelain, 0, 0.34, 0, 18, 14);
  t.scale.set(1, 0.85, 0.9);
  g.add(t);
  planter(g, -0.62, 0.45); planter(g, 0.62, 0.45);
  lamp(g, 0.6, -0.4);
  sign(g, 'Crowns', -0.5, -0.05, 0.6);
  return bake(g);
}

export const HOUSES = { consultation, xray, veneers, rootcanal, fillings, cleaning, whitening, implants, crowns };
export const HOUSE_SCALE = Object.fromEntries(Object.keys(HOUSES).map((k) => [k, 0.78]));
