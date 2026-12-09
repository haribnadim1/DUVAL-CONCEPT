import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const KEEP_ATTRS = ['position', 'normal', 'uv'];

/**
 * Merge every static mesh under `root` into one mesh per material (fewer draw calls, same look).
 * Left alone: anything named or marked userData.keep (animated parts), lamps (they get glow sprites
 * later, one per lamp), meshes with children, instanced meshes and multi-material meshes.
 */
export function bake(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const m = new THREE.Matrix4();
  const buckets = new Map();
  const baked = [];

  const kept = (o) => {
    for (let p = o; p && p !== root; p = p.parent) if (p.userData.keep || p.name) return true;
    return false;
  };

  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.children.length || Array.isArray(o.material)) return;
    if (o.material.emissiveIntensity > 4 || kept(o)) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!KEEP_ATTRS.includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    if (!g.attributes.normal) g.computeVertexNormals();
    g.clearGroups();
    g.applyMatrix4(m.multiplyMatrices(inv, o.matrixWorld));
    const list = buckets.get(o.material) ?? [];
    list.push(g);
    buckets.set(o.material, list);
    baked.push(o);
  });

  for (const o of baked) o.removeFromParent();
  for (const [mat, list] of buckets) {
    const mesh = new THREE.Mesh(list.length > 1 ? mergeGeometries(list) : list[0], mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    root.add(mesh);
  }
  return root;
}
