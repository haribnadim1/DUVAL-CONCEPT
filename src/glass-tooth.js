// Loading screen tooth: a large frosted blue molar with soft white highlights and a pink sheen at the edges.
// The canvas is transparent: the blue background and the big "Dr. Duval" wordmark behind the tooth are HTML (index.html).
// Loaded with import() so the loading screen text paints before three.js arrives.

import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ---------- Tooth shape (signed distance field) ----------

const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

function ellipsoid(px, py, pz, cx, cy, cz, rx, ry, rz) {
  const x = px - cx, y = py - cy, z = pz - cz;
  const k0 = len(x / rx, y / ry, z / rz), k1 = len(x / (rx * rx), y / (ry * ry), z / (rz * rz));
  return (k0 * (k0 - 1)) / k1;
}
const sphere = (px, py, pz, cx, cy, cz, r) => len(px - cx, py - cy, pz - cz) - r;

/** Round cone from a (radius r1) to b (radius r2). */
function roundCone(px, py, pz, ax, ay, az, bx, by, bz, r1, r2) {
  const bax = bx - ax, bay = by - ay, baz = bz - az;
  const l2 = bax * bax + bay * bay + baz * baz, rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pax = px - ax, pay = py - ay, paz = pz - az;
  const y = pax * bax + pay * bay + paz * baz, z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y, xz = paz * l2 - baz * y;
  const x2 = xx * xx + xy * xy + xz * xz, y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}

function capsule(px, py, pz, ax, ay, az, bx, by, bz, r) {
  const pax = px - ax, pay = py - ay, paz = pz - az, bax = bx - ax, bay = by - ay, baz = bz - az;
  const h = THREE.MathUtils.clamp((pax * bax + pay * bay + paz * baz) / (bax * bax + bay * bay + baz * baz), 0, 1);
  return len(pax - bax * h, pay - bay * h, paz - baz * h) - r;
}

/** Molar: a tall rounded crown with four cusps and grooves on top, and four roots (a front pair and a back pair),
 *  each bowing out a little then curving in to a blunt tip, with an arch between them. */
function toothSDF(x, y, z) {
  y += 0.02;
  let d = ellipsoid(x, y, z, 0, 0.3, 0, 0.56, 0.38, 0.46);                     // crown
  d = smin(d, sphere(x, y, z, -0.24, 0.52, -0.18, 0.23), 0.15);               // cusps
  d = smin(d, sphere(x, y, z, 0.24, 0.52, -0.18, 0.23), 0.15);
  d = smin(d, sphere(x, y, z, -0.24, 0.52, 0.18, 0.23), 0.15);
  d = smin(d, sphere(x, y, z, 0.24, 0.52, 0.18, 0.23), 0.15);
  let roots = 1e9;
  // Four roots: a front pair and a back pair, each broad at the neck, bowing out a little, then curving in to a rounded tip
  for (const [sx, sz, long] of [[-1, 1, 1], [1, 1, 1], [-1, -1, 0.92], [1, -1, 0.92]]) {
    const x0 = sx * 0.25, z0 = sz * 0.19, x1 = sx * 0.33, z1 = sz * 0.28, x2 = sx * 0.29, z2 = sz * 0.25;
    const upper = roundCone(x, y, z, x0, 0.0, z0, x1, -0.4 * long, z1, 0.19, 0.12);
    const lower = roundCone(x, y, z, x1, -0.4 * long, z1, x2, -0.8 * long, z2, 0.12, 0.065);
    roots = Math.min(roots, smin(upper, lower, 0.16));
  }
  d = smin(d, roots, 0.3);
  const grooveA = capsule(x, y, z, -0.36, 0.69, 0, 0.36, 0.69, 0, 0.055);     // grooves on top
  const grooveB = capsule(x, y, z, 0, 0.69, -0.3, 0, 0.69, 0.3, 0.055);
  return smax(d, -smin(grooveA, grooveB, 0.05), 0.06);
}

function buildTooth(material, resolution) {
  const mc = new MarchingCubes(resolution, material, false, false, 220000);
  mc.isolation = 0;
  const { size, size2, halfsize } = mc;
  const span = 1.02;
  for (let k = 0; k < size; k++) {
    const z = ((k - halfsize) / halfsize) * span;
    for (let j = 0; j < size; j++) {
      const y = ((j - halfsize) / halfsize) * span;
      for (let i = 0; i < size; i++) {
        const x = ((i - halfsize) / halfsize) * span;
        mc.field[k * size2 + j * size + i] = -toothSDF(x, y, z) * 40;
      }
    }
  }
  mc.update();
  return mc;
}

// ---------- Scene ----------

/** Returns { render({ time, mouseX, mouseY }), dispose() } or null if WebGL is unavailable. */
export function createGlassTooth(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.NeutralToneMapping;   // keeps the blue saturated (ACES washes it towards white)
  renderer.toneMappingExposure = 1;

  const small = window.innerWidth < 700;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 2.1);      // top front: the bright highlights on the cusps
  key.position.set(1.5, 4, 3);
  const fill = new THREE.DirectionalLight(0x4f8fe8, 0.8);
  fill.position.set(-3, -1, 2);
  const rim = new THREE.DirectionalLight(0xffc4d0, 2.4);      // pink rim on the edges
  rim.position.set(3.5, 0.5, -2.5);
  const rim2 = new THREE.DirectionalLight(0xffd2dc, 1.6);
  rim2.position.set(-3.5, 0.2, -2.5);
  const under = new THREE.DirectionalLight(0xe4f0ff, 1.3);   // lifts the roots towards white
  under.position.set(0.5, -3, 3);
  scene.add(key, fill, rim, rim2, under, new THREE.HemisphereLight(0x8fb6f0, 0x1d4f9a, 0.35));

  // No transmission: on a transparent canvas it would sample the empty background and turn grey.
  const frosted = new THREE.MeshPhysicalMaterial({
    color: '#3a8ddb', roughness: 0.4, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.24,
    sheen: 0.3, sheenColor: '#ffb8cc', sheenRoughness: 0.35, iridescence: 0.2, iridescenceIOR: 1.3,
    envMapIntensity: 0.9,
  });
  const tooth = buildTooth(frosted, small ? 72 : 96);
  const group = new THREE.Group();
  group.add(tooth);
  scene.add(group);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Tooth: about 58% of the height on wide screens (less on narrow ones), sitting low so the wordmark shows above it.
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const fitW = (viewH * camera.aspect) / 2.1;
    group.userData.scale = Math.min((viewH * 0.56) / 1.62, fitW);
    group.userData.y = camera.aspect < 0.8 ? viewH * 0.05 : -viewH * 0.085;
  }
  resize();
  window.addEventListener('resize', resize);

  const look = new THREE.Vector2();
  return {
    /** time in seconds; mouseX/mouseY in 0..1 (already eased). */
    render({ time, mouseX = 0.5, mouseY = 0.5 }) {
      look.set(mouseX * 2 - 1, mouseY * 2 - 1);
      group.scale.setScalar(group.userData.scale);
      group.position.set(0, group.userData.y + Math.sin(time * 0.9) * 0.035, 0);
      group.rotation.set(0.2 + look.y * 0.12, -0.62 + Math.sin(time * 0.3) * 0.2 + look.x * 0.3, -0.04);   // turned so all four roots show
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener('resize', resize);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose(); });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
