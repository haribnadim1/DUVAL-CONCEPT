// Shared 3D parts for treatment pages: an upper front tooth (crown + root) and shells that sit on its front face
// (veneer, bond). Units: the crown is about 1.7 wide and 2.1 tall. Y up, crown on top, root below,
// front (labial) face towards +Z. Used by layers-scene.js and smile-scene.js.

import * as THREE from 'three';

export const CROWN_H = 2.1;
const smooth = THREE.MathUtils.smoothstep;
const lerp = THREE.MathUtils.lerp;

/** Front-view outline of a crown: narrow and round at the gum (v = 0), wider with soft corners at the edge (v = 1). */
function outline(w = 1, h = CROWN_H) {
  const pts = [];
  const N = 120;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const n = s > 0 ? 3.4 : 2.3;                                 // squarer at the biting edge, rounder at the gum
    const yy = Math.sign(s) * Math.abs(s) ** (2 / n);           // -1 gum .. 1 edge
    const v = (yy + 1) / 2;
    const hw = w * (0.6 + 0.27 * smooth(v, 0, 0.6));
    const x = Math.sign(c) * Math.abs(c) ** (2 / 3.2) * hw;
    const y = v * h - 0.04 * w * (v > 0.9 ? Math.cos((x / hw) * Math.PI * 3) * smooth(v, 0.9, 1) : 0); // soft mamelons
    pts.push(new THREE.Vector2(x, y));
  }
  return pts;
}

/** Crown thickness front to back at height v (0 gum .. 1 edge): wedge-shaped like a real incisor. */
const thick = (v) => lerp(0.66, 0.16, v ** 0.85);
/** How far the front face bows back at x (the tooth curves around the arch). */
const bow = (x, curve) => curve * x * x;

/**
 * A closed, smooth "pillow" over the crown outline: a front surface and a back surface that meet at the rim.
 * Built as rings from the middle of the outline out to its edge, so curves shade smoothly (no flat triangles).
 * front/back(x, v, r) give z, where v is height (0 gum .. 1 edge) and r is 0 in the middle .. 1 at the rim.
 */
