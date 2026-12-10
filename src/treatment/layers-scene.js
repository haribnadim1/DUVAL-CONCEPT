// The floating "exploded" layers for treatment pages (veneers: ceramic shell, bond, enamel).
// Each layer is the front face of a tooth: a curved shield, seen tilted like a slab, with its own material ("look").
// The page controller (layers.js) says which layer is active; this file only draws.
//
// To add a look for another treatment, add an entry to LOOKS.

import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

const PALE = new THREE.Color('#e9eeee');

/** Grey noise texture with fine horizontal waves (perikymata: the growth lines on enamel). */
function grainTexture({ waves = 0, size = 256, seed = 1 } = {}) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d');
  const img = g.createImageData(size, size);
  let s = seed;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const w = waves ? Math.sin((y / size) * Math.PI * 2 * waves + Math.sin((x / size) * Math.PI * 4) * 0.8) * 0.5 + 0.5 : 0.5;
      const v = Math.round((w * 0.6 + rnd() * 0.4) * 255);
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Outline of a tooth's front face: narrower and rounder at the gum, wider at the biting edge with soft mamelons. */
function faceShape(scale = 1) {
  const pts = [];
  const H = 1.9 * scale, n = 3.1;
  for (let k = 0; k < 96; k++) {
    const a = (k / 96) * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
    const y = Math.sign(s) * Math.abs(s) ** (2 / n) * (H / 2);
    const t = 0.5 - y / H;                              // 0 at the gum, 1 at the edge
    const hw = (0.95 + 0.38 * t) * scale;
    let x = Math.sign(c) * Math.abs(c) ** (2 / n) * hw;
    let yy = y;
    if (y < -H * 0.3) yy -= 0.025 * scale * Math.cos((x / hw) * Math.PI * 3);   // biting edge
    pts.push(new THREE.Vector2(x, yy));
  }
  return new THREE.Shape(pts);
}

/** Extruded face, then bent so it curves like a real tooth (across and, a little, top to bottom). */
function slab({ depth, bevel, scale = 1, curve = 0.16, tint = null }) {
  const geo = new THREE.ExtrudeGeometry(faceShape(scale), { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 10, curveSegments: 1, steps: 1 });
  geo.translate(0, 0, -depth / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i);
    p.setZ(i, p.getZ(i) - curve * x * x - curve * 0.35 * y * y);
  }
  // Colour from gum to biting edge, as on a real tooth: warmer at the gum, blue-grey and see-through at the edge
  if (tint) {
    const gum = new THREE.Color(tint.gum), body = new THREE.Color(tint.body), edge = new THREE.Color(tint.edge);
    const H = 1.9 * scale, col = new THREE.Color(), cols = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const t = THREE.MathUtils.clamp(0.5 - p.getY(i) / H, 0, 1);
      if (t < 0.45) col.copy(gum).lerp(body, t / 0.45);
      else col.copy(body).lerp(edge, THREE.MathUtils.smoothstep(t, 0.7, 1));
      col.toArray(cols, i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  }
  geo.computeVertexNormals();
  return geo;
}

// ---------- Looks ----------

const LOOKS = {
  /** Glossy pearl ceramic shell */
  porcelain() {
    const geo = slab({ depth: 0.05, bevel: 0.035, tint: { gum: '#f6eedf', body: '#fbf8f1', edge: '#dfe6e8' } });
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', vertexColors: true, roughness: 0.1, envMapIntensity: 1.7, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.4, sheenColor: '#f4e2c2',
      iridescence: 0.35, iridescenceIOR: 1.4,
      bumpMap: grainTexture({ seed: 7 }), bumpScale: 0.6,
    });
    return { mesh: new THREE.Mesh(geo, mat), mats: [mat] };
  },

  /** Clear, faintly gold resin film with tiny bubbles caught inside */
  bond() {
    const geo = slab({ depth: 0.09, bevel: 0.04, scale: 0.97 });
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#f3d495', roughness: 0.05, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.02, specularIntensity: 1,
      sheen: 0.6, sheenColor: '#fff1cf', transparent: true, opacity: 0.62, depthWrite: false,
    });
    const mesh = new THREE.Mesh(geo, mat);
    const bubbleMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9 });
    const count = 90;
    const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 12, 8), bubbleMat, count);
    const m = new THREE.Matrix4();
    let s = 3; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < count; i++) {
      const x = (rnd() * 2 - 1) * 1.05, y = (rnd() * 2 - 1) * 0.8, r = 0.012 + rnd() ** 3 * 0.03;
      m.makeScale(r, r, r).setPosition(x, y, -0.16 * x * x - 0.056 * y * y + (rnd() - 0.5) * 0.03);
      bubbles.setMatrixAt(i, m);
    }
    mesh.add(bubbles);
    return { mesh, mats: [mat, bubbleMat] };
  },

  /** Translucent ivory enamel with growth lines: the tooth itself */
  enamel() {
    const geo = slab({ depth: 0.34, bevel: 0.16, scale: 1.0, curve: 0.15, tint: { gum: '#eedfc4', body: '#f4ece0', edge: '#cdd7da' } });
    const bump = grainTexture({ waves: 9, seed: 11 });
    bump.repeat.set(0.5, 0.5);
    const mat = new THREE.MeshPhysicalMaterial({
      color: '#ffffff', vertexColors: true, roughness: 0.3, sheen: 0.7, sheenColor: '#fff6e0', sheenRoughness: 0.4,
      clearcoat: 0.7, clearcoatRoughness: 0.2, bumpMap: bump, bumpScale: 0.25,
    });
    return { mesh: new THREE.Mesh(geo, mat), mats: [mat] };
  },
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {{look: string}[]} layers  front to back
 */
