// Loading screen tooth: a large frosted blue molar with soft white highlights and a pink sheen at the edges.
// The canvas is transparent: the blue background and the lit "duvʌl" sign letters behind the tooth are HTML (index.html).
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

/** Rounded box: half sizes bx, by, bz, corner radius r. */
function roundBox(px, py, pz, bx, by, bz, r) {
  const qx = Math.abs(px) - bx + r, qy = Math.abs(py) - by + r, qz = Math.abs(pz) - bz + r;
  return len(Math.max(qx, 0), Math.max(qy, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qy, qz), 0) - r;
}

/** 2D rounded rectangle (half sizes bx, bz, corner radius r). */
function roundRect(px, pz, bx, bz, r) {
  const qx = Math.abs(px) - bx + r, qz = Math.abs(pz) - bz + r;
  return Math.hypot(Math.max(qx, 0), Math.max(qz, 0)) + Math.min(Math.max(qx, qz), 0) - r;
}
/** Catmull-Rom through [y, value] points (y ascending). */
function curve(pts, y) {
  if (y <= pts[0][0]) return pts[0][1];
  if (y >= pts[pts.length - 1][0]) return pts[pts.length - 1][1];
  let i = 0; while (y > pts[i + 1][0]) i++;
  const p0 = pts[Math.max(i - 1, 0)][1], p1 = pts[i][1], p2 = pts[i + 1][1], p3 = pts[Math.min(i + 2, pts.length - 1)][1];
  const t = (y - pts[i][0]) / (pts[i + 1][0] - pts[i][0]), t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}
// Half width of the tooth seen from the front, from the root tips (y -0.9) to the top of the crown (0.9),
// measured off the reference sheet: widest across the upper crown, drawing in gently at the neck, then the roots
// taper on to their tips.
const WIDTH = [[-0.92, 0.6], [-0.6, 0.68], [-0.25, 0.71], [0.05, 0.78], [0.3, 0.83], [0.55, 0.83], [0.75, 0.78], [0.9, 0.6]];

/** Molar after the owner's reference sheet (front, side, back, top, bottom, 3/4 views). About as wide as it is tall,
 *  crown just over half the height with four big rounded cusps and a soft dip between them, one continuous taper
 *  down to four thick roots (the corners of the same body below a tall rounded arch) ending in rounded points. Model units: y -0.9 (root tips) to 0.9. */
export const TOOTH_H = 1.8;
function toothSDF(x, y, z) {
  const w = curve(WIDTH, y);
  // Sides bow outwards (no flat walls): the section is fuller in the middle of each face.
  const bx = w * (1 + 0.05 * (1 - Math.min(1, (z / (w * 0.86)) ** 2)));
  const bz = w * 0.86 * (1 + 0.06 * (1 - Math.min(1, (x / w) ** 2)));
  let d = roundRect(x, z, bx, bz, w * 0.72);
  d = smax(d, y - 0.7, 0.34);                    // rounded shoulders at the top of the crown
  d = smax(d, -0.9 - y, 0.3);                    // rounded root tips
  for (const [sx, sz] of [[-1, 1], [1, 1], [-1, -1], [1, -1]]) {
    d = smin(d, sphere(x, y, z, sx * 0.39, 0.58, sz * 0.33, 0.3), 0.16);     // the four cusps
  }
  // Soft dip across the chewing surface (the notch seen from every side).
  const dip = Math.min(capsule(x, y, z, -1.2, 1.0, 0, 1.2, 1.0, 0, 0.15), capsule(x, y, z, 0, 1.0, -1.2, 0, 1.0, 1.2, 0.15));
  d = smax(d, -dip, 0.16);
  // The arches between the roots, carved from below both ways: narrow and rounded at the top, opening out towards
  // the tips, so the four roots (the corners of the body) taper to rounded points.
  const archX = ellipsoid(x, y, z, 0, -1.6, 0, 0.44, 1.45, 9);
  const archZ = ellipsoid(x, y, z, 0, -1.6, 0, 9, 1.45, 0.38);
  d = smax(d, -Math.min(archX, archZ), 0.12);
  return d;
}

