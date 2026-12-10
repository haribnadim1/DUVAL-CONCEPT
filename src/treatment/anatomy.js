// More 3D parts for treatment pages: a back tooth (molar) with cusps and roots, the pulp inside it, an implant
// and abutment, bone, gum, tartar, an X-ray look and a shade guide. Front teeth live in tooth-parts.js.
// Units match tooth-parts.js: a molar crown is about 2 wide and 1.4 tall. Y up, the biting surface on top.

import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { grain, GLOW } from './tooth-parts.js';

const smooth = THREE.MathUtils.smoothstep;
const clamp = THREE.MathUtils.clamp;

/** Closed surface from rows of points (bottom to top, each row going around). Outward normals, smooth shading. */
function rowsToGeometry(rows) {
  const N = rows[0].length, pos = [], idx = [];
  for (const row of rows) for (const p of row) pos.push(p[0], p[1], p[2]);
  for (let i = 0; i < rows.length - 1; i++) for (let j = 0; j < N; j++) {
    const a = i * N + j, b = (i + 1) * N + j, c = i * N + ((j + 1) % N), d = (i + 1) * N + ((j + 1) % N);
    idx.push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

/** Rounded-square cross-section, unit size. */
const section = (t, n = 2.5) => {
  const c = Math.cos(t), s = Math.sin(t);
  return [Math.sign(c) * Math.abs(c) ** (2 / n), Math.sign(s) * Math.abs(s) ** (2 / n)];
};

/** Vertex colours by height: `stops` is a list of [y, colour]. */
export function tintY(geo, stops) {
  const p = geo.attributes.position, cols = new Float32Array(p.count * 3), c = new THREE.Color();
  const S = stops.map(([y, col]) => [y, new THREE.Color(col)]);
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i);
    let k = 0; while (k < S.length - 2 && y > S[k + 1][0]) k++;
    const [y0, c0] = S[k], [y1, c1] = S[k + 1];
    c.copy(c0).lerp(c1, clamp((y - y0) / (y1 - y0 || 1), 0, 1)).toArray(cols, i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  return geo;
}

/**
 * Molar crown. Options:
 *   scale   overall size (1 = normal)
 *   cusps   height of the four cusps (0 = flat top)
 *   cavity  0..1 depth of a hole in the middle of the biting surface (for fillings)
 *   prep    0..1 shaped down for a crown: narrower, tapered walls, flat top
 *   chip    0..1 a broken corner (for crowns)
 */
export function molarGeometry({ scale = 1, cusps = 0.24, cavity = 0, prep = 0, chip = 0, N = 112 } = {}) {
  const a = 1.02 * scale, b = 0.92 * scale, h = 1.15 * scale;
  const shrink = 1 - 0.2 * prep;
  const width = (y) => (0.84 + 0.16 * Math.sin(Math.PI * clamp(y / h * 0.85 + 0.12, 0, 1))) * shrink * (1 - 0.14 * prep * (y / h));
  const ring = (r, y, top = null) => Array.from({ length: N }, (_, j) => {
    const t = (j / N) * Math.PI * 2, [cx, cz] = section(t), w = width(Math.min(y, h)) * r;
    let yy = top ? top(r, t) : y;
    // a broken corner: the top drops away on one side
    if (chip > 0 && top) { const k = smooth(Math.cos(t - 0.6) * r, 0.35, 0.95) * chip; yy -= 0.55 * k * scale; }
    return [cx * a * w, yy, cz * b * w];
  });
  const rows = [];
  // bottom (hidden by the roots), then the walls
  for (const [r, y] of [[0, -0.28], [0.45, -0.22], [0.78, -0.1], [0.95, 0]]) rows.push(ring(r, y * scale));
  for (let k = 1; k <= 10; k++) rows.push(ring(1, (k / 10) * h));
  // biting surface: a rounded rim, four cusps, a central groove, an optional cavity
  const topY = (r, t) => {
    const dome = 0.16 * scale * Math.sqrt(Math.max(0, 1 - r ** 3)) * (1 - 0.6 * prep);
    const cusp = cusps * scale * (1 - prep) * Math.exp(-(((r - 0.55) / 0.24) ** 2)) * (0.35 + 0.65 * (0.5 - 0.5 * Math.cos(4 * t)));
    const fossa = 0.1 * scale * (1 - prep) * Math.exp(-((r / 0.28) ** 2));
    const hole = cavity * 0.55 * scale * smooth(0.56 - r, 0, 0.12);
    return h + dome + cusp - fossa - hole;
  };
  for (let k = 1; k <= 22; k++) { const r = Math.cos((k / 22) * Math.PI / 2); rows.push(ring(r, h, topY)); }
  rows.push(ring(0, h, topY));
  return rowsToGeometry(rows);
}

/** Roots for a molar: two or three tapering roots, merged. */
export function molarRoots({ scale = 1, count = 2, len = 1.7 } = {}) {
  const parts = [];
  const spots = count === 3 ? [[-0.45, 0.25], [0.45, 0.25], [0, -0.4]] : [[-0.42, 0], [0.42, 0]];
  for (const [x, z] of spots) {
    const pts = [];
    for (let k = 0; k <= 20; k++) {
      const s = k / 20;
      pts.push(new THREE.Vector2(Math.max(0.05, 0.38 * scale * Math.sqrt(Math.max(0, 1 - s ** 2.4)) * (1 - 0.35 * s)), 0.2 * scale - s * len * scale));
    }
    pts.push(new THREE.Vector2(0, 0.2 * scale - len * scale));
    const g = new THREE.LatheGeometry(pts.reverse(), 32);
    g.deleteAttribute('uv');
    g.rotateZ(-x * 0.22);
    g.translate(x * scale, 0, z * scale);
    parts.push(g);
  }
  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  return geo;
}

/** The pulp: a chamber in the crown and one canal per root. */
export function pulpGeometry({ scale = 1, count = 2, len = 1.55 } = {}) {
  const parts = [];
  const chamber = new THREE.SphereGeometry(0.42 * scale, 32, 16);
  chamber.scale(1.3, 0.5, 1);
  chamber.translate(0, 0.45 * scale, 0);
  chamber.deleteAttribute('uv');
  parts.push(chamber);
  const spots = count === 3 ? [[-0.45, 0.25], [0.45, 0.25], [0, -0.4]] : [[-0.42, 0], [0.42, 0]];
  for (const [x, z] of spots) {
    const pts = [];
    for (let k = 0; k <= 16; k++) { const s = k / 16; pts.push(new THREE.Vector2(Math.max(0.018, 0.12 * scale * (1 - s) ** 0.8), 0.45 * scale - s * (len + 0.3) * scale)); }
    pts.push(new THREE.Vector2(0, 0.45 * scale - (len + 0.3) * scale));
    const g = new THREE.LatheGeometry(pts.reverse(), 16);
    g.deleteAttribute('uv');
    g.rotateZ(-x * 0.22);
    g.translate(x * scale * 0.75, 0, z * scale * 0.75);
    parts.push(g);
  }
  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  return geo;
}

/** Implant: a threaded post (rings, not a true helix, which reads the same at this size). */
export function implantGeometry({ len = 1.9, r = 0.26 } = {}) {
  const pts = [[0, -len], [r * 0.35, -len]];
  const pitch = 0.13;
  for (let y = -len + 0.08; y < -0.18; y += pitch) {
    const taper = 0.72 + 0.28 * smooth(y, -len, -len * 0.55);
    pts.push([r * 0.78 * taper, y], [r * 1.18 * taper, y + pitch * 0.45], [r * 0.78 * taper, y + pitch * 0.9]);
  }
  pts.push([r * 0.95, -0.1], [r * 1.05, 0], [r * 0.7, 0.04], [0, 0.04]);
  const geo = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);
  geo.computeVertexNormals();
  return geo;
}

/** Abutment: the connector between implant and crown. */
export function abutmentGeometry({ h = 0.85 } = {}) {
  const pts = [[0, 0], [0.24, 0], [0.24, 0.12], [0.36, 0.26], [0.33, 0.34], [0.27, h - 0.08], [0.2, h], [0, h]];
  const geo = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 6 * 8);
  geo.computeVertexNormals();
  return geo;
}