export function createLayersScene(canvas, layers, { reduced = false } = {}) {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch { return null; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.05;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.55;
  const key = new THREE.DirectionalLight('#fff3e2', 3.4); key.position.set(-4, 6, 2.5); scene.add(key);
  const rim = new THREE.DirectionalLight('#cfe6ea', 1.6); rim.position.set(4, 1, -3); scene.add(rim);
  scene.add(new THREE.HemisphereLight('#ffffff', '#c9b28a', 0.5));

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);

  // Layers
  const items = layers.map((l, i) => {
    const { mesh, mats } = (LOOKS[l.look] ?? LOOKS.porcelain)();
    const holder = new THREE.Group();
    mesh.rotation.x = -1.18;   // tilt the face towards the viewer, like a slab
    holder.add(mesh);
    scene.add(holder);
    const base = mats.map((m) => ({ m, color: m.color.clone(), opacity: m.opacity ?? 1 }));
    mats.forEach((m) => { m.transparent = true; });
    return { holder, mesh, base, dim: i === 0 ? 0 : 1, target: i === 0 ? 0 : 1 };
  });

  // Soft shadow under the stack
  {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'); const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
    grad.addColorStop(0, 'rgba(11,34,54,0.22)'); grad.addColorStop(1, 'rgba(11,34,54,0)');
    g.fillStyle = grad; g.fillRect(0, 0, 128, 128);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.1), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
    shadow.position.set(0, -2.55, -0.3);
    shadow.rotation.x = -1.2;
    scene.add(shadow);
  }

  let spread = 1, spreadTarget = 1, width = 1, height = 1;
  const GAP = 1.45;
  const tmp = new THREE.Vector3();

  function resize() {
    width = canvas.clientWidth || 1; height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Fit the stack (about 3.4 wide, 5.6 tall) whatever the shape of the canvas
    const fitH = 5.9, fitW = 3.5;
    const d = Math.max(fitH, fitW / camera.aspect) / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
    camera.position.set(0, 0.9, d);
    camera.lookAt(0, -0.1, 0);
    camera.updateProjectionMatrix();
  }
  resize();

  function render(time) {
    spread += (spreadTarget - spread) * 0.06;
    items.forEach((it, i) => {
      it.dim += (it.target - it.dim) * 0.08;
      const bob = reduced ? 0 : Math.sin(time * 0.75 + i * 1.9) * 0.07;
      it.holder.position.set(0, (1 - i) * GAP * spread + bob, 0);
      it.holder.rotation.z = reduced ? 0 : Math.sin(time * 0.5 + i * 1.3) * 0.035;
      it.holder.rotation.y = reduced ? 0 : Math.sin(time * 0.4 + i * 2.1) * 0.06;
      it.holder.scale.setScalar(1 + (1 - it.dim) * 0.04);
      for (const b of it.base) {
        b.m.color.copy(b.color).lerp(PALE, it.dim * 0.35);
        b.m.opacity = b.opacity * (1 - it.dim * 0.2);
      }
    });
    renderer.render(scene, camera);
  }

  return {
    setActive(n) { items.forEach((it, i) => { it.target = i === n ? 0 : 1; }); },
    setSpread(v) { spreadTarget = v; },
    /** Screen point (CSS px inside the canvas) on the left side of each layer, for the labels. */
    anchors() {
      return items.map((it) => {
        tmp.set(-0.95, 0, 0.05);
        it.mesh.localToWorld(tmp);
        tmp.project(camera);
        return { x: (tmp.x * 0.5 + 0.5) * width, y: (-tmp.y * 0.5 + 0.5) * height };
      });
    },
    render, resize,
    dispose() { renderer.dispose(); pmrem.dispose(); },
  };
}
