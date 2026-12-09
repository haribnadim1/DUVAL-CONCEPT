// Loading screen tooth: a glass molar with an iridescent sheen, a thin teal scan ring and drifting stars,
// in front of a soft teal and peach glow. Matches the tooth in duval-clinic-3d-concept.html.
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

/** Molar: rounded crown with four cusps, a neck, three roots, and grooves across the top. */
function toothSDF(x, y, z) {
  y += 0.08;
  let d = ellipsoid(x, y, z, 0, 0.3, 0, 0.47, 0.29, 0.41);                     // crown
  d = smin(d, sphere(x, y, z, -0.2, 0.47, -0.17, 0.2), 0.12);                 // cusps
  d = smin(d, sphere(x, y, z, 0.2, 0.47, -0.17, 0.2), 0.12);
  d = smin(d, sphere(x, y, z, -0.2, 0.47, 0.17, 0.2), 0.12);
  d = smin(d, sphere(x, y, z, 0.2, 0.47, 0.17, 0.2), 0.12);
  d = smin(d, ellipsoid(x, y, z, 0, 0.06, 0, 0.36, 0.14, 0.31), 0.1);        // neck
  let roots = roundCone(x, y, z, -0.2, 0.06, 0.08, -0.26, -0.78, 0.1, 0.17, 0.045);
  roots = smin(roots, roundCone(x, y, z, 0.2, 0.06, 0.08, 0.27, -0.76, 0.12, 0.17, 0.045), 0.08);
  roots = smin(roots, roundCone(x, y, z, 0, 0.06, -0.16, 0.04, -0.66, -0.3, 0.15, 0.045), 0.08);
  d = smin(d, roots, 0.14);
  const grooveA = capsule(x, y, z, -0.3, 0.63, 0, 0.3, 0.63, 0, 0.045);      // grooves on top
  const grooveB = capsule(x, y, z, 0, 0.63, -0.26, 0, 0.63, 0.26, 0.045);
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

// ---------- Backdrop ----------

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 1024;
  const g = c.getContext('2d');
  const base = g.createLinearGradient(0, 0, 0, 1024);
  base.addColorStop(0, '#081A2B');
  base.addColorStop(1, '#06121F');
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, 1024);
  const glow = (x, y, r, color) => {
    const rg = g.createRadialGradient(x, y, 0, x, y, r);
    rg.addColorStop(0, color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 1024, 1024);
  };
  // Same glows as the concept, moved to sit behind a centred tooth.
  glow(512, 480, 460, 'rgba(91,181,200,0.55)');
  glow(552, 590, 320, 'rgba(242,193,174,0.42)');
  glow(532, 450, 210, 'rgba(170,236,247,0.38)');
  glow(152, 260, 360, 'rgba(32,86,120,0.45)');
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function stars(count) {
  const pos = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const r = 1.4 + Math.random() * 3.2, a = Math.random() * Math.PI * 2, b = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(b) * Math.cos(a);
    pos[i * 3 + 1] = r * Math.cos(b) * 0.8;
    pos[i * 3 + 2] = r * Math.sin(b) * Math.sin(a) - 1;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  return new THREE.Points(geo, new THREE.PointsMaterial({
    color: '#BFEAF3', size: 0.018, transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
  }));
}

// ---------- Scene ----------

/** Returns { render({ time, mouseX, mouseY }), dispose() } or null if WebGL is unavailable. */
export function createGlassTooth(canvas) {
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.2;

  const small = window.innerWidth < 700;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 50);
  camera.position.set(0, 0, 6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.035).texture;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(2.5, 3, 4);
  const rim = new THREE.DirectionalLight(0x8fe3f2, 2.2);
  rim.position.set(-3, 1.5, -3);
  scene.add(key, rim);

  const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: glowTexture(), toneMapped: false }));
  backdrop.position.z = -4;
  scene.add(backdrop);

  const glass = new THREE.MeshPhysicalMaterial({
    color: '#EAF7FF', roughness: 0.08, metalness: 0, transmission: 1, thickness: 0.8, ior: 1.42,
    attenuationColor: '#9FD9E8', attenuationDistance: 3.5, iridescence: 0.55, iridescenceIOR: 1.32,
    clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 1.8,
  });
  const tooth = buildTooth(glass, small ? 64 : 80);
  const group = new THREE.Group();
  group.add(tooth);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.006, 8, 160), new THREE.MeshBasicMaterial({ color: '#8FE3F2', transparent: true, opacity: 0.95, toneMapped: false }));
  ring.rotation.x = Math.PI / 2;
  group.add(ring);
  scene.add(group);

  const dust = stars(small ? 380 : 700);
  scene.add(dust);

  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    // Backdrop fills the view at its depth, with a margin for the parallax.
    const viewH = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * (camera.position.z - backdrop.position.z);
    backdrop.scale.set(viewH * camera.aspect * 1.15, viewH * 1.15, 1);
    // Tooth size: fits the narrower side, slightly above centre so the text below stays clear.
    const viewTooth = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z;
    group.userData.scale = Math.min(1.25, (viewTooth * Math.min(1, camera.aspect)) / 1.75);
  }
  resize();
  window.addEventListener('resize', resize);

  const look = new THREE.Vector2();
  return {
    /** time in seconds; mouseX/mouseY in 0..1 (already eased). */
    render({ time, mouseX = 0.5, mouseY = 0.5 }) {
      look.set(mouseX * 2 - 1, mouseY * 2 - 1);
      group.scale.setScalar(group.userData.scale);
      group.position.set(0, 0.12 + Math.sin(time * 0.9) * 0.04, 0);
      group.rotation.set(0.18 + look.y * 0.2 + Math.sin(time * 0.5) * 0.04, time * 0.18 + look.x * 0.35, -0.08);
      ring.position.y = Math.sin(time * 1.6) * 0.55;   // the scan sweeps up and down the tooth
      dust.rotation.y = time * 0.02;
      renderer.render(scene, camera);
    },
    dispose() {
      window.removeEventListener('resize', resize);
      scene.traverse((o) => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
      scene.environment?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