/** A block of jaw bone, rounded. */
export function boneGeometry({ w = 3, h = 1.6, d = 1.8 } = {}) {
  const geo = new RoundedBoxGeometry(w, h, d, 5, 0.32);
  geo.translate(0, -h / 2, 0);
  return geo;
}

/** Lathe from a closed (radius, height) profile; smooth normals. */
function lathe(profile, segs = 72) {
  const geo = new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), segs);
  geo.computeVertexNormals();
  return geo;
}

/** A collar of gum around where a back tooth meets it: a soft ring with a hole for the tooth. */
export function collarGeometry() {
  return lathe([[0.82, 0], [0.8, 0.28], [0.9, 0.5], [1.06, 0.56], [1.24, 0.44], [1.32, 0.22], [1.3, 0.04], [1.18, -0.04], [0.82, 0]]);
}

/** Jaw bone around one tooth: a rounded block with a socket in the top where the roots sit. */
export function socketGeometry() {
  return lathe([[0, 0.38], [0.3, 0.44], [0.55, 0.86], [0.68, 1.42], [0.82, 1.52], [1.34, 1.5], [1.5, 1.34], [1.56, 0.7], [1.46, 0.12], [1.18, -0.02], [0, 0]].reverse());
}

/** Gum along a row of teeth (a soft roll following the arch). */
export function gumArch(points, { r = 0.42, squash = 0.62 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points);
  const geo = new THREE.TubeGeometry(curve, 120, r, 20, false);
  geo.scale(1, squash, 1);
  return geo;
}

