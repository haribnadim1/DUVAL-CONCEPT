// Loading screen tooth: a large frosted blue molar with soft white highlights and a pink sheen at the edges.
// The canvas is transparent: the blue background and the big "Dr. Duval" wordmark behind the tooth are HTML (index.html).
// Loaded with import() so the loading screen text paints before three.js arrives.

import * as THREE from 'three';
import { MarchingCubes } from 'three/addons/objects/MarchingCubes.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// ---------- Tooth shape (signed distance field) ----------

const len = (x, y, z) => Math.sqrt(x * x + y * y + z * z);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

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

/** Molar, after the reference the owner chose: a wide smooth crown with soft rounded cusps (no grooves),
 *  flowing straight down into four thick rounded roots (a front pair, and a shorter back pair that peeks
 *  between them), with a rounded arch where the roots part. */
function toothSDF(x, y, z) {
  y += 0.02;
  let d = ellipsoid(x, y, z, 0, 0.3, 0, 0.62, 0.42, 0.5);                      // crown
  d = smin(d, sphere(x, y, z, -0.28, 0.54, 0.14, 0.27), 0.17);                 // soft cusps, a gentle dip between
  d = smin(d, sphere(x, y, z, 0.28, 0.54, 0.14, 0.27), 0.17);
  d = smin(d, sphere(x, y, z, -0.25, 0.47, -0.16, 0.27), 0.22);
  d = smin(d, sphere(x, y, z, 0.25, 0.47, -0.16, 0.27), 0.22);
  let roots = 1e9;
  // Front pair wide apart; the back pair sits close together so from the front it reads as one lobe in the middle.
  for (const [sx, sz, long, w] of [[-1, 1, 1, 1], [1, 1, 1, 1], [-1, -1, 0.8, 0.42], [1, -1, 0.8, 0.42]]) {
    roots = Math.min(roots, roundCone(x, y, z, sx * 0.31 * w, 0.06, sz * 0.18, sx * 0.25 * w, -0.71 * long, sz * 0.15, 0.27, 0.13));
  }
  return smin(d, roots, 0.3);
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
    color: '#4a87cf', roughness: 0.42, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.24,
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
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    const fitW = (viewH * camera.aspect) / 2.1;
    group.userData.scale = Math.min((viewH * 0.56) / 1.62, fitW);
    group.userData.y = camera.aspect < 0.8 ? viewH * 0.05 : -viewH * 0.085;
    // With the lit "duvʌl" letters behind (index.html .ld__word, viewBox -1 -67 100 88): the tooth stands in the gap
    // between the tall d and l stems, resting on the u v ʌ, like the sign framing the window on the facade.
    const word = document.querySelector('.ld__word')?.getBoundingClientRect();
    if (word && word.width > 0 && h > 0) {
      const unit = word.width / 100, px = viewH / h;                    // px per letter unit, world units per px
      const rowTop = word.top + 67 * unit;                               // top of the short letters
      const toothPx = Math.min((74 * unit * 0.82) / 0.8, 66 * unit * 0.94);   // fits between the stems (tooth is ~0.8 as wide as tall)
      group.userData.scale = (toothPx * px) / 1.62;
      group.userData.y = (h / 2 - (rowTop - toothPx * 0.53)) * px;
    }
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
      group.rotation.set(0.2 + look.y * 0.12, -0.14 + Math.sin(time * 0.3) * 0.16 + look.x * 0.3, -0.04);   // nearly front on, the back roots peeking between the front pair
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
