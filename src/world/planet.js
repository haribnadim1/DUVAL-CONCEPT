import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { createNoise3 } from './noise.js';
import { PLACES } from './places.js';

export const R = 10;            // sea level radius
const AMP = 1.5;                // terrain height scale

const { fbm, noise } = createNoise3(7);
const FRONT = new THREE.Vector3(0.15, 0.25, 1).normalize();

const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// Paths link the places; terrain is flattened and painted along them.
const PATHS = [['clinic', 'smile'], ['clinic', 'treatments'], ['clinic', 'abroad'], ['clinic', 'contact'], ['clinic', 'reviews'],
  ['clinic', 'consultation'], ['consultation', 'xray'], ['clinic', 'crowns'], ['crowns', 'whitening'], ['whitening', 'veneers'],
  ['treatments', 'fillings'], ['treatments', 'cleaning'], ['treatments', 'implants'], ['cleaning', 'rootcanal']];
const byId = Object.fromEntries(PLACES.map((p) => [p.id, p]));

function distToArc(d, a, b) {
  // Angular distance from d to the great-circle segment a-b.
  const n = new THREE.Vector3().crossVectors(a, b).normalize();
  const proj = d.clone().sub(n.clone().multiplyScalar(d.dot(n))).normalize();
  const ab = a.angleTo(b);
  if (a.angleTo(proj) <= ab && b.angleTo(proj) <= ab) return Math.asin(Math.min(1, Math.abs(d.dot(n))));
  return Math.min(d.angleTo(a), d.angleTo(b));
}

/** Terrain height above sea level (radius units) for a unit direction. */
export function elevation(d) {
  const bias = 0.5 * d.dot(FRONT) - 0.3;
  let e = fbm(d.x * 1.35 + 3.1, d.y * 1.35, d.z * 1.35 - 1.7, 5) * 1.25 + bias;
  e += 0.05 * noise(d.x * 9, d.y * 9, d.z * 9);
  e = e > 0 ? e * 0.9 : e * 1.4;
  e *= AMP;
  // Plateaus under each building.
  for (const p of PLACES) {
    const ang = d.angleTo(p.dir);
    const w = smooth(p.flat + 0.07, p.flat * 0.55, ang);
    if (w > 0) e = e * (1 - w) + p.ground * w;
  }
  // Paths: gently raise to dry land and level.
  for (const [a, b] of PATHS) {
    const dist = distToArc(d, byId[a].dir, byId[b].dir);
    const w = smooth(0.06, 0.015, dist);
    if (w > 0) e = e * (1 - w * 0.8) + Math.max(e, 0.1) * w * 0.8;
  }
  return e;
}

export function pathAmount(d) {
  let m = 0;
  for (const [a, b] of PATHS) m = Math.max(m, smooth(0.02, 0.008, distToArc(d, byId[a].dir, byId[b].dir)));
  return m;
}

const C = {
  seabed: new THREE.Color('#cdb88f'),
  sand: new THREE.Color('#ecdcb2'),
  sandDry: new THREE.Color('#e3cf9c'),
  grassDry: new THREE.Color('#b9c27a'),
  grass: new THREE.Color('#8fbe6a'),
  grassDeep: new THREE.Color('#6fa457'),
  rock: new THREE.Color('#c2b293'),
  path: new THREE.Color('#f4ead2'),
};