function buildTooth(material, resolution) {
  const mc = new MarchingCubes(resolution, material, false, false, 220000);
  mc.isolation = 0;
  const { size, size2, halfsize } = mc;
  const span = 1.0;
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
  renderer.toneMappingExposure = 0.82;

  const small = window.innerWidth < 700;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  camera.position.set(0, 0, 6);

  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  pmrem.dispose();
  const key = new THREE.DirectionalLight(0xffffff, 2.6);      // top front: the bright highlights on the cusps
  key.position.set(1.5, 4, 3);
  const fill = new THREE.DirectionalLight(0x4f8fe8, 0.5);
  fill.position.set(-3, -1, 2);
  const rim = new THREE.DirectionalLight(0xffc4d0, 1.8);      // pink rim on the edges
  rim.position.set(3.5, 0.5, -2.5);
  const rim2 = new THREE.DirectionalLight(0xffd2dc, 1.2);
  rim2.position.set(-3.5, 0.2, -2.5);
  const under = new THREE.DirectionalLight(0xe4f0ff, 1.9);   // lifts the roots towards white
  under.position.set(0.5, -3, 3);
  scene.add(key, fill, rim, rim2, under, new THREE.HemisphereLight(0x8fb6f0, 0x1d4f9a, 0.2));

  // No transmission: on a transparent canvas it would sample the empty background and turn grey.
  const frosted = new THREE.MeshPhysicalMaterial({
    color: '#3071c0', roughness: 0.5, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.3,
    sheen: 0.12, sheenColor: '#ffc2d4', sheenRoughness: 0.5,
    envMapIntensity: 1,
  });
  // Frosted glass look from the sheet: a deeper blue core and a soft white-lilac glow towards the edges.
  frosted.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying float vToothY;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvToothY = position.y;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vToothY;')
      .replace('#include <opaque_fragment>', `
      float edge = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 2.2);
      float roots = smoothstep(0.05, -0.85, vToothY);
      outgoingLight *= mix(0.74, 1.0, edge);                                      // deeper blue in the core
      outgoingLight = mix(outgoingLight, vec3(0.82, 0.9, 1.0), roots * 0.3);      // milky towards the root tips
      outgoingLight = mix(outgoingLight, vec3(0.88, 0.93, 1.0), edge * 0.62);     // glowing white-lilac edges
      #include <opaque_fragment>`);
  };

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
    group.userData.scale = Math.min((viewH * 0.56) / TOOTH_H, fitW);
    group.userData.y = camera.aspect < 0.8 ? viewH * 0.05 : -viewH * 0.085;
    // With the lit "duvʌl" letters behind (index.html .ld__word, viewBox -1 -67 100 88): the tooth stands in the gap
    // between the tall d and l stems, resting on the u v ʌ, like the sign framing the window on the facade.
    const word = document.querySelector('.ld__word')?.getBoundingClientRect();
    if (word && word.width > 0 && h > 0) {
      const unit = word.width / 100, px = viewH / h;                    // px per letter unit, world units per px
      const rowTop = word.top + 67 * unit;                               // top of the short letters
      const toothPx = 56 * unit;   // about as wide as tall: sits between the d and l stems with air all round
      group.userData.scale = (toothPx * px) / TOOTH_H;
      group.userData.y = (h / 2 - (rowTop - toothPx * 0.53)) * px;
    }
  }
  resize();
  window.addEventListener('resize', resize);

  const look = new THREE.Vector2();
  // Turning: the pointer steers. Right of centre the tooth keeps turning slowly to the right, left of centre to the left,
  // faster the further out (at most about a quarter turn every 4 s); near the middle it just floats.
  let yaw = -0.14, spin = 0, last = 0;
  return {
    group, scene, camera, renderer,
    /** time in seconds; mouseX/mouseY in 0..1 (already eased). */
    render({ time, mouseX = 0.5, mouseY = 0.5 }) {
      look.set(mouseX * 2 - 1, mouseY * 2 - 1);
      const dt = Math.min(Math.max(time - last, 0), 0.1);
      last = time;
      const side = Math.sign(look.x) * Math.max(Math.abs(look.x) - 0.12, 0) / 0.88;   // small dead zone in the middle
      spin += (side * 0.42 - spin) * Math.min(dt * 1.6, 1);                           // eases in and out, no jolts
      yaw += spin * dt;
      group.scale.setScalar(group.userData.scale);
      group.position.set(0, group.userData.y + Math.sin(time * 0.9) * 0.035, 0);       // slow hover
      group.rotation.set(0.2 + look.y * 0.12, yaw + Math.sin(time * 0.3) * 0.08, -0.04);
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