function pillow({ w, h, front, back, rings = 30 }) {
  const O = outline(w, h); const N = O.length, cy = h * 0.45;
  const pos = [], idx = [];
  const at = (i) => Math.sin((i / rings) * Math.PI / 2);        // rings closer together near the rim
  const push = (r, j, zf) => {
    const x = r * O[j].x, y = cy + r * (O[j].y - cy), v = THREE.MathUtils.clamp(y / h, 0, 1);
    pos.push(x, y, zf(x, v, r));
  };
  for (let i = 0; i <= rings; i++) for (let j = 0; j < N; j++) push(at(i), j, front);      // front, rim included
  const B = pos.length / 3;
  for (let i = 0; i < rings; i++) for (let j = 0; j < N; j++) push(at(i), j, back);       // back, rim shared
  const F = (i, j) => i * N + (j % N);
  const K = (i, j) => (i === rings ? F(rings, j) : B + i * N + (j % N));
  for (let i = 0; i < rings; i++) for (let j = 0; j < N; j++) {
    idx.push(F(i, j), F(i + 1, j), F(i + 1, j + 1), F(i, j), F(i + 1, j + 1), F(i, j + 1));
    idx.push(K(i, j), K(i + 1, j + 1), K(i + 1, j), K(i, j), K(i, j + 1), K(i + 1, j + 1));
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  return geo;
}

/** Points around the rim of a crown's front face, a touch in front of it (for outlines). */
export function rimPoints({ w = 1, h = CROWN_H, curve = 0.13, lift = 0.04 } = {}) {
  return outline(w, h).filter((_, k) => k % 2 === 0).map((p) => new THREE.Vector3(p.x, p.y, -bow(p.x, curve) + lift));
}

/** Rounded edge: 1 across the face, falling to 0 at the rim. */
const edge = (r, p = 4) => Math.sqrt(Math.max(0, 1 - r ** p));

/** Vertex colours from gum to edge: warm at the gum, blue-grey and see-through looking at the edge, as on a real tooth. */
function tint(geo, h, { gum, body, edge: tip }) {
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
  const G = new THREE.Color(gum), B = new THREE.Color(body), E = new THREE.Color(tip);
  for (let i = 0; i < p.count; i++) {
    const v = THREE.MathUtils.clamp(p.getY(i) / h, 0, 1);
    if (v < 0.4) c.copy(G).lerp(B, smooth(v, 0, 0.4)); else c.copy(B).lerp(E, smooth(v, 0.72, 1));
    c.toArray(cols, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
}

/** Z of the crown's front surface at (x, v, r). */
export const crownFront = (x, v, r, curve = 0.13) => (thick(v) / 2) * edge(r) - bow(x, curve);

/** The crown: a wedge, thick at the gum and thin at the biting edge, bowed to follow the arch. */
export function crownGeometry({ w = 1, h = CROWN_H, curve = 0.13, colors = null } = {}) {
  const geo = pillow({ w, h,
    front: (x, v, r) => crownFront(x, v, r, curve),
    back: (x, v, r) => -(thick(v) / 2) * 0.9 * edge(r) - bow(x, curve),
  });
  if (colors) tint(geo, h, colors);
  geo.computeVertexNormals();
  return geo;
}

/** A thin shell lying on the crown's front face (veneer or bond), thinning to a fine edge at the rim. */
export function shellGeometry({ w = 1, h = CROWN_H, curve = 0.13, depth = 0.06, lift = 0.02, inset = 1, colors = null } = {}) {
  const geo = pillow({ w: w * inset, h,
    front: (x, v, r) => crownFront(x, v, r, curve) + lift + depth * edge(r, 3) ** 0.5,
    back: (x, v, r) => crownFront(x, v, r, curve) + lift,
  });
  if (colors) tint(geo, h, colors);
  geo.computeVertexNormals();
  return geo;
}

/** The root: a tapering cone under the crown, flattened front to back. */
export function rootGeometry({ w = 1, len = 2.25 } = {}) {
  const pts = [];
  for (let k = 0; k <= 24; k++) {
    const s = k / 24;
    pts.push(new THREE.Vector2(Math.max(0.06, 0.47 * w * Math.sqrt(Math.max(0, 1 - s ** 2.2)) * (1 - 0.3 * s)), 0.55 - s * len));   // starts inside the crown; blunt, rounded tip
  }
  pts.push(new THREE.Vector2(0, 0.55 - len));
  const geo = new THREE.LatheGeometry(pts.reverse(), 48);
  geo.scale(1, 1, 0.52);
  geo.computeVertexNormals();
  return geo;
}

// ---------- Materials ----------

/** Fine noise for a surface that is not perfectly smooth. */
export function grain(seed = 1, size = 128) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d'), img = g.createImageData(size, size);
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < size * size; i++) { const v = 110 + rnd() * 40; img.data.set([v, v, v, 255], i * 4); }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

export const ENAMEL = { gum: '#ead6ae', body: '#f3ead8', edge: '#c9d5d9' };
export const PORCELAIN = { gum: '#f5ecdb', body: '#fbf8f2', edge: '#dde6e9' };
export const GLOW = new THREE.Color('#f2b13d');

export const materials = {
  enamel: () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.28, clearcoat: 0.8, clearcoatRoughness: 0.18,
    sheen: 0.6, sheenColor: '#fff3da', emissive: GLOW, emissiveIntensity: 0, bumpMap: grain(11), bumpScale: 0.25 }),
  root: () => new THREE.MeshPhysicalMaterial({ color: '#eadfca', roughness: 0.6, sheen: 0.3, sheenColor: '#f6e6c3', emissive: GLOW, emissiveIntensity: 0 }),
  porcelain: () => new THREE.MeshPhysicalMaterial({ color: '#ffffff', vertexColors: true, roughness: 0.09, clearcoat: 1, clearcoatRoughness: 0.04,
    iridescence: 0.25, iridescenceIOR: 1.4, envMapIntensity: 1.5, emissive: GLOW, emissiveIntensity: 0 }),
  bond: () => new THREE.MeshPhysicalMaterial({ color: '#f4e2b4', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02,
    transparent: true, opacity: 0.58, depthWrite: false, emissive: GLOW, emissiveIntensity: 0 }),
};

/** Soft round glow, drawn behind the lit part. */
export function glowSprite(color = '#f2b13d') {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  const { r: R, g: G, b: B } = new THREE.Color(color), rgb = `${Math.round(R * 255)},${Math.round(G * 255)},${Math.round(B * 255)}`;
  r.addColorStop(0, `rgba(${rgb},0.95)`); r.addColorStop(0.3, `rgba(${rgb},0.5)`); r.addColorStop(0.65, `rgba(${rgb},0.14)`); r.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: 0 }));
  s.renderOrder = -1;
  return s;
}

/** Renderer + environment + lights shared by all treatment scenes. */
export async function studio(canvas) {
  const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.6;
  const key = new THREE.DirectionalLight('#fff3e2', 3.2); key.position.set(-4, 6, 3); scene.add(key);
  const rim = new THREE.DirectionalLight('#d4e8ec', 1.6); rim.position.set(5, 2, -4); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#ffffff', '#cbb48c', 0.5));
  return { renderer, scene, dispose() { renderer.dispose(); pmrem.dispose(); } };
}

/** Soft contact shadow on the floor. */
export function floorShadow(w = 4, d = 1.4, alpha = 0.2) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, `rgba(11,34,54,${alpha})`); r.addColorStop(1, 'rgba(11,34,54,0)');
  g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  return m;
}
