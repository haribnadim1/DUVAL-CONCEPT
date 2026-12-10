// The exploded tooth at the top of the veneers page: tooth, bond and veneer pulled apart sideways, left to right.
// The active part glows gold. The page controller (layers.js) says which part is active; this file only draws.

import * as THREE from 'three';
import { CROWN_H, crownFront, crownGeometry, shellGeometry, rootGeometry, materials, ENAMEL, PORCELAIN, glowSprite, studio, floorShadow } from './tooth-parts.js';

const TURN = 0.72;          // how far the tooth is turned (radians) so the parts line up left to right
const GAP = 1.85;            // distance between parts along the tooth's front direction

/** Each part: meshes, the materials that glow, and where its label points (local coordinates). */
function buildParts() {
  const enamel = materials.enamel(), root = materials.root();
  const tooth = new THREE.Group();
  tooth.add(new THREE.Mesh(crownGeometry({ colors: ENAMEL }), enamel));
  tooth.add(new THREE.Mesh(rootGeometry(), root));

  const bondMat = materials.bond();
  const bond = new THREE.Group();
  bond.add(new THREE.Mesh(shellGeometry({ depth: 0.08 }), bondMat));
  // a few bubbles caught in the resin
  const bubbleMat = new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, clearcoat: 1, transparent: true, opacity: 0.9 });
  const bubbles = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), bubbleMat, 60);
  const m = new THREE.Matrix4(); let s = 5; const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 60; i++) {
    const v = 0.1 + rnd() * 0.8, x = (rnd() * 2 - 1) * (0.55 + 0.25 * v), r = 0.012 + rnd() ** 3 * 0.025;
    m.makeScale(r, r, r).setPosition(x, v * CROWN_H, crownFront(x, v, 0.4) + 0.02 + 0.03);
    bubbles.setMatrixAt(i, m);
  }
  bond.add(bubbles);

  const porcelain = materials.porcelain();
  const veneer = new THREE.Group();
  veneer.add(new THREE.Mesh(shellGeometry({ depth: 0.09, colors: PORCELAIN }), porcelain));

  return {
    tooth: { obj: tooth, glow: [enamel], anchor: new THREE.Vector3(0, CROWN_H + 0.05, 0), halo: new THREE.Vector3(0, CROWN_H * 0.5, 0.2) },
    bond: { obj: bond, glow: [bondMat], anchor: new THREE.Vector3(0, CROWN_H + 0.05, 0.12), halo: new THREE.Vector3(0, CROWN_H * 0.5, 0.3) },
    veneer: { obj: veneer, glow: [porcelain], anchor: new THREE.Vector3(0, CROWN_H + 0.05, 0.14), halo: new THREE.Vector3(0, CROWN_H * 0.5, 0.3) },
  };
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {string[]} order  part names left to right, e.g. ['tooth', 'bond', 'veneer']
 */
export async function createLayersScene(canvas, order, { reduced = false } = {}) {
  let st;
  try { st = await studio(canvas); } catch { return null; }
  const { renderer, scene } = st;
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 80);

  const rig = new THREE.Group();          // turned so the explode direction runs left to right
  scene.add(rig);
  const all = buildParts();
  const items = order.map((name, i) => {
    const p = all[name];
    const holder = new THREE.Group();
    holder.add(p.obj);
    const halo = glowSprite();
    halo.position.copy(p.halo);
    halo.scale.set(4.4, 4.4, 1);
    holder.add(halo);
    rig.add(holder);
    return { ...p, holder, halo, i, lit: 0 };
  });

  const shadow = floorShadow(7, 2.4, 0.16);
  shadow.position.y = -2.75;
  scene.add(shadow);

  let active = 0, spread = 1, spreadTarget = 1, width = 1, height = 1;
  const mid = (order.length - 1) / 2;
  const v3 = new THREE.Vector3();

  function resize() {
    width = canvas.clientWidth || 1; height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Fit the whole group (about 6.6 wide, 5.6 tall) into the canvas
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const d = Math.max(4.6 / (2 * tan), 6.4 / (2 * tan * camera.aspect));
    camera.position.set(0, 1.4, d);
    camera.lookAt(0, 0.2, 0);
    camera.updateProjectionMatrix();
  }
  resize();

  function render(t) {
    spread += (spreadTarget - spread) * 0.06;
    rig.rotation.set(0.08, TURN + (reduced ? 0 : Math.sin(t * 0.22) * 0.07), 0);
    rig.position.y = -0.9;
    for (const it of items) {
      it.lit += ((it.i === active ? 1 : 0) - it.lit) * 0.07;
      const bob = reduced ? 0 : Math.sin(t * 0.8 + it.i * 1.7) * 0.08;
      it.holder.position.set(0, bob + it.lit * 0.14, (it.i - mid) * GAP * spread);
      it.holder.rotation.z = reduced ? 0 : Math.sin(t * 0.55 + it.i * 1.2) * 0.03;
      const pulse = 0.82 + 0.18 * Math.sin(t * 2.2);
      for (const m of it.glow) m.emissiveIntensity = it.lit * 0.95 * pulse;
      it.halo.material.opacity = it.lit * pulse;
    }
    renderer.render(scene, camera);
  }

  return {
    setActive(n) { active = n; },
    setSpread(v) { spreadTarget = v; },
    /** Screen points (CSS px inside the canvas) just above each part, for the labels. */
    anchors() {
      return items.map((it) => {
        v3.copy(it.anchor); it.holder.localToWorld(v3); v3.project(camera);
        return { x: (v3.x * 0.5 + 0.5) * width, y: (-v3.y * 0.5 + 0.5) * height };
      });
    },
    render, resize, dispose: st.dispose,
  };
}