export function buildTerrain() {
  const geo = new THREE.IcosahedronGeometry(R, 44); // non-indexed: every triangle is its own facet
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const d = new THREE.Vector3();
  const col = new THREE.Color();
  const cache = new Map();

  for (let i = 0; i < pos.count; i++) {
    d.fromBufferAttribute(pos, i).normalize();
    const key = `${d.x.toFixed(5)},${d.y.toFixed(5)},${d.z.toFixed(5)}`;
    let e = cache.get(key);
    if (e === undefined) { e = elevation(d); cache.set(key, e); }
    pos.setXYZ(i, d.x * (R + e), d.y * (R + e), d.z * (R + e));
  }
  // Colour per triangle from its average height, so facets read clearly.
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < pos.count; i += 3) {
    a.fromBufferAttribute(pos, i); b.fromBufferAttribute(pos, i + 1); c.fromBufferAttribute(pos, i + 2);
    const m = a.clone().add(b).add(c).divideScalar(3);
    const e = m.length() - R;
    const n = m.normalize();
    const v = noise(n.x * 6, n.y * 6, n.z * 6);
    if (e < -0.25) col.copy(C.seabed);
    else if (e < 0.05) col.copy(C.sand).lerp(C.seabed, smooth(-0.02, -0.25, e));
    else if (e < 0.13) col.copy(C.sandDry).lerp(C.grassDry, smooth(0.05, 0.13, e));
    else if (e < 0.6) col.copy(C.grass).lerp(C.grassDeep, smooth(-0.2, 0.4, v)).lerp(C.grassDry, smooth(0.15, 0.4, v) * 0.6);
    else col.copy(C.grassDeep).lerp(C.rock, smooth(0.6, 0.9, e));
    const pa = pathAmount(n);
    if (pa > 0 && e > 0.02) col.lerp(C.path, pa);
    // Tiny per-facet variation, like Landfall's hand-painted look.
    col.offsetHSL(0, 0, (Math.random() - 0.5) * 0.012);
    for (let k = 0; k < 3; k++) colors.set([col.r, col.g, col.b], (i + k) * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, flatShading: true });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false; // hills are gentle; skipping 40k triangles in the shadow pass
  mesh.name = 'terrain';
  return mesh;
}

export function buildWater(uniforms) {
  let geo = new THREE.IcosahedronGeometry(R + 0.005, 40);
  geo.deleteAttribute('uv');
  geo = mergeVertices(geo);
  geo.computeVertexNormals();
  const pos = geo.attributes.position;
  const depth = new Float32Array(pos.count);
  const d = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) depth[i] = Math.max(0, -elevation(d.fromBufferAttribute(pos, i).normalize()));
  geo.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1));

  const mat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.18, metalness: 0.0, transparent: true });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTime = uniforms.uTime;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aDepth;\nvarying float vDepth;\nvarying vec3 vWp;\nuniform float uTime;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vDepth = aDepth;
        float wv = sin(dot(position, vec3(0.7, 0.2, 0.5)) * 2.3 + uTime * 1.1) * 0.018
                 + sin(dot(position, vec3(-0.3, 0.8, 0.5)) * 3.1 - uTime * 0.8) * 0.012;
        transformed += normal * wv;
        vWp = position;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vDepth;\nvarying vec3 vWp;\nuniform float uTime;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 shallow = vec3(0.30, 0.82, 0.80);
        vec3 mid = vec3(0.06, 0.56, 0.70);
        vec3 deep = vec3(0.02, 0.27, 0.46);
        vec3 wc = mix(shallow, mid, smoothstep(0.0, 0.22, vDepth));
        wc = mix(wc, deep, smoothstep(0.22, 0.9, vDepth));
        float foam = smoothstep(0.045, 0.0, vDepth) * (0.55 + 0.45 * sin(uTime * 1.6 + vWp.x * 7.0 + vWp.z * 5.0));
        foam += smoothstep(0.11, 0.07, vDepth) * smoothstep(0.03, 0.06, vDepth) * 0.25 * (0.5 + 0.5 * sin(uTime * 1.2 - vDepth * 90.0));
        wc = mix(wc, vec3(1.0), clamp(foam, 0.0, 1.0));
        diffuseColor.rgb = wc;
        diffuseColor.a = mix(0.72, 0.97, smoothstep(0.0, 0.35, vDepth));`);
  };
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.name = 'water';
  mesh.renderOrder = 2;
  return mesh;
}

/** Place an object on the surface: position at radius, local +Y along the normal, rotated by heading. */
export function placeOnSurface(obj, dir, height, heading = 0) {
  const up = dir.clone().normalize();
  obj.position.copy(up).multiplyScalar(R + height);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
  const qh = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), heading);
  obj.quaternion.copy(q).multiply(qh);
  return obj;
}
