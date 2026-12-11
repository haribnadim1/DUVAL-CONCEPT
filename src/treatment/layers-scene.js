// The exploded parts at the top of a treatment page. The page's data picks the parts (see parts.js) and a layout:
//   'side'  parts pulled apart sideways, left to right (veneers: tooth, bond, veneer)
//   'up'    parts stacked and pulled apart upwards (implants: crown, abutment, implant)
// The active part glows in the page's accent colour. layers.js says which part is active; this file only draws.
// setMerge(0..1) slides every part back to where it really sits, so they join into one whole tooth (root canal).

import * as THREE from 'three';
import { glowSprite, studio, floorShadow } from './tooth-parts.js';
import { PARTS } from './parts.js';

const LAYOUTS = {
  side: { rot: [0.08, 0.72, 0], gap: 1.85 },
  up: { rot: [0.32, -0.55, 0], gap: 0.55 },
};

/**
 * @param {HTMLCanvasElement} canvas
 * @param {string[]} order  part names, left to right ('side') or top to bottom ('up')
 */
// join: { slim: true } slims inner layers (listed after the first) as they join; { hide: 'pulp' } hides a part once joined.
export async function createLayersScene(canvas, order, { layout = 'side', accent = '#e9a93a', join = {}, reduced = false } = {}) {
  let st;
  try { st = await studio(canvas); } catch { return null; }
  const { renderer, scene } = st;
  const L = LAYOUTS[layout] ?? LAYOUTS.side;
  const glow = new THREE.Color(accent);
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);

  const rig = new THREE.Group();
  scene.add(rig);
  const box = new THREE.Box3(), size = new THREE.Vector3(), center = new THREE.Vector3();

  // Build each part, measure it, and work out where its label and glow go
  let cursor = 0;
  const items = order.map((name, i) => {
    const { obj, glow: lit } = (PARTS[name] ?? PARTS.tooth)();
    lit.forEach((m) => m.emissive?.copy(glow));
    box.setFromObject(obj); box.getSize(size); box.getCenter(center);
    const holder = new THREE.Group();
    holder.add(obj);
    const halo = glowSprite(accent);
    halo.position.copy(center);
    const r = Math.max(size.x, size.y) * 1.9;
    halo.scale.set(r, r, 1);
    holder.add(halo);
    rig.add(holder);
    let base;
    if (layout === 'up') { base = new THREE.Vector3(-center.x, cursor - box.max.y, -center.z); cursor -= size.y + L.gap; }
    else base = new THREE.Vector3(0, 0, i * L.gap);
    const anchor = layout === 'up' ? new THREE.Vector3(box.min.x - 0.1, center.y, center.z) : new THREE.Vector3(center.x, box.max.y + 0.05, center.z);
    return { name, obj, holder, halo, lit, base, anchor, i, on: 0 };
  });
  // Centre the whole set
  const shift = layout === 'up' ? new THREE.Vector3(0, -(cursor + L.gap) / 2, 0) : new THREE.Vector3(0, 0, -((order.length - 1) * L.gap) / 2);
  items.forEach((it) => it.base.add(shift));

  const shadow = floorShadow(7, 2.4, 0.16);
  scene.add(shadow);

  let active = 0, spread = 1, spreadTarget = 1, merge = 0, mergeTarget = 0, width = 1, height = 1;
  const v3 = new THREE.Vector3();

  function layoutAt(t, sp) {
    const m = merge, apart = 1 - m;
    rig.rotation.set(L.rot[0], L.rot[1] + (reduced ? 0 : Math.sin(t * 0.22) * 0.07) - m * 0.35, L.rot[2]);
    rig.scale.setScalar(1 + m * 0.22);
    for (const it of items) {
      const bob = reduced ? 0 : Math.sin(t * 0.8 + it.i * 1.7) * 0.07 * apart;
      const lift = it.on * 0.14 * apart;
      if (layout === 'up') it.holder.position.set(it.base.x + lift * 0.6, it.base.y * sp + bob, it.base.z);
      else it.holder.position.set(it.base.x, it.base.y + bob + lift, it.base.z * sp);
      it.holder.position.multiplyScalar(apart);   // merged: every part back at the shared origin, as in a real tooth
      it.holder.rotation.z = reduced ? 0 : Math.sin(t * 0.55 + it.i * 1.2) * 0.03 * apart;
      const inner = join.slim ? 1 - m * 0.07 * it.i : 1;   // inner layers slim a little so they stay hidden inside the outer one
      it.holder.scale.set(inner, 1, inner);
      it.obj.visible = !(it.name === join.hide && m > 0.96);   // a layer sealed inside once joined
    }
  }

  function resize() {
    width = canvas.clientWidth || 1; height = canvas.clientHeight || 1;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    // Fit everything, measured at rest and apart
    const keep = merge; merge = 0;
    layoutAt(0, 1);
    merge = keep;
    rig.updateMatrixWorld(true);
    box.makeEmpty(); items.forEach((it) => box.expandByObject(it.obj));   // the parts only, not their glow
    box.getSize(size); box.getCenter(center);
    shadow.position.set(center.x, box.min.y - 0.15, center.z);
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const room = layout === 'up' ? 1.12 : 1.42;   // side layout: labels sit above the parts, so leave headroom
    const d = Math.max((size.y * room) / (2 * tan), (size.x * 1.25) / (2 * tan * camera.aspect)) + size.z * 0.5;
    camera.position.set(center.x, center.y + d * 0.2, center.z + d);
    camera.lookAt(center.x, center.y + size.y * (layout === 'up' ? -0.02 : 0.1), center.z);
    camera.clearViewOffset();
    camera.updateProjectionMatrix();
    // 'up' layout: labels sit left of the parts. On narrow screens move the parts right until the labels fit.
    if (layout === 'up') {
      const need = width < 560 ? 170 : 200;   // line (52 px) plus the longest label
      camera.updateMatrixWorld(true);
      const minX = Math.min(...items.map((it) => { v3.copy(it.anchor); it.holder.localToWorld(v3); v3.project(camera); return (v3.x * 0.5 + 0.5) * width; }));
      const move = Math.min(Math.max(0, need - minX), width * 0.22);
      if (move > 0) { camera.setViewOffset(width, height, -move, 0, width, height); camera.updateProjectionMatrix(); }
    }
  }
  resize();

  function render(t) {
    spread += (spreadTarget - spread) * 0.06;
    merge += (mergeTarget - merge) * 0.07;
    for (const it of items) it.on += ((it.i === active ? 1 : 0) - it.on) * 0.07;
    layoutAt(t, spread);
    const pulse = 0.82 + 0.18 * Math.sin(t * 2.2);
    for (const it of items) {
      const show = it.on * pulse * (1 - merge);
      for (const m of it.lit) if (m.emissiveIntensity !== undefined) m.emissiveIntensity = show * 0.9;
      it.halo.material.opacity = show;
    }
    renderer.render(scene, camera);
  }

  return {
    setActive(n) { active = n; },
    setSpread(v) { spreadTarget = v; },
    setMerge(v) { mergeTarget = v; },
    merged() { return merge; },
    /** Screen points (CSS px inside the canvas) for each label: above a part ('side') or to its left ('up'). */
    anchors() {
      return items.map((it) => {
        v3.copy(it.anchor); it.holder.localToWorld(v3); v3.project(camera);
        return { x: (v3.x * 0.5 + 0.5) * width, y: (-v3.y * 0.5 + 0.5) * height };
      });
    },
    render, resize, dispose: st.dispose,
  };
}