/** Tartar: a rough crust of little lumps, here along the gum edge of a front face. */
export function crustGeometry({ count = 70, width = 1.2, y = 0.18, spread = 0.22, z = 0.32, size = 0.07, seed = 7 } = {}) {
  let s = seed; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const parts = [];
  for (let i = 0; i < count; i++) {
    const x = (rnd() * 2 - 1) * width / 2, r = size * (0.5 + rnd());
    const g = new THREE.IcosahedronGeometry(r, 1);
    g.scale(1.3, 0.8, 0.7);
    g.translate(x, y + (rnd() - 0.2) * spread * (1 - Math.abs(x) / width), z - 0.12 * x * x);
    parts.push(g);
  }
  const geo = mergeGeometries(parts);
  geo.computeVertexNormals();
  return geo;
}

/** A filling plug that sits in the hole left by molarGeometry({ cavity }). */
export function plugGeometry() {
  const pts = [[0, 0.62], [0.42, 0.62], [0.5, 0.78], [0.52, 1.05], [0.46, 1.22], [0.26, 1.3], [0, 1.26]];
  const g = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), 48);
  g.scale(1.02, 1, 0.92);
  g.computeVertexNormals();
  return g;
}

// ---------- Materials ----------

export const mats = {
  dentin: () => new THREE.MeshPhysicalMaterial({ color: '#ecd29e', roughness: 0.45, sheen: 0.5, sheenColor: '#fff0cf', emissive: GLOW, emissiveIntensity: 0 }),
  pulp: () => new THREE.MeshPhysicalMaterial({ color: '#d9605a', roughness: 0.35, clearcoat: 0.6, sheen: 0.8, sheenColor: '#ffb4a8', emissive: GLOW, emissiveIntensity: 0 }),
  titanium: () => new THREE.MeshPhysicalMaterial({ color: '#b9c1c8', metalness: 1, roughness: 0.28, clearcoat: 0.3, emissive: GLOW, emissiveIntensity: 0 }),
  bone: () => new THREE.MeshPhysicalMaterial({ color: '#ecdfc4', roughness: 0.85, bumpMap: grain(23, 256), bumpScale: 2.2, sheen: 0.3, sheenColor: '#fff6e4', emissive: GLOW, emissiveIntensity: 0 }),
  gum: () => new THREE.MeshPhysicalMaterial({ color: '#e29b97', roughness: 0.42, sheen: 0.8, sheenColor: '#ffd2cc', clearcoat: 0.4, clearcoatRoughness: 0.3, emissive: GLOW, emissiveIntensity: 0 }),
  tartar: () => new THREE.MeshPhysicalMaterial({ color: '#c9a35e', roughness: 0.9, bumpMap: grain(31), bumpScale: 3, emissive: GLOW, emissiveIntensity: 0 }),
  plaque: () => new THREE.MeshPhysicalMaterial({ color: '#f1e7b8', roughness: 0.8, transparent: true, opacity: 0.72, depthWrite: false, bumpMap: grain(41), bumpScale: 1.5, emissive: GLOW, emissiveIntensity: 0 }),
  stain: () => new THREE.MeshPhysicalMaterial({ color: '#b08852', roughness: 0.6, transparent: true, opacity: 0.6, depthWrite: false, bumpMap: grain(43), bumpScale: 1, emissive: GLOW, emissiveIntensity: 0 }),
  composite: () => new THREE.MeshPhysicalMaterial({ color: '#f3ead6', roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.08, emissive: GLOW, emissiveIntensity: 0 }),
  decay: () => new THREE.MeshPhysicalMaterial({ color: '#6b4a2b', roughness: 0.8, bumpMap: grain(51), bumpScale: 2 }),
  gutta: () => new THREE.MeshPhysicalMaterial({ color: '#e0874a', roughness: 0.4, clearcoat: 0.5, emissive: '#e0874a', emissiveIntensity: 0.15 }),
  /** Glowing see-through look for X-ray views: bright at the edges, like a radiograph. */
  xray: (color = '#bfe4ff') => new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: 1 } },
    vertexShader: `varying vec3 vN; varying vec3 vV;
      void main() { vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `uniform vec3 uColor; uniform float uOpacity; varying vec3 vN; varying vec3 vV;
      void main() { float f = 1.0 - abs(dot(normalize(vN), normalize(vV))); float a = (0.22 + 0.9 * pow(f, 1.6)) * uOpacity; gl_FragColor = vec4(uColor * (0.7 + 0.6 * f), a); }`,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }),
};

/** A row of shade tabs, darkest to lightest, like the guide used to match tooth colour. */
export function shadeGuide(colors = ['#d9b679', '#e2c68f', '#e9d3a6', '#efdfbd', '#f4e9d3', '#f8f3e8', '#fbf9f4']) {
  const g = new THREE.Group();
  const tabs = colors.map((c, i) => {
    const m = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.62, 0.12, 4, 0.06), new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.2, clearcoat: 1 }));
    m.position.x = (i - (colors.length - 1) / 2) * 0.42;
    g.add(m);
    return m;
  });
  const marker = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.16, 3), new THREE.MeshBasicMaterial({ color: '#0b2236' }));
  marker.rotation.z = Math.PI;
  marker.position.y = 0.48;
  g.add(marker);
  return { group: g, tabs, marker, x: (i) => (i - (colors.length - 1) / 2) * 0.42 };
}
